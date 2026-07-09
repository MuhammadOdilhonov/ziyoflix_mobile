import React, { useMemo } from 'react';
import { View, StyleSheet, type DimensionValue } from 'react-native';
import { useTheme } from '../../context/ThemeContext';

interface Drip {
  width: number;
  height: number;
  left: DimensionValue;
  top: number;
}

export default function SnowCap() {
  const { isDarkMode } = useTheme();

  const drips = useMemo<Drip[]>(() => {
    const items: Drip[] = [];
    const count = 20;
    for (let i = 0; i < count; i++) {
      const width = 10 + Math.random() * 15;
      const height = 10 + Math.random() * 15;
      const left = (`${i * (100 / count) - 5}%`) as DimensionValue;
      const top = Math.random() * 5;
      items.push({ width, height, left, top });
    }
    return items;
  }, []);

  // Snow faqat dark mode'da ko'rinadi (hooks'dan keyin return)
  if (!isDarkMode) return null;

  return (
    <View style={styles.container} pointerEvents="none">
      <View style={styles.snowBlanket} />
      <View style={styles.dripContainer}>
        {drips.map((drip, index) => (
          <View
            key={index}
            style={[
              styles.drip,
              { width: drip.width, height: drip.height, left: drip.left, top: drip.top },
            ]}
          />
        ))}
      </View>
      <View style={styles.shineLayer} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute', top: -12, left: 0, right: 0, height: 30, zIndex: 999 },
  snowBlanket: {
    position: 'absolute',
    top: 4,
    left: -2,
    right: -2,
    height: 12,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    shadowColor: '#ffffff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 5,
    elevation: 2,
  },
  dripContainer: { position: 'absolute', top: 10, left: 0, right: 0, height: 20, flexDirection: 'row' },
  drip: {
    position: 'absolute',
    backgroundColor: '#ffffff',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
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
  },
});
