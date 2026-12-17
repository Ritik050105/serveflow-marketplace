import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/tokens';

interface MobileBrandLogoProps {
  compact?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  subtitle?: string;
  inverted?: boolean;
  hideWordmark?: boolean;
}

/**
 * ServeFlow brand badge + wordmark matching the web portal's obsidian-navy
 * container, white house outline, and emerald-teal wave mark.
 */
export function MobileBrandLogo({
  compact = false,
  size,
  showSubtitle = false,
  subtitle = 'Home services, verified & scheduled',
  inverted = false,
  hideWordmark = false,
}: MobileBrandLogoProps) {
  const resolvedSize = size ?? (compact ? 'sm' : 'md');
  const boxSize = resolvedSize === 'sm' ? 30 : resolvedSize === 'lg' ? 46 : 38;
  const scale = boxSize / 38;

  const titleFontSize = resolvedSize === 'sm' ? 15 : resolvedSize === 'lg' ? 22 : 18;

  return (
    <View style={styles.row}>
      <View
        style={[
          styles.badge,
          {
            width: boxSize,
            height: boxSize,
            borderRadius: Math.round(10 * scale),
          },
          inverted && styles.badgeInverted,
        ]}
      >
        <View style={styles.ambientGlow} />

        {/* White house roof + base outline */}
        <View
          style={[
            styles.roofWrapper,
            {
              top: 6 * scale,
              width: 15 * scale,
              height: 15 * scale,
            },
          ]}
        >
          <View
            style={{
              width: 14 * scale,
              height: 14 * scale,
              borderTopWidth: Math.max(1.8, 2.2 * scale),
              borderLeftWidth: Math.max(1.8, 2.2 * scale),
              borderColor: '#F8FAFC',
              borderTopLeftRadius: 2 * scale,
              transform: [{ rotate: '45deg' }],
            }}
          />
        </View>

        <View
          style={{
            position: 'absolute',
            bottom: 6.5 * scale,
            width: 21 * scale,
            height: 14 * scale,
            borderLeftWidth: Math.max(1.8, 2.2 * scale),
            borderRightWidth: Math.max(1.8, 2.2 * scale),
            borderBottomWidth: Math.max(1.8, 2.2 * scale),
            borderColor: '#F8FAFC',
            borderBottomLeftRadius: 3 * scale,
            borderBottomRightRadius: 3 * scale,
          }}
        />

        {/* Emerald-teal ServeFlow wave mark */}
        <View
          style={{
            position: 'absolute',
            bottom: 10 * scale,
            left: 9.5 * scale,
            width: 8 * scale,
            height: 5.5 * scale,
            borderBottomWidth: Math.max(2, 2.5 * scale),
            borderLeftWidth: Math.max(1.2, 1.4 * scale),
            borderColor: '#0D9488',
            borderBottomLeftRadius: 6 * scale,
            borderBottomRightRadius: 6 * scale,
            transform: [{ rotate: '12deg' }],
          }}
        />
        <View
          style={{
            position: 'absolute',
            bottom: 11.5 * scale,
            right: 9.5 * scale,
            width: 9.5 * scale,
            height: 5.5 * scale,
            borderTopWidth: Math.max(2, 2.5 * scale),
            borderRightWidth: Math.max(1.2, 1.4 * scale),
            borderColor: '#2DD4BF',
            borderTopLeftRadius: 6 * scale,
            borderTopRightRadius: 6 * scale,
            transform: [{ rotate: '-20deg' }],
          }}
        />
        <View
          style={{
            position: 'absolute',
            top: 16.5 * scale,
            right: 8.5 * scale,
            width: Math.max(3, 3.6 * scale),
            height: Math.max(3, 3.6 * scale),
            borderRadius: 999,
            backgroundColor: '#5EEAD4',
          }}
        />
      </View>

      {!hideWordmark && (
        <View style={styles.textWrap}>
          <Text
            style={[
              styles.wordmark,
              { fontSize: titleFontSize },
              inverted && styles.wordmarkInverted,
            ]}
          >
            Serve
            <Text style={{ color: inverted ? COLORS.primaryBright : COLORS.primary }}>Flow</Text>
          </Text>
          {showSubtitle && (
            <Text
              style={[styles.subtitle, inverted && styles.subtitleInverted]}
              numberOfLines={1}
            >
              {subtitle}
            </Text>
          )}
        </View>
      )}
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
    backgroundColor: COLORS.obsidian,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  badgeInverted: {
    borderColor: 'rgba(45, 212, 191, 0.35)',
  },
  ambientGlow: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 24,
    height: 24,
    borderRadius: 999,
    backgroundColor: 'rgba(13, 148, 136, 0.25)',
  },
  roofWrapper: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    justifyContent: 'center',
  },
  wordmark: {
    fontWeight: '800',
    letterSpacing: -0.5,
    color: COLORS.obsidian,
  },
  wordmarkInverted: {
    color: '#FFFFFF',
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  subtitleInverted: {
    color: '#94A3B8',
  },
});
