import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useIsFocused } from '@react-navigation/native';
import Feather from '@expo/vector-icons/Feather';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import apiService from '../../services/apiService';
import { approveQrLogin, parseQrPayload } from '../../services/apiQr';
import devicesAPI from '../../services/apiDevices';

const { width } = Dimensions.get('window');
const SCAN_SIZE = Math.min(264, width - 84);

export default function QRScannerScreen({ navigation }: any) {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const { isAuthenticated } = useAuth();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const [permission, requestPermission] = useCameraPermissions();

  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const [torch, setTorch] = useState(false);
  const [zoom, setZoom] = useState(0);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const scanLineAnim = useRef(new Animated.Value(0)).current;
  const cornerPulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!permission) {
      requestPermission();
    }
  }, [permission, requestPermission]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scanLineAnim, {
          toValue: 1,
          duration: 1900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(scanLineAnim, {
          toValue: 0,
          duration: 1900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(cornerPulse, {
          toValue: 1.035,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(cornerPulse, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    pulse.start();

    return () => {
      loop.stop();
      pulse.stop();
    };
  }, [cornerPulse, scanLineAnim]);

  const handleBarCodeScanned = async ({ data }: { data: string }) => {
    if (scanned || loading || !data) return;

    setScanned(true);
    setLoading(true);
    const raw = data.trim();

    try {
      const access = await AsyncStorage.getItem('access');
      if (!access) {
        Alert.alert(
          'Tizimga kirish kerak',
          "QR-kod orqali tasdiqlash uchun avval ilovada hisobingizga kiring.",
          [
            { text: 'Bekor', style: 'cancel', onPress: () => setScanned(false) },
            { text: 'Tizimga kirish', onPress: () => navigation.navigate('Login') },
          ],
        );
        return;
      }

      // 1) Web-to-Mobile QR Connect JSON: { type: 'login_request', session_id }
      let sessionId = parseQrPayload(raw);

      if (!sessionId && raw.includes('session_id=')) {
        const m = raw.match(/[?&]session_id=([^&]+)/);
        if (m?.[1]) sessionId = decodeURIComponent(m[1]);
      } else if (!sessionId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(raw)) {
        sessionId = raw;
      }

      if (sessionId) {
        const result = await approveQrLogin(sessionId);
        if (result?.status === 'approved') {
          Alert.alert(
            'Muvaffaqiyatli!',
            "Veb-saytdagi hisobingiz tasdiqlandi va tizimga kirildi.",
            [{ text: 'OK', onPress: () => navigation.goBack() }],
          );
          return;
        }
      }

      // 2) Encrypted token QR payload: { token, signature }
      let parsedObj: any = null;
      try {
        parsedObj = JSON.parse(raw);
      } catch {
        // single-quoted Python dict fallback if needed
        if (raw.startsWith('{') && raw.includes("'token'")) {
          try {
            parsedObj = JSON.parse(raw.replace(/'/g, '"'));
          } catch {
            parsedObj = null;
          }
        }
      }

      if (parsedObj?.token && parsedObj?.signature) {
        const dev = await devicesAPI.getDeviceInfo();
        const scanRes = await apiService.post('/auth/qr/scan/', {
          token: parsedObj.token,
          signature: parsedObj.signature,
          device_id: dev.device_id,
          device_name: dev.device_name,
          device_type: dev.device_type,
        }, { validateStatus: (s) => s < 500 });

        if (scanRes.status >= 200 && scanRes.status < 300) {
          Alert.alert(
            'Muvaffaqiyatli!',
            'QR-kod muvaffaqiyatli skanerlandi!',
            [{ text: 'OK', onPress: () => navigation.goBack() }],
          );
          return;
        }
        const errTxt = (scanRes.data as any)?.error || "QR-kod muddati o'tgan yoki noto'g'ri";
        Alert.alert('Xatolik', errTxt, [{ text: 'Qayta urinish', onPress: () => setScanned(false) }]);
        return;
      }

      Alert.alert(
        "Noto'g'ri QR-kod",
        "Iltimos, ZiyoFlix veb-saytidagi kirish QR-kodini skanerlang.",
        [{ text: 'Qayta urinish', onPress: () => setScanned(false) }],
      );
    } catch (error: any) {
      if (error?.response?.status === 401) {
        Alert.alert(
          'Sessiya muddati tugagan',
          "QR-kodni tasdiqlash uchun ilovada hisobingizga qayta kiring.",
          [
            { text: 'Bekor', style: 'cancel', onPress: () => setScanned(false) },
            { text: 'Tizimga kirish', onPress: () => navigation.navigate('Login') },
          ],
        );
      } else {
        console.warn('QR approval error:', error?.response?.data || error?.message);
        const serverErr =
          error?.response?.data?.error ||
          error?.response?.data?.detail ||
          "Sessiya muddati o'tgan yoki serverga ulanib bo'lmadi.";
        Alert.alert('Xatolik', serverErr, [
          { text: 'Qayta urinish', onPress: () => setScanned(false) },
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  const scanTranslateY = scanLineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [10, SCAN_SIZE - 14],
  });

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={[styles.centerContainer, { backgroundColor: theme.background }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.floatingBack, { top: Math.max(insets.top, 12) + 8, left: 16 }]}
        >
          <Feather name="arrow-left" size={22} color="#fff" />
        </TouchableOpacity>
        <View style={[styles.permIconCircle, { backgroundColor: 'rgba(16, 185, 129, 0.14)' }]}>
          <Feather name="lock" size={38} color="#10b981" />
        </View>
        <Text style={[styles.permTitle, { color: theme.text }]}>{t('qr.loginRequired', 'Tizimga kirish kerak')}</Text>
        <Text style={[styles.permSub, { color: theme.secondaryText }]}>
          {t('qr.loginRequiredSub', "Veb-brauzerdagi QR-kodni tasdiqlash uchun avval mobil ilovada hisobingizga kiring.")}
        </Text>
        <TouchableOpacity
          style={[styles.permBtn, { backgroundColor: theme.primary }]}
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={styles.permBtnText}>{t('header.login')}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  if (!permission) {
    return (
      <SafeAreaView style={[styles.centerContainer, { backgroundColor: '#020617' }]}>
        <ActivityIndicator size="large" color="#10b981" />
        <Text style={styles.stateText}>{t('qr.checkingCam', 'Kamera ruxsati tekshirilmoqda...')}</Text>
      </SafeAreaView>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={[styles.centerContainer, { backgroundColor: theme.background }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.floatingBack, { top: Math.max(insets.top, 12) + 8, left: 16 }]}
        >
          <Feather name="arrow-left" size={22} color="#fff" />
        </TouchableOpacity>
        <View style={[styles.permIconCircle, { backgroundColor: 'rgba(16, 185, 129, 0.14)' }]}>
          <Feather name="camera-off" size={38} color="#10b981" />
        </View>
        <Text style={[styles.permTitle, { color: theme.text }]}>{t('qr.camPermission', 'Kamera ruxsati kerak')}</Text>
        <Text style={[styles.permSub, { color: theme.secondaryText }]}>
          {t('qr.camPermissionSub', "Veb-saytdagi QR-kodni skanerlash va tezkor kirish uchun kameradan foydalanishga ruxsat bering.")}
        </Text>
        <TouchableOpacity
          style={[styles.permBtn, { backgroundColor: theme.primary }]}
          onPress={requestPermission}
        >
          <Text style={styles.permBtnText}>{t('qr.grantCam', 'Kameraga ruxsat berish')}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      {isFocused && (
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          enableTorch={torch}
          zoom={zoom}
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
          onMountError={(e) => {
            console.warn('Camera mount error:', e?.message);
            setCameraError("Kamera ishga tushmadi. Qurilma ruxsatlarini tekshiring.");
          }}
        />
      )}

      <View style={styles.scrimOverlay} pointerEvents="box-none">
        <View style={styles.topScrim}>
          <View style={[styles.headerBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={styles.circleBtn}
              activeOpacity={0.8}
            >
              <Feather name="arrow-left" size={21} color="#ffffff" />
            </TouchableOpacity>

            <View style={styles.titlePill}>
              <Feather name="maximize" size={14} color="#10b981" />
              <Text style={styles.headerTitle}>{t('qr.title', 'QR-kod skaneri')}</Text>
            </View>

            <TouchableOpacity
              onPress={() => setTorch((prev) => !prev)}
              style={[styles.circleBtn, torch && styles.circleBtnActive]}
              activeOpacity={0.8}
            >
              <Feather name={torch ? 'zap' : 'zap-off'} size={19} color={torch ? '#0b1220' : '#ffffff'} />
            </TouchableOpacity>
          </View>

          <Text style={styles.topPrompt}>
            {t('qr.topPrompt', 'Veb-brauzerdagi QR-kodga kamerani qarating')}
          </Text>
        </View>

        <View style={styles.middleRow}>
          <View style={styles.sideScrim} />

          <Animated.View style={[styles.cutoutBox, { transform: [{ scale: cornerPulse }] }]}>
            <View style={styles.innerGuide} />
            <View style={[styles.corner, styles.cornerTL]} />
            <View style={[styles.corner, styles.cornerTR]} />
            <View style={[styles.corner, styles.cornerBL]} />
            <View style={[styles.corner, styles.cornerBR]} />

            {!scanned && !loading && (
              <Animated.View
                style={[styles.scanBeam, { transform: [{ translateY: scanTranslateY }] }]}
              />
            )}

            {loading && (
              <View style={styles.loadingMask}>
                <ActivityIndicator size="large" color="#10b981" />
                <Text style={styles.loadingLabel}>{t('qr.verifying', 'Tasdiqlanmoqda...')}</Text>
              </View>
            )}
          </Animated.View>

          <View style={styles.sideScrim} />
        </View>

        <View style={[styles.bottomScrim, { paddingBottom: Math.max(insets.bottom, 20) + 16 }]}>
          {cameraError ? (
            <View style={styles.errorBanner}>
              <Feather name="alert-triangle" size={16} color="#fbbf24" />
              <Text style={styles.errorText}>{cameraError}</Text>
            </View>
          ) : null}

          <View style={styles.controlsRow}>
            <TouchableOpacity
              style={[styles.zoomChip, zoom === 0 && styles.zoomChipActive]}
              onPress={() => setZoom(0)}
            >
              <Text style={[styles.zoomText, zoom === 0 && styles.zoomTextActive]}>1x</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.zoomChip, zoom > 0 && styles.zoomChipActive]}
              onPress={() => setZoom((z) => (z > 0 ? 0 : 0.25))}
            >
              <Text style={[styles.zoomText, zoom > 0 && styles.zoomTextActive]}>2x</Text>
            </TouchableOpacity>

            {scanned && !loading && (
              <TouchableOpacity
                style={styles.rescanChip}
                onPress={() => setScanned(false)}
              >
                <Feather name="refresh-cw" size={15} color="#fff" />
                <Text style={styles.rescanText}>{t('qr.rescan', 'Qayta skanerlash')}</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.helperCard}>
            <Feather name="smartphone" size={16} color="#38bdf8" />
            <Text style={styles.helperText}>
              {t('qr.helper', 'ZiyoFlix veb-saytidagi QR-kodni ramka ichiga keltiring — avtomatik tasdiqlanadi')}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const CORNER_COLOR = '#10b981';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  centerContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 },
  floatingBack: {
    position: 'absolute',
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateText: { color: '#e2e8f0', marginTop: 14, fontSize: 15, fontWeight: '500' },
  permIconCircle: {
    width: 82,
    height: 82,
    borderRadius: 41,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  permTitle: { fontSize: 20, fontWeight: '800', marginBottom: 8 },
  permSub: { fontSize: 14, textAlign: 'center', lineHeight: 21, marginBottom: 24 },
  permBtn: { paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14 },
  permBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
  scrimOverlay: { ...StyleSheet.absoluteFill, justifyContent: 'space-between' },
  topScrim: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.62)',
    justifyContent: 'space-between',
    paddingBottom: 22,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  circleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleBtnActive: { backgroundColor: '#facc15', borderColor: '#facc15' },
  titlePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  headerTitle: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  topPrompt: {
    color: '#e2e8f0',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    paddingHorizontal: 24,
  },
  middleRow: { height: SCAN_SIZE, flexDirection: 'row' },
  sideScrim: { flex: 1, backgroundColor: 'rgba(2, 6, 23, 0.62)' },
  cutoutBox: {
    width: SCAN_SIZE,
    height: SCAN_SIZE,
    backgroundColor: 'transparent',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  innerGuide: {
    ...StyleSheet.absoluteFill,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  corner: { position: 'absolute', width: 38, height: 38, borderColor: CORNER_COLOR, borderWidth: 4.5 },
  cornerTL: { top: -1, left: -1, borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 22 },
  cornerTR: { top: -1, right: -1, borderLeftWidth: 0, borderBottomWidth: 0, borderTopRightRadius: 22 },
  cornerBL: { bottom: -1, left: -1, borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 22 },
  cornerBR: { bottom: -1, right: -1, borderLeftWidth: 0, borderTopWidth: 0, borderBottomRightRadius: 22 },
  scanBeam: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#10b981',
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.95,
    shadowRadius: 10,
    elevation: 8,
  },
  loadingMask: {
    ...StyleSheet.absoluteFill,
    borderRadius: 22,
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingLabel: { color: '#ffffff', fontSize: 13, fontWeight: '700', marginTop: 10 },
  bottomScrim: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.62)',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    gap: 14,
  },
  controlsRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  zoomChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  zoomChipActive: { backgroundColor: '#10b981', borderColor: '#10b981' },
  zoomText: { color: '#cbd5e1', fontSize: 13, fontWeight: '700' },
  zoomTextActive: { color: '#ffffff' },
  rescanChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: '#0284c7',
  },
  rescanText: { color: '#ffffff', fontSize: 13, fontWeight: '700' },
  helperCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(15, 23, 42, 0.86)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    width: '100%',
  },
  helperText: { flex: 1, color: '#cbd5e1', fontSize: 12.5, lineHeight: 18 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(245, 158, 11, 0.18)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  errorText: { color: '#fde68a', fontSize: 12.5, fontWeight: '600' },
});
