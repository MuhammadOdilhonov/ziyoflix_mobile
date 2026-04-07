import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';

export default function SnowCap() {
    const { isDarkMode } = useTheme();

    // Snow only visible in dark mode
    if (!isDarkMode) return null;

    // Generate random "drips" to mock a realistic snow cap
    // This avoids external images and ensures it always works/loads instantly.
    const drips = useMemo(() => {
        const items = [];
        // We create a lot of overlapping drips to make it look like a continuous melting snow layer
        const count = 20;
        for (let i = 0; i < count; i++) {
            // Randomize width, height, and position
            const width = 10 + Math.random() * 15;
            const height = 10 + Math.random() * 15;
            const left = (i * (100 / count)) - 5 + '%'; // Spread across width
            const top = Math.random() * 5; // Slight vertical variation for the "base"
            items.push({ width, height, left, top });
        }
        return items;
    }, []);

    return (
        <View style={styles.container} pointerEvents="none">
            {/* 1. Main smoothed top layer (The "Blanket") */}
            <View style={styles.snowBlanket} />

            {/* 2. The Drips (Icicles/Melting Snow) */}
            <View style={styles.dripContainer}>
                {drips.map((drip, index) => (
                    <View
                        key={index}
                        style={[
                            styles.drip,
                            {
                                width: drip.width,
                                height: drip.height,
                                left: drip.left,
                                top: drip.top
                            }
                        ]}
                    />
                ))}
            </View>

            {/* 3. Shine/Reflection Details (Optional, for "High Quality" look) */}
            <View style={styles.shineLayer} />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        top: -12, // Sit on top
        left: 0,
        right: 0,
        height: 30,
        zIndex: 999,
    },
    snowBlanket: {
        position: 'absolute',
        top: 4,
        left: -2,
        right: -2,
        height: 12,
        backgroundColor: '#ffffff',
        borderRadius: 8,
        // Add realistic shadow/glow for depth
        shadowColor: '#ffffff',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 5,
        elevation: 2,
    },
    dripContainer: {
        position: 'absolute',
        top: 10, // Start drips below the blanket top
        left: 0,
        right: 0,
        height: 20,
        flexDirection: 'row',
    },
    drip: {
        position: 'absolute',
        backgroundColor: '#ffffff',
        borderBottomLeftRadius: 20,
        borderBottomRightRadius: 20,
        borderTopLeftRadius: 10, // Blend in
        borderTopRightRadius: 10,
        // Subtle shadow for 3D effect on each drip
        shadowColor: '#a1a1aa',
        shadowOpacity: 0.2,
        shadowRadius: 1,
        shadowOffset: { width: 1, height: 1 },
    },
    shineLayer: {
        position: 'absolute',
        top: 6,
        left: 10,
        width: '30%',
        height: 4,
        backgroundColor: 'rgba(255,255,255, 0.8)',
        borderRadius: 4,
    }
});
