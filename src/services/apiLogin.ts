import AsyncStorage from '@react-native-async-storage/async-storage';
import { AxiosError } from 'axios';
import apiService, { bumpAuthGeneration } from './apiService';
import type { AuthResult, LoginCredentials, User } from '../types';

interface LoginApiData {
  access?: string;
  refresh?: string;
  user?: User;
  device?: { id?: number | string; device_id?: string; device_name?: string };
  message?: string;
  error?: string;
  created?: boolean;
}

async function prepareFreshLoginDevice(): Promise<Record<string, unknown>> {
  bumpAuthGeneration();
  await AsyncStorage.multiRemove(['access', 'refresh', 'user', 'ziyo_flix_device_db_id']).catch(() => {});
  try {
    const { devicesAPI } = await import('./apiDevices');
    await devicesAPI.rotateDeviceId();
    return await devicesAPI.getDeviceInfo();
  } catch {
    return {
      device_id: `expo-fallback-${Date.now()}`,
      device_name: 'Ziyo Flix Mobile',
      device_type: 'mobile',
    };
  }
}

/** Email, username yoki telefon + parol bilan kirish. */
export const login = async (credentials: LoginCredentials): Promise<AuthResult> => {
  try {
    const deviceInfo = await prepareFreshLoginDevice();
    const payload = {
      ...credentials,
      ...deviceInfo,
    };

    const response = await apiService.post<LoginApiData>(`/users/login/`, payload);
    const data = response?.data ?? {};

    bumpAuthGeneration();
    if (data.access) await AsyncStorage.setItem('access', data.access);
    if (data.refresh) await AsyncStorage.setItem('refresh', data.refresh);
    if (data.user) await AsyncStorage.setItem('user', JSON.stringify(data.user));
    if (data.device?.device_id) {
      await AsyncStorage.setItem('ziyo_flix_device_id', String(data.device.device_id));
    }
    if (data.device?.id) {
      await AsyncStorage.setItem('ziyo_flix_device_db_id', String(data.device.id));
    }

    return {
      success: true,
      data,
      user: data.user,
      tokens: { access: data.access ?? null, refresh: data.refresh ?? null },
      message: 'Qaytganingizdan hursandmiz!',
    };
  } catch (error) {
    const msg = resolveLoginError(error);
    return { success: false, error: msg, message: msg };
  }
};

/**
 * Native Google Sign-In dan olingan idToken'ni backend'ga yuboradi.
 */
export const googleAuth = async (token: string): Promise<AuthResult> => {
  try {
    const deviceInfo = await prepareFreshLoginDevice();

    const response = await apiService.post<LoginApiData>(`/users/google-auth/`, {
      token,
      role: 'user',
      ...deviceInfo,
    });
    const data = response?.data ?? {};

    bumpAuthGeneration();
    if (data.access) await AsyncStorage.setItem('access', data.access);
    if (data.refresh) await AsyncStorage.setItem('refresh', data.refresh);
    if (data.user) await AsyncStorage.setItem('user', JSON.stringify(data.user));
    if (data.device?.device_id) {
      await AsyncStorage.setItem('ziyo_flix_device_id', String(data.device.device_id));
    }
    if (data.device?.id) {
      await AsyncStorage.setItem('ziyo_flix_device_db_id', String(data.device.id));
    }

    return {
      success: true,
      data,
      user: data.user,
      created: data.created,
      tokens: { access: data.access ?? null, refresh: data.refresh ?? null },
      message: data.message || 'Muvaffaqiyatli!',
    };
  } catch (error) {
    let errorMessage = 'Google orqali kirishda xatolik yuz berdi';
    if (error instanceof AxiosError) {
      const errObj = error.response?.data as { error?: string; message?: string } | undefined;
      if (errObj?.error || errObj?.message) {
        errorMessage = errObj.error || errObj.message || errorMessage;
      }
    }
    return { success: false, error: errorMessage, message: errorMessage };
  }
};

function resolveLoginError(error: unknown): string {
  if (error instanceof AxiosError) {
    if (error.response) {
      const status = error.response.status;
      const errorData = error.response.data as { error?: string; message?: string; detail?: string } | undefined;
      const serverMsg = errorData?.error || errorData?.message || errorData?.detail;
      if (status === 401) return serverMsg || "Email/login yoki parol noto'g'ri";
      if (status === 400) return serverMsg || "Ma'lumotlar noto'g'ri";
      if (status >= 500) return "Server xatoligi. Keyinroq urinib ko'ring";
    } else if (error.code === 'ECONNABORTED') {
      return "So'rov vaqti tugadi. Qaytadan urinib ko'ring";
    } else if (error.request) {
      return "Serverga ulanib bo'lmadi. Wi-Fi va backend (8001-port) ishlayotganini tekshiring.";
    }
  }
  return 'Login xatolik yuz berdi';
}

export default { login, googleAuth };
