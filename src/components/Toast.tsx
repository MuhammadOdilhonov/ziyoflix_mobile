import React, { useState, useEffect, useRef } from 'react';
import { Text, StyleSheet, Animated, type ViewStyle } from 'react-native';

export type ToastType = 'success' | 'error' | 'warning' | 'default';

interface ToastProps {
  visible: boolean;
  message: string;
  type?: ToastType;
  duration?: number;
  onHide?: () => void;
}

export default function Toast({ visible, message, type = 'error', duration = 5000, onHide }: ToastProps) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(-100)).current;
  const [fadeValue, setFadeValue] = useState(0);

  const hideToast = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: -100, duration: 300, useNativeDriver: true }),
    ]).start(() => {
      onHide?.();
    });
  };

  useEffect(() => {
    const id = fadeAnim.addListener(({ value }) => setFadeValue(value));
    return () => fadeAnim.removeListener(id);
  }, [fadeAnim]);

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]).start();

      const timer = setTimeout(() => hideToast(), duration);
      return () => clearTimeout(timer);
    }
    hideToast();
  }, [visible, duration]);

  if (!visible && fadeValue === 0) return null;

  const getToastStyle = (): ViewStyle => {
    switch (type) {
      case 'success':
        return { backgroundColor: '#059669', borderColor: '#047857' };
      case 'error':
        return { backgroundColor: '#dc2626', borderColor: '#b91c1c' };
      case 'warning':
        return { backgroundColor: '#d97706', borderColor: '#b45309' };
      default:
        return { backgroundColor: '#6b7280', borderColor: '#4b5563' };
    }
  };

  return (
    <Animated.View
      style={[
        styles.container,
        getToastStyle(),
        { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
      ]}
    >
      <Text style={styles.message}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 60,
    left: 16,
    right: 16,
    zIndex: 9998,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  message: { color: '#ffffff', fontSize: 14, fontWeight: '600', textAlign: 'center' },
});
