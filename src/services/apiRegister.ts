import AsyncStorage from '@react-native-async-storage/async-storage';
import { AxiosError } from 'axios';
import apiService, { bumpAuthGeneration } from './apiService';
import type { AuthResult, RegisterPayload, User } from '../types';

interface RegisterApiData {
  message?: string;
  error?: string;
  access?: string;
  refresh?: string;
  user?: User;
  device?: { id?: number | string; device_id?: string };
}

/** Yangi foydalanuvchini ro'yxatdan o'tkazadi va token'larni saqlaydi. */
export const register = async (payload: RegisterPayload): Promise<AuthResult> => {
  try {
    bumpAuthGeneration();
    await AsyncStorage.multiRemove(['access', 'refresh', 'user', 'ziyo_flix_device_db_id']).catch(() => {});
    let deviceInfo: Record<string, unknown> = {};
    try {
      const { devicesAPI } = await import('./apiDevices');
      await devicesAPI.rotateDeviceId();
      deviceInfo = await devicesAPI.getDeviceInfo();
    } catch {
      deviceInfo = {
        device_id: `expo-fallback-${Date.now()}`,
        device_name: 'Ziyo Flix Mobile',
        device_type: 'mobile',
      };
    }

    const response = await apiService.post<RegisterApiData>(`/users/signup/`, {
      ...payload,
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
      tokens: { access: data.access ?? null, refresh: data.refresh ?? null },
      message: "Ro'yxatdan o'tganingizdan hursandmiz!",
    };
  } catch (error) {
    const errorMessage = resolveRegisterError(error);
    return { success: false, error: errorMessage, message: errorMessage };
  }
};

function resolveRegisterError(error: unknown): string {
  if (error instanceof AxiosError) {
    if (error.response) {
      const status = error.response.status;
      const errorData = error.response.data as
        | { username?: string; email?: string; password?: string; message?: string; error?: string }
        | undefined;
      if (status === 400) {
        if (errorData?.error) return errorData.error;
        if (errorData?.username) return 'Bu username allaqachon mavjud';
        if (errorData?.email) return "Bu email allaqachon ro'yxatdan o'tgan";
        if (errorData?.password) return 'Parol juda oddiy yoki qisqa';
        return errorData?.message || "Ma'lumotlar noto'g'ri";
      }
      if (status >= 500) return "Server xatoligi. Keyinroq urinib ko'ring";
    } else if (error.code === 'ECONNABORTED') {
      return "So'rov vaqti tugadi. Qaytadan urinib ko'ring";
    } else if (error.request) {
      return "Serverga ulanib bo'lmadi. Wi-Fi va backend (8001-port) ishlayotganini tekshiring.";
    }
  }
  return "Ro'yxatdan o'tishda xatolik yuz berdi";
}

export default { register };
