import axios, {
  type AxiosInstance,
  type AxiosError,
  type InternalAxiosRequestConfig,
  type AxiosRequestConfig,
} from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL, BASE_URL_REELS } from '../config';
import { getCurrentAppLanguage, APP_LANGUAGE_STORAGE_KEY } from '../context/LanguageContext';

// Mavjud servis fayllari shu nomlarni import qiladi — moslik uchun saqlaymiz.
export const BaseUrl = BASE_URL;
export const BaseUrlReels = BASE_URL_REELS;

const apiService: AxiosInstance = axios.create({
  baseURL: BaseUrl,
  timeout: 30000, // 30 sekund
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

const DEVICE_ID_KEY = 'ziyo_flix_device_id';

async function getOrCreateHeaderDeviceId(): Promise<string> {
  let deviceId = await AsyncStorage.getItem(DEVICE_ID_KEY);
  if (!deviceId) {
    deviceId = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
    await AsyncStorage.setItem(DEVICE_ID_KEY, deviceId);
  }
  return deviceId;
}

// Request interceptor: token va X-Device-Id headerlarini qo'shamiz
apiService.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    try {
      config.headers = config.headers ?? {};
      const [accessToken, deviceId, storedLang] = await Promise.all([
        AsyncStorage.getItem('access'),
        getOrCreateHeaderDeviceId(),
        AsyncStorage.getItem(APP_LANGUAGE_STORAGE_KEY),
      ]);
      const activeLang =
        storedLang === 'uz' || storedLang === 'ru' || storedLang === 'en'
          ? storedLang
          : getCurrentAppLanguage();

      if (accessToken) {
        config.headers['Authorization'] = `Bearer ${accessToken}`;
      }
      if (deviceId) {
        config.headers['X-Device-Id'] = deviceId;
      }
      if (activeLang) {
        config.headers['Accept-Language'] = activeLang;
        const method = (config.method || 'get').toLowerCase();
        if (method === 'get') {
          config.params = { lang: activeLang, ...(config.params || {}) };
        }
      }
    } catch (error) {
      console.warn('Error setting request headers:', error);
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor: token refresh va tarmoq xatolari
apiService.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;

    if (error.code === 'ECONNABORTED') {
      error.message = "So'rov vaqti tugadi. Internetni tekshiring.";
      return Promise.reject(error);
    }

    if (error.message === 'Network Error') {
      error.message = "Internet aloqasi yo'q. Internetni tekshiring.";
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const refreshToken = await AsyncStorage.getItem('refresh');
        if (refreshToken) {
          const response = await axios.post(`${BaseUrl}/token/refresh/`, {
            refresh: refreshToken,
          });
          const { access } = response.data as { access: string };
          await AsyncStorage.setItem('access', access);
          originalRequest.headers = originalRequest.headers ?? {};
          originalRequest.headers['Authorization'] = `Bearer ${access}`;
          return apiService(originalRequest);
        }
      } catch (refreshError) {
        await AsyncStorage.multiRemove(['access', 'refresh', 'user']);
        console.warn('Token refresh failed:', refreshError);
      }
    }

    if (error.response && error.response.status >= 500) {
      console.warn('Server Error:', error.response.status);
    }

    return Promise.reject(error);
  },
);

export interface ConnectionResult {
  success: boolean;
  status?: number;
  error?: string;
}

export const testConnection = async (): Promise<ConnectionResult> => {
  try {
    const response = await axios.get(`${BaseUrl}/`, { timeout: 10000 });
    return { success: true, status: response.status };
  } catch (error) {
    const err = error as AxiosError;
    if (err.code === 'ECONNABORTED') {
      return { success: false, error: 'Timeout - Server javob bermadi' };
    }
    if (err.message === 'Network Error') {
      return { success: false, error: 'Network Error - Server topilmadi' };
    }
    return { success: false, error: err.message };
  }
};

// Qisqartma metodlar
export const GET = <T = unknown>(url: string, config?: AxiosRequestConfig) =>
  apiService.get<T>(url, config).then((res) => res.data);
export const POST = <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
  apiService.post<T>(url, data, config).then((res) => res.data);
export const PUT = <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
  apiService.put<T>(url, data, config).then((res) => res.data);
export const PATCH = <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
  apiService.patch<T>(url, data, config).then((res) => res.data);
export const DELETE = <T = unknown>(url: string, config?: AxiosRequestConfig) =>
  apiService.delete<T>(url, config).then((res) => res.data);

export default apiService;
