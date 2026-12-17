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

/**
 * Mender — Naked Geometric "Joined Gable & Hearth Keystone" Mark
 * Zero enclosing box, zero sparkles, unified single-ink wordmark.
 */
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
  const markSize = resolvedSize === 'lg' ? 30 : resolvedSize === 'sm' ? 22 : 26;
  const titleSize = resolvedSize === 'lg' ? 23 : resolvedSize === 'sm' ? 18 : 20;

  const primaryInk = isDark ? PALETTE_SPEC.text.inversePrimary : PALETTE_SPEC.trust.primary;
  const keystoneInk = isDark ? PALETTE_SPEC.accent.brassDarkSpark : PALETTE_SPEC.cta.primary;

  const pierW = Math.round(markSize * 0.22);
  const keystoneW = Math.round(markSize * 0.24);
  const roofThickness = Math.max(3, Math.round(markSize * 0.16));

  return (
    <View style={styles.row}>
      {/* Unboxed Architectural Joined Gable */}
      <View style={{ width: markSize, height: markSize, position: 'relative' }}>
        {/* Left & Right Roof Slopes */}
        <View
          style={{
            position: 'absolute',
            top: Math.round(markSize * 0.12),
            left: 0,
            width: Math.round(markSize * 0.56),
            height: roofThickness,
            backgroundColor: primaryInk,
            transform: [{ rotate: '-34deg' }],
          }}
        />
        <View
          style={{
            position: 'absolute',
            top: Math.round(markSize * 0.12),
            right: 0,
            width: Math.round(markSize * 0.56),
            height: roofThickness,
            backgroundColor: primaryInk,
            transform: [{ rotate: '34deg' }],
          }}
        />
        {/* Left Full Pier & Right Split Structural Pier */}
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            left: Math.round(markSize * 0.1),
            width: pierW,
            height: Math.round(markSize * 0.56),
            backgroundColor: primaryInk,
          }}
        />
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            right: Math.round(markSize * 0.1),
            width: pierW,
            height: Math.round(markSize * 0.38),
            backgroundColor: primaryInk,
          }}
        />
        {/* Grounded Keystone Hearth Seam */}
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            left: Math.round((markSize - keystoneW) / 2),
            width: keystoneW,
            height: Math.round(markSize * 0.34),
            backgroundColor: keystoneInk,
          }}
        />
      </View>

      {!hideWordmark ? (
        <View style={styles.wordRow}>
          <Text
            style={[
              styles.wordmark,
              { fontSize: titleSize, color: primaryInk },
            ]}
          >
            Mender
          </Text>
          {showSubtitle ? (
            <>
              <View
                style={[
                  styles.vRule,
                  {
                    backgroundColor: isDark
                      ? PALETTE_SPEC.border.inverse
                      : PALETTE_SPEC.border.subtle,
                  },
                ]}
              />
              <Text
                style={[
                  styles.subtitle,
                  {
                    color: isDark
                      ? PALETTE_SPEC.text.inverseSecondary
                      : PALETTE_SPEC.text.muted,
                  },
                ]}
              >
                {subtitle}
              </Text>
            </>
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
  wordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  wordmark: {
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  vRule: {
    width: 1,
    height: 13,
  },
  subtitle: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
});
