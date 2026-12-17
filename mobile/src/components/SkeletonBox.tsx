import React, { useEffect, useRef } from 'react';
import { Animated, DimensionValue, StyleProp, View, ViewStyle } from 'react-native';
import { PALETTE_SPEC } from '../theme/tokens';

interface SkeletonBoxProps {
  width?: DimensionValue;
  height: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Animated pulsing warm-stone (#F2EDE4 / #E2DAD0) skeleton placeholder for loading lists and cards.
 */
export function SkeletonBox({
  width = '100%',
  height,
  borderRadius = 12,
  style,
}: SkeletonBoxProps) {
  const pulse = useRef(new Animated.Value(0.2)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.2,
          duration: 750,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: PALETTE_SPEC.bg.muted,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      <Animated.View
        style={{
          flex: 1,
          backgroundColor: PALETTE_SPEC.border.subtle,
          opacity: pulse,
        }}
      />
    </View>
  );
}
