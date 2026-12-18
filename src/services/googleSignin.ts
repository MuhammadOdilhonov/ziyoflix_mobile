/**
 * Google Sign-In xizmati.
 * Expo Go'da native @react-native-google-signin moduli mavjud bo'lmagani uchun
 * xavfsiz tarzda tekshiriladi va ilova crash bo'lmaydi.
 * Development build / APK / IPA da native Google Sign-In ishlaydi.
 */
import { NativeModules } from 'react-native';
import { GOOGLE_WEB_CLIENT_ID } from '../config';

let configured = false;

function getNativeGoogleSignin(): any | null {
  try {
    if (!NativeModules?.RNGoogleSignin) {
      return null;
    }
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    return require('@react-native-google-signin/google-signin');
  } catch {
    return null;
  }
}

export function configureGoogleSignin(): void {
  if (configured) return;
  const mod = getNativeGoogleSignin();
  if (!mod?.GoogleSignin) return;
  try {
    mod.GoogleSignin.configure({
      webClientId: GOOGLE_WEB_CLIENT_ID,
      offlineAccess: false,
      forceCodeForRefreshToken: false,
    });
    configured = true;
  } catch {
    // Expo Go'da jim o'tkazamiz
  }
}

export interface GoogleSigninResult {
  success: boolean;
  idToken?: string;
  cancelled?: boolean;
  error?: string;
}

export async function signInWithGoogle(): Promise<GoogleSigninResult> {
  const mod = getNativeGoogleSignin();
  if (!mod?.GoogleSignin) {
    return {
      success: false,
      error:
        "Google orqali kirish Expo Go'da cheklangan. Telefon/email yoki QR-kod orqali kiring (yoki development build ishlating).",
    };
  }

  const { GoogleSignin, statusCodes, isErrorWithCode } = mod;

  try {
    configureGoogleSignin();
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const response = await GoogleSignin.signIn();

    if (response.type === 'cancelled') {
      return { success: false, cancelled: true };
    }

    let idToken = response.data?.idToken ?? null;
    if (!idToken) {
      try {
        const tokens = await GoogleSignin.getTokens();
        idToken = tokens?.idToken ?? null;
      } catch {
        // jim o'tkazamiz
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
    if (isErrorWithCode && isErrorWithCode(error)) {
      switch ((error as { code: string }).code) {
        case statusCodes.SIGN_IN_CANCELLED:
          return { success: false, cancelled: true };
        case statusCodes.IN_PROGRESS:
          return { success: false, error: 'Kirish jarayoni allaqachon davom etmoqda' };
        case statusCodes.PLAY_SERVICES_NOT_AVAILABLE:
          return { success: false, error: 'Google Play Services mavjud emas yoki eskirgan' };
        default:
          return { success: false, error: `Google xatosi: ${(error as { code: string }).code}` };
      }
    }
    const message = error instanceof Error ? error.message : 'Google orqali kirishda xatolik';
    return { success: false, error: message };
  }
}

export async function signOutGoogle(): Promise<void> {
  const mod = getNativeGoogleSignin();
  if (!mod?.GoogleSignin) return;
  try {
    configureGoogleSignin();
    await mod.GoogleSignin.signOut();
  } catch {
    // jim o'tkazamiz
  }
}
