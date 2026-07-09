import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import Toast, { type ToastType } from './Toast';

interface NetworkSpeed {
  value: string;
  unit: string;
}

export default function NetworkStatusBar() {
  const [isConnected, setIsConnected] = useState(true);
  const [previousConnectionState, setPreviousConnectionState] = useState(true);
  const slideAnim = useSharedValue(-50);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<ToastType>('error');
  const [networkSpeed, setNetworkSpeed] = useState<NetworkSpeed | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [latency, setLatency] = useState<number | null>(null);
  const [fps, setFps] = useState(0);

  const lastFrameTime = useRef(Date.now());
  const frameCount = useRef(0);

  const measureNetworkSpeed = async () => {
    if (!isConnected) return;
    try {
      const startTime = Date.now();
      const testFile = 'https://www.gstatic.com/webp/gallery/1.webp';
      const response = await fetch(`${testFile}?t=${Date.now()}`, {
        method: 'GET',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          Pragma: 'no-cache',
          Expires: '0',
        },
      });
      if (!response.ok) throw new Error('Network response error');

      const blob = await response.blob();
      const duration = (Date.now() - startTime) / 1000;
      if (duration === 0) return;

      const speedInBps = blob.size / duration;
      let speed: number;
      let unit: string;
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
      console.log('Speed check failed:', error instanceof Error ? error.message : error);
    }
  };

  useEffect(() => {
    let animationFrameId: number;
    const measureFps = () => {
      const now = Date.now();
      frameCount.current++;
      if (now - lastFrameTime.current >= 1000) {
        setFps(Math.round((frameCount.current * 1000) / (now - lastFrameTime.current)));
        lastFrameTime.current = now;
        frameCount.current = 0;
      }
      animationFrameId = requestAnimationFrame(measureFps);
    };
    animationFrameId = requestAnimationFrame(measureFps);
    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  useEffect(() => {
    const checkNetworkStatus = async () => {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);

        const promises = [
          fetch('https://www.google.com/favicon.ico', {
            method: 'HEAD',
            signal: controller.signal,
          }),
          fetch('https://api.publicapis.org/health', {
            method: 'GET',
            signal: controller.signal,
          }).catch(() => null),
        ];

        const startTime = Date.now();
        const results = await Promise.allSettled(promises);
        setLatency(Date.now() - startTime);
        clearTimeout(timeoutId);

        const hasConnection = results.some(
          (result) => result.status === 'fulfilled' && (result.value as Response | null)?.ok,
        );

        if (hasConnection !== isConnected) {
          setPreviousConnectionState(isConnected);
          setIsConnected(hasConnection);
          if (!hasConnection) {
            setToastMessage("Internet o'chdi. Offline rejim yoqildi");
            setToastType('error');
            setShowToast(true);
          } else if (!previousConnectionState && hasConnection) {
            setToastMessage("Internet qayta ulandi. Online rejimga o'tildi");
            setToastType('success');
            setShowToast(true);
            measureNetworkSpeed();
          }
        }

        if (hasConnection) measureNetworkSpeed();
      } catch (error) {
        console.log('Network check failed:', error instanceof Error ? error.message : error);
        if (isConnected) {
          setPreviousConnectionState(isConnected);
          setIsConnected(false);
          setToastMessage("Internet o'chdi. Offline rejim yoqildi");
          setToastType('error');
          setShowToast(true);
        }
      }
    };

    checkNetworkStatus();
    const interval = setInterval(checkNetworkStatus, 15000);
    return () => clearInterval(interval);
  }, [isConnected, previousConnectionState]);

  useEffect(() => {
    slideAnim.value = withTiming(!isConnected || expanded ? 0 : -50, { duration: 300 });
  }, [isConnected, expanded]);

  const toggleExpanded = () => setExpanded((v) => !v);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: slideAnim.value }],
  }));

  return (
    <>
      <Animated.View
        style={[styles.container, { backgroundColor: isConnected ? '#10b981' : '#dc2626' }, animatedStyle]}
      >
        <View style={[styles.bar, { backgroundColor: isConnected ? '#059669' : '#b91c1c' }]} />

        <TouchableOpacity style={styles.textContainer} onPress={toggleExpanded} activeOpacity={0.8}>
          {!isConnected ? (
            <View style={styles.statusRow}>
              <Feather name="wifi-off" size={14} color="#fff" style={styles.icon} />
              <Text style={styles.text}>
                Internet aloqasi yo'q. Internetni yoqishingizni maslahat beramiz
              </Text>
              <Feather name={expanded ? 'chevron-up' : 'chevron-down'} size={14} color="#fff" />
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
              <Feather name={expanded ? 'chevron-up' : 'chevron-down'} size={14} color="#fff" />
            </View>
          )}

          {expanded && (
            <View style={styles.expandedContent}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Tezlik:</Text>
                <Text style={styles.detailValue}>
                  {networkSpeed ? `${networkSpeed.value} ${networkSpeed.unit}` : "O'lchanyapti..."}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Kechikish:</Text>
                <Text style={styles.detailValue}>{latency ? `${latency} ms` : "O'lchanyapti..."}</Text>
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
  container: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 9999, width: '100%' },
  bar: { width: '100%', height: 10 },
  textContainer: { paddingHorizontal: 12, paddingVertical: 4, flex: 1 },
  statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 2 },
  icon: { marginRight: 8 },
  text: { color: '#ffffff', fontSize: 11, fontWeight: '600', flex: 1 },
  expandedContent: { marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.2)' },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  detailLabel: { color: '#ffffff', fontSize: 11, fontWeight: '600' },
  detailValue: { color: '#ffffff', fontSize: 11 },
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
  refreshText: { color: '#ffffff', fontSize: 11, fontWeight: '600' },
});
