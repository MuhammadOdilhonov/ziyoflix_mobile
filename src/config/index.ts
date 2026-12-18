import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Markaziy konfiguratsiya. URL'lar va Google client ID'lar shu yerdan o'qiladi.
 * Expo Go / Development rejimida Metro hostUri orqali lokal kompyuter IP manzilini avtomatik aniqlaydi.
 */
function resolveDevBackendOrigin(): string {
  const envUrl = process.env.EXPO_PUBLIC_BACKEND_URL;
  if (envUrl) return envUrl.replace(/\/+$/, '');

  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as unknown as { manifest2?: { extra?: { expoGo?: { debuggerHost?: string } } } })
      .manifest2?.extra?.expoGo?.debuggerHost;

  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host) {
      return `http://${host}:8001`;
    }
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:8001';
  }
  return 'http://127.0.0.1:8001';
}

const DEV_ORIGIN = resolveDevBackendOrigin();

// Backend (prod) — production uchun pastdagi ikki qatorni yoqing
// export const BASE_URL = 'https://ziyo-flix-service.uz/api';
// export const BASE_URL_REELS = 'https://ziyo-flix-service.uz';

// Lokal backend (development, port 8001)
export const BASE_URL = process.env.EXPO_PUBLIC_API_URL || `${DEV_ORIGIN}/api`;
export const BASE_URL_REELS = DEV_ORIGIN;

export const APP_NAME = Constants.expoConfig?.name || 'Ziyo Flix';

/**
 * Google Sign-In uchun WEB client ID.
 */
export const GOOGLE_WEB_CLIENT_ID =
  '668847332722-1n8eb8tegp5r5ntdh1v368alb4kkkjmo.apps.googleusercontent.com';

export const GOOGLE_ANDROID_CLIENT_ID =
  '668847332722-jmm2u57cf5kajetvgenaf0rm15g6lid0.apps.googleusercontent.com';
