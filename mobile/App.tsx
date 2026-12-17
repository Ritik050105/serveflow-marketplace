import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  LayoutAnimation,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  UIManager,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch, clearSession, getSession, saveSession } from './src/lib/api';
import type { User } from './src/lib/types';
import { MobileBrandLogo } from './src/components/BrandLogo';
import { AuthScreen } from './src/screens/AuthScreen';
import { CustomerExploreScreen } from './src/screens/CustomerExploreScreen';
import { CustomerBookingsScreen } from './src/screens/CustomerBookingsScreen';
import { ProviderJobsScreen } from './src/screens/ProviderJobsScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { PALETTE_SPEC } from './src/theme/tokens';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type TabKey = 'explore' | 'bookings' | 'jobs' | 'profile';

interface AnimatedTabItemProps {
  active: boolean;
  label: string;
  activeIcon: keyof typeof Ionicons.glyphMap;
  inactiveIcon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}

function AnimatedTabItem({
  active,
  label,
  activeIcon,
  inactiveIcon,
  onPress,
}: AnimatedTabItemProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (active) {
      Animated.sequence([
        Animated.spring(scaleAnim, {
          toValue: 1.1,
          useNativeDriver: true,
          speed: 36,
          bounciness: 10,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          useNativeDriver: true,
          speed: 28,
        }),
      ]).start();
    }
  }, [active, scaleAnim]);

  function handlePressIn() {
    Animated.spring(scaleAnim, {
      toValue: 0.9,
      useNativeDriver: true,
      speed: 45,
    }).start();
  }

  function handlePressOut() {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 32,
    }).start();
  }

  return (
    <Pressable
      style={styles.tabItem}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
    >
      <View style={[styles.tabIndicator, active && styles.tabIndicatorActive]} />
      <Animated.View style={[styles.tabInner, { transform: [{ scale: scaleAnim }] }]}>
        <Ionicons
          name={active ? activeIcon : inactiveIcon}
          size={21}
          color={active ? PALETTE_SPEC.trust.primary : PALETTE_SPEC.text.muted}
        />
        <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

export default function App() {
  const [booting, setBooting] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('explore');
  const [bookingsRefresh, setBookingsRefresh] = useState(0);

  useEffect(() => {
    async function restore() {
      try {
        const stored = await getSession<User>();
        if (stored) {
          const me = await apiFetch<{ user: User }>('/auth/me', { token: stored.token });
          if (me.user.role === 'ADMIN') {
            await clearSession();
          } else {
            setToken(stored.token);
            setUser(me.user);
            setActiveTab(me.user.role === 'PROVIDER' ? 'jobs' : 'explore');
          }
        }
      } catch {
        await clearSession();
      } finally {
        setBooting(false);
      }
    }
    restore();
  }, []);

  const selectTab = useCallback((nextTab: TabKey) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setActiveTab(nextTab);
  }, []);

  const handleAuthenticated = useCallback((newToken: string, newUser: User) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setToken(newToken);
    setUser(newUser);
    setActiveTab(newUser.role === 'PROVIDER' ? 'jobs' : 'explore');
  }, []);

  const handleUserUpdated = useCallback(
    async (updated: User) => {
      setUser(updated);
      if (token) {
        await saveSession(token, updated);
      }
    },
    [token],
  );

  const handleLogout = useCallback(async () => {
    await clearSession();
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setToken(null);
    setUser(null);
  }, []);

  if (booting) {
    return (
      <SafeAreaProvider>
        <View style={styles.bootCenter}>
          <StatusBar style="light" />
          <MobileBrandLogo
            size="lg"
            inverted
            showSubtitle
            subtitle="Home services, verified & scheduled"
          />
          <ActivityIndicator
            size="small"
            color={PALETTE_SPEC.brand.darkKeystone}
            style={styles.bootSpinner}
          />
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <StatusBar style="dark" />
        {!token || !user ? (
          <AuthScreen onAuthenticated={handleAuthenticated} />
        ) : (
          <View style={styles.shell}>
            <View style={styles.content}>
              {user.role === 'CUSTOMER' && activeTab === 'explore' && (
                <CustomerExploreScreen
                  user={user}
                  token={token}
                  onBookingCreated={() => {
                    setBookingsRefresh((n) => n + 1);
                    selectTab('bookings');
                  }}
                />
              )}
              {user.role === 'CUSTOMER' && activeTab === 'bookings' && (
                <CustomerBookingsScreen token={token} refreshTrigger={bookingsRefresh} />
              )}
              {user.role === 'PROVIDER' && activeTab === 'jobs' && (
                <ProviderJobsScreen
                  user={user}
                  token={token}
                  onUserUpdated={handleUserUpdated}
                />
              )}
              {activeTab === 'profile' && (
                <ProfileScreen user={user} token={token} onLogout={handleLogout} />
              )}
            </View>

            <View style={styles.tabBar}>
              {user.role === 'CUSTOMER' ? (
                <>
                  <AnimatedTabItem
                    active={activeTab === 'explore'}
                    label="Explore"
                    activeIcon="compass"
                    inactiveIcon="compass-outline"
                    onPress={() => selectTab('explore')}
                  />
                  <AnimatedTabItem
                    active={activeTab === 'bookings'}
                    label="Bookings"
                    activeIcon="calendar"
                    inactiveIcon="calendar-outline"
                    onPress={() => selectTab('bookings')}
                  />
                </>
              ) : (
                <AnimatedTabItem
                  active={activeTab === 'jobs'}
                  label="Jobs"
                  activeIcon="briefcase"
                  inactiveIcon="briefcase-outline"
                  onPress={() => selectTab('jobs')}
                />
              )}

              <AnimatedTabItem
                active={activeTab === 'profile'}
                label="Account"
                activeIcon="person"
                inactiveIcon="person-outline"
                onPress={() => selectTab('profile')}
              />
            </View>
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  bootCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: PALETTE_SPEC.trust.primary,
    paddingHorizontal: 24,
  },
  bootSpinner: {
    marginTop: 22,
  },
  safeArea: {
    flex: 1,
    backgroundColor: PALETTE_SPEC.bg.surface,
  },
  shell: {
    flex: 1,
    backgroundColor: PALETTE_SPEC.bg.canvas,
  },
  content: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: PALETTE_SPEC.bg.surface,
    borderTopWidth: 1,
    borderTopColor: PALETTE_SPEC.border.subtle,
    paddingBottom: 6,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIndicator: {
    width: 28,
    height: 3,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    backgroundColor: 'transparent',
    marginBottom: 5,
  },
  tabIndicatorActive: {
    backgroundColor: PALETTE_SPEC.cta.primary,
  },
  tabInner: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingBottom: 2,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: PALETTE_SPEC.text.muted,
  },
  tabLabelActive: {
    color: PALETTE_SPEC.trust.primary,
    fontWeight: '700',
  },
});
