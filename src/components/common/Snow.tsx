import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, useWindowDimensions, Text } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withDelay,
  Easing,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import * as Device from 'expo-device';
import { useTheme } from '../../context/ThemeContext';

const NUM_SNOWFLAKES = 16;
const FLAKES = ['❄', '❅', '❆', '✻', '✧', '•'];

interface FlakeConfig {
  startXRatio: number;
  drift: number;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
  char: string;
}

const Snowflake = ({ config, width, height }: { config: FlakeConfig; width: number; height: number }) => {
  const { isDarkMode } = useTheme();
  const startY = -40;
  const endY = height + 80;

  const translateY = useSharedValue(startY);
  const translateX = useSharedValue(config.startXRatio * width);
  const rotate = useSharedValue(0);

  const snowColor = isDarkMode ? '#e2e8f0' : '#38bdf8';

  useEffect(() => {
    translateY.value = startY;
    translateY.value = withDelay(
      config.delay,
      withRepeat(
        withTiming(endY, { duration: config.duration, easing: Easing.linear }),
        -1,
        false,
      ),
    );

    translateX.value = withDelay(
      config.delay,
      withRepeat(
        withTiming(config.startXRatio * width + config.drift, {
          duration: config.duration / 2,
          easing: Easing.inOut(Easing.sin),
        }),
        -1,
        true,
      ),
    );

    rotate.value = withRepeat(
      withTiming(360, { duration: config.duration * 1.6, easing: Easing.linear }),
      -1,
      false,
    );
  }, [config, endY, rotate, startY, translateX, translateY, width]);

  const animatedStyle = useAnimatedStyle(() => {
    const fadeOpacity = interpolate(
      translateY.value,
      [-40, 20, height * 0.72, height - 20],
      [0, config.opacity, config.opacity * 0.75, 0],
      Extrapolation.CLAMP,
    );

    return {
      transform: [
        { translateY: translateY.value },
        { translateX: translateX.value },
        { rotate: `${rotate.value}deg` },
      ],
      opacity: fadeOpacity,
    };
  });

  return (
    <Animated.View style={[styles.snowflake, animatedStyle]} pointerEvents="none">
      <Text style={{ color: snowColor, fontSize: config.size }}>{config.char}</Text>
    </Animated.View>
  );
};

export default function Snow() {
  const { width, height } = useWindowDimensions();
  const [shouldShow, setShouldShow] = useState(false);

  const flakes = useMemo<FlakeConfig[]>(
    () =>
      Array.from({ length: NUM_SNOWFLAKES }).map((_, i) => ({
        startXRatio: Math.random() * 0.94 + 0.03,
        drift: Math.random() * 36 - 18,
        size: Math.random() * 6 + 7,
        duration: Math.random() * 4500 + 8500,
        delay: i * 550,
        opacity: Math.random() * 0.35 + 0.2,
        char: FLAKES[i % FLAKES.length],
      })),
    [],
  );

  useEffect(() => {
    const ramGB = (Device.totalMemory || 0) / 1024 ** 3;
    const allowRAM = ramGB === 0 || ramGB >= 3.5;
    setShouldShow(allowRAM);
  }, []);

  if (!shouldShow || width === 0 || height === 0) return null;

  return (
    <View style={styles.container} pointerEvents="none">
      {flakes.map((config, i) => (
        <Snowflake key={i} config={config} width={width} height={height} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
    zIndex: 999,
    elevation: 0,
  },
  snowflake: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: 'transparent',
  },
});
