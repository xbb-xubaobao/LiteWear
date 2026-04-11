import React, { useCallback } from 'react';
import { Pressable, PressableProps, ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  interpolate,
  runOnJS,
} from 'react-native-reanimated';
import { LGSpring, LGPress } from '@/theme/liquidGlass';

interface TouchableGlassProps extends PressableProps {
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  pressScale?: number;
  springConfig?: { damping: number; stiffness: number; mass: number };
  hapticFeedback?: boolean;
  onPress?: (() => void) | null;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function TouchableGlass({
  children,
  style,
  pressScale = LGPress.scaleDown,
  springConfig = LGSpring.jelly,
  hapticFeedback = false,
  onPress,
  ...rest
}: TouchableGlassProps) {
  const scale = useSharedValue(1);
  const borderGlow = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: scale.value },
    ],
    borderWidth: interpolate(borderGlow.value, [0, 1], [1, 1.5]),
  }));

  const handlePressIn = useCallback(() => {
    scale.value = withSpring(pressScale, springConfig);
    borderGlow.value = withSpring(1, { damping: 15, stiffness: 300 });
    if (hapticFeedback) {
      try {
        require('react-native').Vibration?.vibrate?.(10);
      } catch {}
    }
  }, [pressScale, springConfig, hapticFeedback]);

  const handlePressOut = useCallback(() => {
    scale.value = withSequence(
      withSpring(1.02, { damping: 15, stiffness: 400, mass: 0.5 }),
      withSpring(1, springConfig)
    );
    borderGlow.value = withSpring(0, { damping: 15, stiffness: 300 });
  }, [springConfig]);

  return (
    <AnimatedPressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={onPress}
      style={[style, animatedStyle]}
      {...rest}
    >
      {children}
    </AnimatedPressable>
  );
}
