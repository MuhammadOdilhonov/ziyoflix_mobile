/**
 * Native Google Sign-In o'rami (@react-native-google-signin).
 *
 * Bu Expo Go'da ISHLAMAYDI — faqat development build yoki APK/AAB da ishlaydi.
 * Sababi: native modul. Shuning uchun `expo prebuild` + `expo run:android`
 * (yoki EAS build) ishlatiladi.
 *
 * Backend `/users/google-auth/` endpoint'iga `idToken` yuboriladi.
 */
import {
  GoogleSignin,
  statusCodes,
  isErrorWithCode,
} from '@react-native-google-signin/google-signin';
import { GOOGLE_WEB_CLIENT_ID } from '../config';

let configured = false;

/** GoogleSignin'ni bir marta sozlash (ilova ishga tushganda chaqiriladi). */
export function configureGoogleSignin(): void {
  if (configured) return;
  GoogleSignin.configure({
    // Backend id_token'ni shu webClientId audience bilan tekshiradi.
    webClientId: GOOGLE_WEB_CLIENT_ID,
    offlineAccess: false,
    forceCodeForRefreshToken: false,
  });
  configured = true;
}

export interface GoogleSigninResult {
  success: boolean;
  idToken?: string;
  cancelled?: boolean;
  error?: string;
}

/**
 * Google oynasini ochib, foydalanuvchini tanlatadi va `idToken` qaytaradi.
 * Bu token AuthContext.googleAuth() ga uzatiladi.
 */
export async function signInWithGoogle(): Promise<GoogleSigninResult> {
  try {
    configureGoogleSignin();
    // Play Services mavjudligini tekshiramiz (Android)
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });

    const response = await GoogleSignin.signIn();

    // v13+ da response { type: 'success' | 'cancelled', data }
    if (response.type === 'cancelled') {
      return { success: false, cancelled: true };
    }

    let idToken = response.data?.idToken ?? null;

    // Ba'zi qurilmalarda signIn() idToken qaytarmaydi — getTokens() bilan qayta olamiz.
    if (!idToken) {
      try {
        const tokens = await GoogleSignin.getTokens();
        idToken = tokens?.idToken ?? null;
      } catch (e) {
        // jim o'tkazamiz — pastdagi xatolik qaytariladi
      }
    }

    if (!idToken) {
      return {
        success: false,
        error:
          "idToken olinmadi. Web Client ID noto'g'ri yoki ilova SHA-1 fingerprint Google Console'ga qo'shilmagan bo'lishi mumkin.",
      };
    }
    return { success: true, idToken };
  } catch (error: unknown) {
    if (isErrorWithCode(error)) {
      switch (error.code) {
        case statusCodes.SIGN_IN_CANCELLED:
          return { success: false, cancelled: true };
        case statusCodes.IN_PROGRESS:
          return { success: false, error: 'Kirish jarayoni allaqachon davom etmoqda' };
        case statusCodes.PLAY_SERVICES_NOT_AVAILABLE:
          return { success: false, error: 'Google Play Services mavjud emas yoki eskirgan' };
        default:
          return { success: false, error: `Google xatosi: ${error.code}` };
      }
    }
    const message = error instanceof Error ? error.message : 'Google orqali kirishda xatolik';
    return { success: false, error: message };
  }
}

/** Tizimdan chiqishda Google sessiyasini ham tozalash. */
export async function signOutGoogle(): Promise<void> {
  try {
    configureGoogleSignin();
    await GoogleSignin.signOut();
  } catch {
    // jim o'tkazamiz — bu kritik emas
  }
}
