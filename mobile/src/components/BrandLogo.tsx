import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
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
            backgroundColor: isDark ? '#072A26' : '#0B3B36',
            borderColor: isDark ? '#165C54' : '#DCE3EC',
          },
        ]}
      >
        <Text style={[styles.monogram, { fontSize: size === 'sm' ? 13 : 15 }]}>SF</Text>
        <View style={styles.accentDot} />
      </View>

      {!hideWordmark ? (
        <View>
          <Text
            style={[
              styles.wordmark,
              {
                fontSize: titleSize,
                color: isDark ? '#F8FAFC' : PALETTE_SPEC.text.primary,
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
  monogram: {
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  accentDot: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#D94E1F',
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
