import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { LGColors, LGRadius, LGShadows } from '@/theme/liquidGlass';

interface GlassCardProps {
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  variant?: 'glass' | 'solid' | 'elevated' | 'iridescentPink' | 'iridescentBlue' | 'iridescentPurple';
  padding?: number;
}

export default function GlassCard({
  children,
  style,
  variant = 'glass',
  padding = 16,
}: GlassCardProps) {
  const variantStyle = getVariantStyle(variant);

  return (
    <View style={[styles.base, variantStyle, { padding }, style]}>
      <View style={styles.highlight} pointerEvents="none" />
      {children}
    </View>
  );
}

function getVariantStyle(variant: string): ViewStyle {
  switch (variant) {
    case 'solid':
      return {
        backgroundColor: LGColors.bgCardSolid,
        borderColor: LGColors.borderSubtle,
      };
    case 'elevated':
      return {
        backgroundColor: LGColors.bgCardSolid,
        borderColor: LGColors.border,
        ...LGShadows.elevated,
      };
    case 'iridescentPink':
      return {
        backgroundColor: LGColors.iridescentPink,
        borderColor: 'rgba(255, 158, 205, 0.25)',
      };
    case 'iridescentBlue':
      return {
        backgroundColor: LGColors.iridescentBlue,
        borderColor: 'rgba(144, 224, 239, 0.3)',
      };
    case 'iridescentPurple':
      return {
        backgroundColor: LGColors.iridescentPurple,
        borderColor: 'rgba(162, 155, 254, 0.3)',
      };
    default:
      return {
        backgroundColor: LGColors.bgCard,
        borderColor: LGColors.glassBorder,
      };
  }
}

const styles = StyleSheet.create({
  base: {
    borderRadius: LGRadius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    ...LGShadows.card,
  },
  highlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: LGColors.glassHighlight,
  },
});
