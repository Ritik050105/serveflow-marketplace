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
            backgroundColor: isDark ? '#0E102B' : '#1B1F4B',
            borderColor: isDark ? '#2E346E' : '#C7CDF0',
          },
        ]}
      >
        <Ionicons name="home-outline" size={resolvedSize === 'sm' ? 17 : 20} color="#F5F7FA" />
        <View style={styles.wrenchPill}>
          <Ionicons name="build" size={8} color="#FFFFFF" />
        </View>
        <View style={styles.sparkDot} />
      </View>

      {!hideWordmark ? (
        <View>
          <Text
            style={[
              styles.wordmark,
              {
                fontSize: titleSize,
                color: isDark ? '#F5F7FA' : PALETTE_SPEC.trust.primary,
              },
            ]}
          >
            Home
            <Text style={{ color: isDark ? '#2DD4BF' : PALETTE_SPEC.cta.primary }}>Craft</Text>
          </Text>
          {showSubtitle ? (
            <Text
              style={[
                styles.subtitle,
                { color: isDark ? '#CBD5E1' : PALETTE_SPEC.text.muted },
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
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#087F72',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sparkDot: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#F59E0B',
  },
  wordmark: {
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: 1,
  },
});
