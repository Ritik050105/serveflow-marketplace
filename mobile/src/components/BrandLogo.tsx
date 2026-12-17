import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PALETTE_SPEC } from '../theme/tokens';

interface MobileBrandLogoProps {
  compact?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  subtitle?: string;
  inverted?: boolean;
  hideWordmark?: boolean;
}

/**
 * ServeFlow brand badge + wordmark in the Warm Hearth & Maritime Trust palette.
 * Light surface: Harbor Navy (#123752) house/wordmark + Copper-Terracotta (#C2481B) spark.
 * Dark/Navy surface: Crisp White (#FFFFFF) house/wordmark + Warm Coral-Amber (#E06D4B) spark.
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

  const houseColor = inverted ? PALETTE_SPEC.brand.darkHouse : PALETTE_SPEC.brand.lightHouse;
  const sparkColor = inverted ? PALETTE_SPEC.brand.darkSpark : PALETTE_SPEC.brand.lightSpark;
  const strokeWidth = Math.max(1.8, 2.2 * scale);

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
          inverted ? styles.badgeInverted : styles.badgeLight,
        ]}
      >
        <View
          style={[
            styles.ambientGlow,
            inverted ? styles.ambientGlowInverted : styles.ambientGlowLight,
          ]}
        />

        {/* House roof + base outline */}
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
              borderTopWidth: strokeWidth,
              borderLeftWidth: strokeWidth,
              borderColor: houseColor,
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
            borderLeftWidth: strokeWidth,
            borderRightWidth: strokeWidth,
            borderBottomWidth: strokeWidth,
            borderColor: houseColor,
            borderBottomLeftRadius: 3 * scale,
            borderBottomRightRadius: 3 * scale,
          }}
        />

        {/* Warm spark + flow wave mark */}
        <View
          style={{
            position: 'absolute',
            bottom: 10 * scale,
            left: 9.5 * scale,
            width: 8 * scale,
            height: 5.5 * scale,
            borderBottomWidth: Math.max(2, 2.4 * scale),
            borderLeftWidth: Math.max(1.2, 1.4 * scale),
            borderColor: houseColor,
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
            borderTopWidth: Math.max(2, 2.4 * scale),
            borderRightWidth: Math.max(1.2, 1.4 * scale),
            borderColor: sparkColor,
            borderTopLeftRadius: 6 * scale,
            borderTopRightRadius: 6 * scale,
            transform: [{ rotate: '-20deg' }],
          }}
        />
        <View
          style={{
            position: 'absolute',
            top: 16 * scale,
            right: 8 * scale,
            width: Math.max(3.2, 3.8 * scale),
            height: Math.max(3.2, 3.8 * scale),
            borderRadius: 999,
            backgroundColor: sparkColor,
          }}
        />
      </View>

      {!hideWordmark && (
        <View style={styles.textWrap}>
          <Text
            style={[
              styles.wordmark,
              { fontSize: titleFontSize, color: houseColor },
            ]}
          >
            Serve
            <Text style={{ color: sparkColor }}>Flow</Text>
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
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
  },
  badgeLight: {
    backgroundColor: PALETTE_SPEC.bg.surface,
    borderColor: PALETTE_SPEC.border.subtle,
  },
  badgeInverted: {
    backgroundColor: PALETTE_SPEC.trust.hover,
    borderColor: PALETTE_SPEC.border.inverse,
  },
  ambientGlow: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 24,
    height: 24,
    borderRadius: 999,
  },
  ambientGlowLight: {
    backgroundColor: 'rgba(194, 72, 27, 0.12)',
  },
  ambientGlowInverted: {
    backgroundColor: 'rgba(224, 109, 75, 0.2)',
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
  },
  subtitle: {
    fontSize: 12,
    color: PALETTE_SPEC.text.secondary,
    marginTop: 1,
  },
  subtitleInverted: {
    color: PALETTE_SPEC.text.inverseSecondary,
  },
});
