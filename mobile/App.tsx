import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch, clearSession, getSession, saveSession } from './src/lib/api';
import type { User } from './src/lib/types';
import { AuthScreen } from './src/screens/AuthScreen';
import { CustomerExploreScreen } from './src/screens/CustomerExploreScreen';
import { CustomerBookingsScreen } from './src/screens/CustomerBookingsScreen';
import { ProviderJobsScreen } from './src/screens/ProviderJobsScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { COLORS } from './src/theme/tokens';

type TabKey = 'explore' | 'bookings' | 'jobs' | 'profile';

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
          setToken(stored.token);
          setUser(me.user);
          setActiveTab(me.user.role === 'PROVIDER' ? 'jobs' : 'explore');
        }
      } catch {
        await clearSession();
      } finally {
        setBooting(false);
      }
    }
    restore();
  }, []);

  const handleAuthenticated = useCallback((newToken: string, newUser: User) => {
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
    setToken(null);
    setUser(null);
  }, []);

  if (booting) {
    return (
      <SafeAreaProvider>
        <View style={styles.bootCenter}>
          <ActivityIndicator size="large" color={COLORS.obsidian} />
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
                    setActiveTab('bookings');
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
                <ProfileScreen user={user} onLogout={handleLogout} />
              )}
            </View>

            <View style={styles.tabBar}>
              {user.role === 'CUSTOMER' ? (
                <>
                  <TouchableOpacity
                    style={styles.tabItem}
                    onPress={() => setActiveTab('explore')}
                  >
                    <Ionicons
                      name={activeTab === 'explore' ? 'compass' : 'compass-outline'}
                      size={21}
                      color={activeTab === 'explore' ? COLORS.obsidian : COLORS.textMuted}
                    />
                    <Text
                      style={[
                        styles.tabLabel,
                        activeTab === 'explore' && styles.tabLabelActive,
                      ]}
                    >
                      Explore
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.tabItem}
                    onPress={() => setActiveTab('bookings')}
                  >
                    <Ionicons
                      name={activeTab === 'bookings' ? 'calendar' : 'calendar-outline'}
                      size={21}
                      color={activeTab === 'bookings' ? COLORS.obsidian : COLORS.textMuted}
                    />
                    <Text
                      style={[
                        styles.tabLabel,
                        activeTab === 'bookings' && styles.tabLabelActive,
                      ]}
                    >
                      Bookings
                    </Text>
                  </TouchableOpacity>
                </>
              ) : (
                <TouchableOpacity
                  style={styles.tabItem}
                  onPress={() => setActiveTab('jobs')}
                >
                  <Ionicons
                    name={activeTab === 'jobs' ? 'briefcase' : 'briefcase-outline'}
                    size={21}
                    color={activeTab === 'jobs' ? COLORS.obsidian : COLORS.textMuted}
                  />
                  <Text
                    style={[
                      styles.tabLabel,
                      activeTab === 'jobs' && styles.tabLabelActive,
                    ]}
                  >
                    Jobs
                  </Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={styles.tabItem}
                onPress={() => setActiveTab('profile')}
              >
                <Ionicons
                  name={activeTab === 'profile' ? 'person' : 'person-outline'}
                  size={21}
                  color={activeTab === 'profile' ? COLORS.obsidian : COLORS.textMuted}
                />
                <Text
                  style={[
                    styles.tabLabel,
                    activeTab === 'profile' && styles.tabLabelActive,
                  ]}
                >
                  Account
                </Text>
              </TouchableOpacity>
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
    backgroundColor: COLORS.background,
  },
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  shell: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingVertical: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  tabLabelActive: {
    color: COLORS.obsidian,
    fontWeight: '700',
  },
});
