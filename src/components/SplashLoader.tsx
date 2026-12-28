import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { colors, fontSizes, spacing } from '../theme/tokens';
import { SphereLogo } from './SphereLogo';

const c = colors.light;

interface SplashLoaderProps {
  visible: boolean;
  onFinish: () => void;
}

/**
 * Editorial splash screen displaying the actual CyberSphere logo with a
 * smooth continuous sphere rotation before fading into the main feed.
 */
export function SplashLoader({ visible, onFinish }: SplashLoaderProps) {
  const opacity = useRef(new Animated.Value(1)).current;
  const scale = useRef(new Animated.Value(0.92)).current;

  useEffect(() => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 14,
      bounciness: 6,
    }).start();
  }, [scale]);

  useEffect(() => {
    if (visible) return;
    Animated.timing(opacity, {
      toValue: 0,
      duration: 360,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) onFinish();
    });
  }, [visible, opacity, onFinish]);

  return (
    <Animated.View pointerEvents={visible ? 'auto' : 'none'} style={[styles.root, { opacity }]}>
      <Animated.View style={[styles.center, { transform: [{ scale }] }]}>
        <View style={styles.halo}>
          <SphereLogo size={118} rotating durationMs={3200} />
        </View>
        <Text style={styles.wordmark}>CyberSphere</Text>
        <Text style={styles.tagline}>Unroll Loop Technologies</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  center: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  halo: {
    padding: 12,
    borderRadius: 9999,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    marginBottom: spacing.sm,
  },
  wordmark: {
    fontSize: fontSizes.displayLg,
    fontWeight: '700',
    color: c.onSurface,
    letterSpacing: -0.4,
  },
  tagline: {
    fontSize: fontSizes.bodyMd,
    color: c.onSurfaceVariant,
    letterSpacing: 0.3,
  },
});
