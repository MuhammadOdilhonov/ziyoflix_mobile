import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Dimensions, Text } from 'react-native';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withRepeat,
    withTiming,
    Easing,
    withSequence,
} from 'react-native-reanimated';
import * as Device from 'expo-device';
import * as FileSystem from 'expo-file-system/legacy';
import { useTheme } from '../../context/ThemeContext';

const { width, height } = Dimensions.get('window');
const NUM_SNOWFLAKES = 30; // Snowflake soni

// Turli snowflake belgilar
const FLAKES = ['❄', '❅', '❆', '✻', '✼', '❇', '❈', '❉', '❊', '*', '•', '·', '｡', '✧', '⋆'];

const Snowflake = () => {
    const { isDarkMode } = useTheme();

    const startX = Math.random() * width;
    const size = Math.random() * 15 + 8;
    const duration = Math.random() * 5000 + 8000;
    const initialOpacity = Math.random() * 0.6 + 0.3;
    const char = FLAKES[Math.floor(Math.random() * FLAKES.length)];
    const initialY = Math.random() * height;

    const translateY = useSharedValue(initialY);
    const translateX = useSharedValue(startX);
    const rotate = useSharedValue(0);

    const snowColor = isDarkMode ? '#ffffff' : '#3b82f6';

    useEffect(() => {
        const distanceToBottom = height + 50 - initialY;
        const timeToBottom = (distanceToBottom / (height + 70)) * duration;

        // Vertical harakat
        translateY.value = withRepeat(
            withSequence(
                withTiming(height + 50, { duration: timeToBottom, easing: Easing.linear }),
                withTiming(-50, { duration: 0 })
            ),
            -1
        );

        // Horizontal siljish
        translateX.value = withRepeat(
            withTiming(startX + (Math.random() * 60 - 30), {
                duration: duration / 2,
                easing: Easing.sin,
            }),
            -1,
            true
        );

        // Rotate harakat
        rotate.value = withRepeat(
            withTiming(360, { duration: duration * 2, easing: Easing.linear }),
            -1
        );
    }, []);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [
            { translateY: translateY.value },
            { translateX: translateX.value },
            { rotate: `${rotate.value}deg` },
        ],
        opacity: initialOpacity,
    }));

    return (
        <Animated.View style={[styles.snowflake, animatedStyle]} pointerEvents="none">
            <Text style={{ color: snowColor, fontSize: size }}>{char}</Text>
        </Animated.View>
    );
};

export default function Snow() {
    const [shouldShow, setShouldShow] = useState(false);

    useEffect(() => {
        async function checkRequirements() {
            try {
                const ramGB = (Device.totalMemory ?? 0) / (1024 ** 3);
                const storageGB =
                    (await FileSystem.getTotalDiskCapacityAsync()) / (1024 ** 3);

                console.log('RAM GB:', ramGB.toFixed(2));
                console.log('Storage GB:', storageGB.toFixed(2));
                console.log('Model:', Device.modelName);
                console.log('Brand:', Device.brand);

                // ❄️ Shart: RAM ≥ 3.5, Storage ≥ 50
                const allowRAM = ramGB >= 3.5;
                const allowStorage = storageGB >= 50;

                const result = allowRAM && allowStorage;
                console.log('SHOW SNOW:', result);

                setShouldShow(result);
            } catch (e) {
                console.log('Hardware check failed', e);
                setShouldShow(false);
            }
        }

        checkRequirements();
    }, []);

    if (!shouldShow) return null;

    return (
        <View style={styles.container} pointerEvents="none">
            {Array.from({ length: NUM_SNOWFLAKES }).map((_, i) => (
                <Snowflake key={i} />
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        ...StyleSheet.absoluteFillObject,
        zIndex: 9999,
        elevation: 9999,
    },
    snowflake: {
        position: 'absolute',
        top: -50,
        left: 0,
        backgroundColor: 'transparent',
    },
});
