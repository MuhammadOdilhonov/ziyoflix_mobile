/**
 * Markaziy konfiguratsiya. URL'lar va Google client ID'lar shu yerdan o'qiladi.
 * Expo'siz (bare React Native) — qiymatlar shu faylga statik yoziladi.
 */

// Backend (prod) — apiService shu yerdan foydalanadi
// export const BASE_URL = 'https://ziyo-flix-service.uz/api';
// export const BASE_URL_REELS = 'https://ziyo-flix-service.uz';

// Lokal backend (development) — real API o'rniga ishlatilmoqda
export const BASE_URL = 'http://192.168.100.101:8000/api';
export const BASE_URL_REELS = 'http://192.168.100.101:8000';

// Ilova nomi (ilgari Constants.expoConfig?.name dan olinardi)
export const APP_NAME = 'Ziyo Flix';

/**
 * Google Sign-In uchun WEB client ID.
 * MUHIM: native @react-native-google-signin da `webClientId` Web turidagi
 * OAuth client ID bo'lishi shart (Android client ID emas). Backend ham shu
 * id_token'ning audience'iga mos kelishi kerak.
 */
export const GOOGLE_WEB_CLIENT_ID =
  '668847332722-1n8eb8tegp5r5ntdh1v368alb4kkkjmo.apps.googleusercontent.com';

export const GOOGLE_ANDROID_CLIENT_ID =
  '668847332722-jmm2u57cf5kajetvgenaf0rm15g6lid0.apps.googleusercontent.com';
