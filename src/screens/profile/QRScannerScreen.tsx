// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  PermissionsAndroid,
  Platform,
  StatusBar,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Camera } from 'react-native-camera-kit';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { approveQrLogin, parseQrPayload } from '../../services/apiQr';

export default function QRScannerScreen() {
  const navigation = useNavigation();
  const { theme } = useTheme();
  const { isAuthenticated } = useAuth();

  const [hasPermission, setHasPermission] = useState(null); // null=so'ralmoqda
  const [processing, setProcessing] = useState(false);
  const scannedRef = useRef(false); // bitta QR faqat bir marta ishlansin

  useEffect(() => {
    const requestPermission = async () => {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
          {
            title: 'Kamera ruxsati',
            message: "QR-kodni skaner qilish uchun kamera kerak bo'ladi.",
            buttonPositive: 'Ruxsat berish',
            buttonNegative: 'Bekor qilish',
          },
        );
        setHasPermission(granted === PermissionsAndroid.RESULTS.GRANTED);
      } else {
        setHasPermission(true); // iOS: camera-kit o'zi so'raydi
      }
    };
    requestPermission();
  }, []);

  const handleCodeRead = async (event) => {
    if (scannedRef.current || processing) return;

    const raw = event?.nativeEvent?.codeStringValue;
    if (!raw) return;

    const sessionId = parseQrPayload(raw);
    if (!sessionId) {
      // Boshqa turdagi QR — bir marta ogohlantiramiz, keyin davom etadi
      if (!scannedRef.current) {
        scannedRef.current = true;
        Alert.alert(
          "Noto'g'ri QR-kod",
          'Bu ZiyoFlix kirish QR-kodi emas. Kompyuterda ziyoflix login sahifasidagi QR-kodni skaner qiling.',
          [{ text: 'Qayta urinish', onPress: () => { scannedRef.current = false; } }],
        );
      }
      return;
    }

    scannedRef.current = true;
    setProcessing(true);

    try {
      await approveQrLogin(sessionId);
      Alert.alert(
        'Muvaffaqiyatli!',
        'Kompyuterda tizimga kirildi.',
        [{ text: 'OK', onPress: () => navigation.goBack() }],
      );
    } catch (error) {
      const msg =
        error?.response?.data?.error ||
        error?.message ||
        'Tasdiqlashda xatolik yuz berdi';
      Alert.alert('Xatolik', msg, [
        { text: 'Qayta urinish', onPress: () => { scannedRef.current = false; } },
        { text: 'Yopish', style: 'cancel', onPress: () => navigation.goBack() },
      ]);
    } finally {
      setProcessing(false);
    }
  };

  // Login bo'lmagan foydalanuvchi tasdiqlay olmaydi
  if (!isAuthenticated) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.centerBox}>
          <Ionicons name="lock-closed" size={48} color={theme.secondaryText} />
          <Text style={[styles.infoTitle, { color: theme.text }]}>Avval tizimga kiring</Text>
          <Text style={[styles.infoText, { color: theme.secondaryText }]}>
            QR orqali kompyuterda kirishni tasdiqlash uchun ilovada login qilgan bo'lishingiz kerak.
          </Text>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: theme.primary }]}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.actionBtnText}>Orqaga</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (hasPermission === false) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.centerBox}>
          <Ionicons name="camera-outline" size={48} color={theme.secondaryText} />
          <Text style={[styles.infoTitle, { color: theme.text }]}>Kamera ruxsati berilmadi</Text>
          <Text style={[styles.infoText, { color: theme.secondaryText }]}>
            QR skaner ishlashi uchun sozlamalardan kameraga ruxsat bering.
          </Text>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: theme.primary }]}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.actionBtnText}>Orqaga</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />

      {hasPermission && (
        <Camera
          style={StyleSheet.absoluteFill}
          scanBarcode
          onReadCode={handleCodeRead}
          showFrame={false}
        />
      )}

      {/* Overlay */}
      <SafeAreaView style={styles.overlay} pointerEvents="box-none">
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.topTitle}>QR-kod skaneri</Text>
          <View style={styles.backBtn} />
        </View>

        <View style={styles.frameArea} pointerEvents="none">
          <View style={styles.frame}>
            <View style={[styles.corner, styles.cornerTL]} />
            <View style={[styles.corner, styles.cornerTR]} />
            <View style={[styles.corner, styles.cornerBL]} />
            <View style={[styles.corner, styles.cornerBR]} />
          </View>
          <Text style={styles.hint}>
            Kompyuterdagi ZiyoFlix login sahifasidagi{'\n'}QR-kodni ramka ichiga joylang
          </Text>
        </View>

        {processing && (
          <View style={styles.processingBox}>
            <ActivityIndicator size="large" color="#fff" />
            <Text style={styles.processingText}>Tasdiqlanmoqda...</Text>
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}

const FRAME_SIZE = 250;
const CORNER = {
  position: 'absolute',
  width: 34,
  height: 34,
  borderColor: '#2f80ff',
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  overlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'space-between' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: { color: '#fff', fontSize: 17, fontWeight: '700' },
  frameArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  frame: { width: FRAME_SIZE, height: FRAME_SIZE },
  corner: CORNER,
  cornerTL: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 12 },
  cornerTR: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 12 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 12 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 12 },
  hint: {
    color: '#fff',
    textAlign: 'center',
    marginTop: 24,
    fontSize: 14,
    lineHeight: 21,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 6,
  },
  processingBox: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  processingText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 12,
  },
  infoTitle: { fontSize: 18, fontWeight: '700', textAlign: 'center' },
  infoText: { fontSize: 14, textAlign: 'center', lineHeight: 21 },
  actionBtn: {
    marginTop: 12,
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 12,
  },
  actionBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
