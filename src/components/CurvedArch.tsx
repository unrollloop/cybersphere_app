import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

interface CurvedArchProps {
  fill: string;
  height?: number;
}

/**
 * Signature convex upward-curving arch mask from the CyberSphere Editorial
 * Stitch design system, transitioning hero photography into cream surfaces.
 */
export function CurvedArch({ fill, height = 34 }: CurvedArchProps) {
  return (
    <View style={[styles.container, { height }]} pointerEvents="none">
      <Svg width="100%" height={height} viewBox="0 0 390 38" preserveAspectRatio="none">
        <Path d="M0,38 C115,0 275,0 390,38 L390,38 L0,38 Z" fill={fill} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
});
