import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PALETTE_SPEC } from '../theme/tokens';

interface MobileBrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'light' | 'dark';
  inverted?: boolean;
  compact?: boolean;
  hideWordmark?: boolean;
  showSubtitle?: boolean;
  subtitle?: string;
}

export function MobileBrandLogo({
  size = 'md',
  tone = 'light',
  inverted = false,
  compact = false,
  hideWordmark = false,
  showSubtitle = false,
  subtitle = 'Home Services',
}: MobileBrandLogoProps) {
  const isDark = tone === 'dark' || inverted;
  const resolvedSize = compact ? 'sm' : size;
  const boxSize = resolvedSize === 'lg' ? 46 : resolvedSize === 'sm' ? 34 : 40;
  const titleSize = resolvedSize === 'lg' ? 22 : resolvedSize === 'sm' ? 16 : 19;

  return (
    <View style={styles.row}>
      <View
        style={[
          styles.badge,
          {
            width: boxSize,
            height: boxSize,
            borderRadius: 12,
            backgroundColor: isDark ? '#112138' : '#1D3557',
            borderColor: isDark ? '#2C4B75' : '#DCE7F5',
          },
        ]}
      >
        <Ionicons name="home-outline" size={resolvedSize === 'sm' ? 18 : 20} color="#FBF9F5" />
        <View style={styles.wrenchPill}>
          <Ionicons name="construct" size={9} color="#FFFFFF" />
        </View>
      </View>

      {!hideWordmark ? (
        <View>
          <Text
            style={[
              styles.wordmark,
              {
                fontSize: titleSize,
                color: isDark ? '#FBF9F5' : PALETTE_SPEC.trust.primary,
              },
            ]}
          >
            Serve
            <Text style={{ color: isDark ? '#FB923C' : PALETTE_SPEC.cta.primary }}>Flow</Text>
          </Text>
          {showSubtitle ? (
            <Text
              style={[
                styles.subtitle,
                { color: isDark ? '#E2E8F0' : PALETTE_SPEC.text.muted },
              ]}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  badge: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  wrenchPill: {
    position: 'absolute',
    bottom: 3,
    right: 3,
    width: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: '#E85D04',
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: {
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
});
