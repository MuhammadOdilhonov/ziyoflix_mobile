import AsyncStorage from '@react-native-async-storage/async-storage';
import { AxiosError } from 'axios';
import apiService from './apiService';
import type { AuthResult, LoginCredentials, User } from '../types';

interface LoginApiData {
  access?: string;
  refresh?: string;
  user?: User;
  message?: string;
  created?: boolean;
}

/** Email yoki telefon + parol bilan kirish. */
export const login = async (credentials: LoginCredentials): Promise<AuthResult> => {
  try {
    const response = await apiService.post<LoginApiData>(`/users/login/`, credentials);
    const data = response?.data ?? {};

    if (data.access) await AsyncStorage.setItem('access', data.access);
    if (data.refresh) await AsyncStorage.setItem('refresh', data.refresh);
    if (data.user) await AsyncStorage.setItem('user', JSON.stringify(data.user));

    return {
      success: true,
      data,
      user: data.user,
      tokens: { access: data.access ?? null, refresh: data.refresh ?? null },
      message: 'Qaytganingizdan hursandmiz!',
    };
  } catch (error) {
    return { success: false, error: resolveLoginError(error), message: resolveLoginError(error) };
  }
};

/**
 * Native Google Sign-In dan olingan idToken'ni backend'ga yuboradi.
 * Backend `/users/google-auth/` { token, role } qabul qiladi.
 */
export const googleAuth = async (token: string): Promise<AuthResult> => {
  try {
    // Qurilma ma'lumotlarini ham yuboramiz — backend ro'yxatdan o'tishda qurilmani qayd qiladi.
    let deviceInfo: Record<string, unknown> = {};
    try {
      const { devicesAPI } = await import('./apiDevices');
      deviceInfo = await devicesAPI.getDeviceInfo();
    } catch (e) {
      // qurilma ma'lumotisiz ham davom etamiz
    }

    const response = await apiService.post<LoginApiData>(`/users/google-auth/`, {
      token,
      role: 'user',
      ...deviceInfo,
    });
    const data = response?.data ?? {};

    if (data.access) await AsyncStorage.setItem('access', data.access);
    if (data.refresh) await AsyncStorage.setItem('refresh', data.refresh);
    if (data.user) await AsyncStorage.setItem('user', JSON.stringify(data.user));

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
      const msg = (error.response?.data as { message?: string } | undefined)?.message;
      if (msg) errorMessage = msg;
    }
    return { success: false, error: errorMessage, message: errorMessage };
  }
};

function resolveLoginError(error: unknown): string {
  if (error instanceof AxiosError) {
    if (error.response) {
      const status = error.response.status;
      const errorData = error.response.data as { message?: string } | undefined;
      if (status === 401) return "Email yoki parol noto'g'ri";
      if (status === 400) return errorData?.message || "Ma'lumotlar noto'g'ri";
      if (status >= 500) return "Server xatoligi. Keyinroq urinib ko'ring";
    } else if (error.code === 'ECONNABORTED') {
      return "So'rov vaqti tugadi. Qaytadan urinib ko'ring";
    } else if (error.request) {
      return "Internet aloqasi yo'q. Wi-Fi yoki mobil internetni tekshiring";
    }
  }
  return 'Login xatolik yuz berdi';
}

export default { login, googleAuth };
