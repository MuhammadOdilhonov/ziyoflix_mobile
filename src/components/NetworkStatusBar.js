import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import Toast from './Toast';

export default function NetworkStatusBar() {
  const [isConnected, setIsConnected] = useState(true);
  const [previousConnectionState, setPreviousConnectionState] = useState(true);
  const slideAnim = useSharedValue(-50); // Start above screen
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('error');
  const [networkSpeed, setNetworkSpeed] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const [latency, setLatency] = useState(null);
  const [fps, setFps] = useState(0);

  // Performance monitoring refs
  const lastFrameTime = useRef(Date.now());
  const frameCount = useRef(0);

  // Measure network speed
  const measureNetworkSpeed = async () => {
    if (!isConnected) return;

    try {
      const startTime = Date.now();
      // Using a slightly larger file for better accuracy if possible, or sticking to a reliable one
      const testFile = 'https://www.gstatic.com/webp/gallery/1.webp'; // A bit larger than logo but still small

      const response = await fetch(testFile + '?t=' + Date.now(), {
        method: 'GET',
        cache: 'no-cache',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0'
        }
      });

      if (!response.ok) throw new Error('Network response icon error');

      const blob = await response.blob();
      const endTime = Date.now();
      const duration = (endTime - startTime) / 1000; // in seconds

      if (duration === 0) return;

      const fileSizeInBytes = blob.size;
      const speedInBps = fileSizeInBytes / duration;

      // Convert to appropriate unit (Bytes/s to KB/s or MB/s)
      let speed;
      let unit;

      if (speedInBps < 1024) {
        speed = speedInBps;
        unit = 'B/s';
      } else if (speedInBps < 1024 * 1024) {
        speed = speedInBps / 1024;
        unit = 'KB/s';
      } else {
        speed = speedInBps / (1024 * 1024);
        unit = 'MB/s';
      }

      setNetworkSpeed({ value: speed.toFixed(1), unit });
    } catch (error) {
      // Sliently fail speed test to avoid annoying user
      console.log('Speed check failed:', error.message);
    }
  };

  // Measure FPS
  useEffect(() => {
    let animationFrameId;

    const measureFps = () => {
      const now = Date.now();
      frameCount.current++;

      // Calculate FPS every second
      if (now - lastFrameTime.current >= 1000) {
        setFps(Math.round(frameCount.current * 1000 / (now - lastFrameTime.current)));
        lastFrameTime.current = now;
        frameCount.current = 0;
      }

      animationFrameId = requestAnimationFrame(measureFps);
    };

    // Start measuring FPS
    animationFrameId = requestAnimationFrame(measureFps);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  useEffect(() => {
    // Test network connectivity by making requests to multiple sources
    const checkNetworkStatus = async () => {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);

        // Try multiple endpoints to ensure connectivity
        const promises = [
          fetch('https://www.google.com/favicon.ico', {
            method: 'HEAD',
            signal: controller.signal,
            cache: 'no-cache'
          }),
          fetch('https://api.publicapis.org/health', {
            method: 'GET',
            signal: controller.signal,
            cache: 'no-cache'
          }).catch(() => null) // Don't fail if server is down
        ];

        const startTime = Date.now();
        const results = await Promise.allSettled(promises);
        const pingTime = Date.now() - startTime;
        setLatency(pingTime);

        clearTimeout(timeoutId);

        // Consider connected if at least one request succeeds
        const hasConnection = results.some(result =>
          result.status === 'fulfilled' && result.value?.ok
        );

        // Check if connection state changed
        if (hasConnection !== isConnected) {
          setPreviousConnectionState(isConnected);
          setIsConnected(hasConnection);

          // Show appropriate toast message
          if (!hasConnection) {
            // Internet disconnected
            setToastMessage('Internet o\'chdi. Offline rejim yoqildi');
            setToastType('error');
            setShowToast(true);
          } else if (!previousConnectionState && hasConnection) {
            // Internet reconnected
            setToastMessage('Internet qayta ulandi. Online rejimga o\'tildi');
            setToastType('success');
            setShowToast(true);

            // Measure network speed when connection is restored
            measureNetworkSpeed();
          }
        }

        // If connected, measure speed periodically
        if (hasConnection) {
          measureNetworkSpeed();
        }
      } catch (error) {
        console.log('Network check failed:', error.message);
        if (isConnected) {
          setPreviousConnectionState(isConnected);
          setIsConnected(false);
          setToastMessage('Internet o\'chdi. Offline rejim yoqildi');
          setToastType('error');
          setShowToast(true);
        }
      }
    };

    // Check immediately
    checkNetworkStatus();

    // Check every 15 seconds
    const interval = setInterval(checkNetworkStatus, 15000);

    return () => {
      clearInterval(interval);
    };
  }, [isConnected, previousConnectionState]);

  // Animation for status bar
  useEffect(() => {
    if (!isConnected || expanded) {
      // Slide down when disconnected or when expanded
      slideAnim.value = withTiming(0, { duration: 300 });
    } else {
      // Slide up when connected and not expanded
      slideAnim.value = withTiming(-50, { duration: 300 });
    }
  }, [isConnected, expanded]);

  // Toggle expanded state
  const toggleExpanded = () => {
    setExpanded(!expanded);
  };


  // Create animated style for the status bar
  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateY: slideAnim.value }]
    };
  });

  return (
    <>
      {/* Network Status Bar */}
      <Animated.View
        style={[
          styles.container,
          { backgroundColor: isConnected ? '#10b981' : '#dc2626' },
          animatedStyle
        ]}
      >
        <View style={[styles.bar, { backgroundColor: isConnected ? '#059669' : '#b91c1c' }]} />

        <TouchableOpacity
          style={styles.textContainer}
          onPress={toggleExpanded}
          activeOpacity={0.8}
        >
          {!isConnected ? (
            <View style={styles.statusRow}>
              <Feather name="wifi-off" size={14} color="#fff" style={styles.icon} />
              <Text style={styles.text}>
                Internet aloqasi yo'q. Internetni yoqishingizni maslahat beramiz
              </Text>
              <Feather name={expanded ? "chevron-up" : "chevron-down"} size={14} color="#fff" />
            </View>
          ) : (
            <View style={styles.statusRow}>
              <Feather name="wifi" size={14} color="#fff" style={styles.icon} />
              <Text style={styles.text}>
                Internet ishlayapti
                {networkSpeed ? ` • ${networkSpeed.value} ${networkSpeed.unit}` : ''}
                {latency ? ` • ${latency}ms` : ''}
                {fps ? ` • ${fps} FPS` : ''}
              </Text>
              <Feather name={expanded ? "chevron-up" : "chevron-down"} size={14} color="#fff" />
            </View>
          )}

          {expanded && (
            <View style={styles.expandedContent}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Tezlik:</Text>
                <Text style={styles.detailValue}>
                  {networkSpeed ? `${networkSpeed.value} ${networkSpeed.unit}` : 'O\'lchanyapti...'}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Kechikish:</Text>
                <Text style={styles.detailValue}>
                  {latency ? `${latency} ms` : 'O\'lchanyapti...'}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>FPS:</Text>
                <Text style={styles.detailValue}>{fps}</Text>
              </View>

              <TouchableOpacity style={styles.refreshButton} onPress={measureNetworkSpeed}>
                <Feather name="refresh-cw" size={14} color="#fff" style={{ marginRight: 4 }} />
                <Text style={styles.refreshText}>Yangilash</Text>
              </TouchableOpacity>
            </View>
          )}
        </TouchableOpacity>
      </Animated.View>

      {/* Toast Notifications */}
      <Toast
        visible={showToast}
        message={toastMessage}
        type={toastType}
        duration={5000}
        onHide={() => setShowToast(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 9999,
    width: '100%',
  },
  bar: {
    width: '100%',
    height: 10, // Exactly 10px as requested
  },
  textContainer: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    flex: 1,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  icon: {
    marginRight: 8,
  },
  text: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  expandedContent: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.2)',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  detailLabel: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '600',
  },
  detailValue: {
    color: '#ffffff',
    fontSize: 11,
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.2)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 4,
    marginTop: 8,
    alignSelf: 'center',
  },
  refreshText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '600',
  },
});
