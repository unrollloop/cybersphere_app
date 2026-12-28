import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

const LOGO_SOURCE = require('../../assets/logo.png');

interface SphereLogoProps {
  size?: number;
  rotating?: boolean;
  durationMs?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Actual CyberSphere woven-sphere logo (from src/res/icon.png).
 * Set `rotating` to smoothly spin the sphere (e.g., on the splash screen).
 */
export function SphereLogo({
  size = 38,
  rotating = false,
  durationMs = 3600,
  style,
}: SphereLogoProps) {
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!rotating) {
      spin.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: durationMs,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [rotating, durationMs, spin]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Animated.View
      style={[
        styles.wrap,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          transform: rotating ? [{ rotate }] : undefined,
        },
        style,
      ]}
    >
      <Image
        source={LOGO_SOURCE}
        style={{ width: size, height: size, borderRadius: size / 2 }}
        resizeMode="contain"
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
