import AsyncStorage from '@react-native-async-storage/async-storage';
import { AxiosError } from 'axios';
import apiService from './apiService';
import type { AuthResult, RegisterPayload, User } from '../types';

interface RegisterApiData {
  message?: string;
  access?: string;
  refresh?: string;
  user?: User;
}

/** Yangi foydalanuvchini ro'yxatdan o'tkazadi va token'larni saqlaydi. */
export const register = async (payload: RegisterPayload): Promise<AuthResult> => {
  try {
    const response = await apiService.post<RegisterApiData>(`/users/signup/`, payload);
    const data = response?.data ?? {};

    if (data.access) await AsyncStorage.setItem('access', data.access);
    if (data.refresh) await AsyncStorage.setItem('refresh', data.refresh);
    if (data.user) await AsyncStorage.setItem('user', JSON.stringify(data.user));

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
        | { username?: string; email?: string; password?: string; message?: string }
        | undefined;
      if (status === 400) {
        if (errorData?.username) return 'Bu username allaqachon mavjud';
        if (errorData?.email) return "Bu email allaqachon ro'yxatdan o'tgan";
        if (errorData?.password) return 'Parol juda oddiy yoki qisqa';
        return errorData?.message || "Ma'lumotlar noto'g'ri";
      }
      if (status >= 500) return "Server xatoligi. Keyinroq urinib ko'ring";
    } else if (error.code === 'ECONNABORTED') {
      return "So'rov vaqti tugadi. Qaytadan urinib ko'ring";
    } else if (error.request) {
      return "Internet aloqasi yo'q. Wi-Fi yoki mobil internetni tekshiring";
    }
  }
  return "Ro'yxatdan o'tishda xatolik yuz berdi";
}

export default { register };
