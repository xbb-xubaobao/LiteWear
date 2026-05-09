import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Gesture, GestureDetector, RectButton } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';

const SPRING = { damping: 18, stiffness: 220, mass: 0.8, overshootClamping: false };

interface SwipeableRowProps {
  children: React.ReactNode;
  actionWidth?: number;
  onAction: () => void;
  actionContent: React.ReactNode;
  enabled?: boolean;
}

export default function SwipeableRow({
  children,
  actionWidth = 80,
  onAction,
  actionContent,
  enabled = true,
}: SwipeableRowProps) {
  const translateX = useSharedValue(0);
  const originX = useSharedValue(0);

  const closeRow = () => {
    translateX.value = withSpring(0, SPRING);
    originX.value = 0;
  };

  const handlePress = () => {
    closeRow();
    onAction();
  };

  const panGesture = Gesture.Pan()
    .enabled(enabled)
    .activeOffsetX([-10, 10])
    .failOffsetY([-8, 8])
    .onUpdate((e) => {
      const next = originX.value + e.translationX;
      if (next > 0) {
        translateX.value = next * 0.2;
      } else {
        translateX.value = Math.max(-actionWidth * 1.05, next);
      }
    })
    .onEnd((e) => {
      const vx = e.velocityX;
      const tx = translateX.value;

      if (tx < -actionWidth * 0.4 || vx < -400) {
        translateX.value = withSpring(-actionWidth, SPRING);
        originX.value = -actionWidth;
      } else {
        translateX.value = withSpring(0, SPRING);
        originX.value = 0;
      }
    });

  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const actionSlide = useAnimatedStyle(() => {
    const reveal = Math.min(1, -translateX.value / actionWidth);
    return {
      opacity: reveal > 0.05 ? 1 : 0,
      transform: [{ translateX: actionWidth * (1 - reveal) }],
    };
  });

  if (!enabled) {
    return <>{children}</>;
  }

  return (
    <GestureDetector gesture={panGesture}>
      <View style={styles.container}>
        <Animated.View style={[styles.actionContainer, { width: actionWidth }, actionSlide]}>
          <RectButton
            style={[styles.actionButton, { width: actionWidth }]}
            onPress={handlePress}
          >
            {actionContent}
          </RectButton>
        </Animated.View>
        <Animated.View style={[styles.contentContainer, contentStyle]}>
          {children}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'hidden',
  },
  actionContainer: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionButton: {
    justifyContent: 'center',
    alignItems: 'center',
    height: '100%',
  },
  contentContainer: {
    position: 'relative',
    zIndex: 1,
  },
});
