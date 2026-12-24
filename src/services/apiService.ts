import axios, {
  type AxiosInstance,
  type AxiosError,
  type InternalAxiosRequestConfig,
  type AxiosRequestConfig,
} from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';
import { BASE_URL, BASE_URL_REELS } from '../config';
import { getCurrentAppLanguage, APP_LANGUAGE_STORAGE_KEY } from '../context/LanguageContext';

export const SESSION_EXPIRED_EVENT = 'ziyo_auth_session_expired';

let authGeneration = 0;
let refreshPromise: Promise<string | null> | null = null;

export function bumpAuthGeneration(): number {
  authGeneration += 1;
  refreshPromise = null;
  return authGeneration;
}

export function getAuthGeneration(): number {
  return authGeneration;
}

function isAuthEndpointUrl(url?: string): boolean {
  const reqUrl = String(url || '');
  return (
    reqUrl.includes('/users/login') ||
    reqUrl.includes('/users/signup') ||
    reqUrl.includes('/users/google') ||
    reqUrl.includes('/token/refresh') ||
    reqUrl.includes('/auth/qr/connect') ||
    reqUrl.includes('/auth/qr/check-status') ||
    reqUrl.includes('/auth/qr/generate') ||
    reqUrl.includes('/auth/qr/validate')
  );
}

async function refreshAccessTokenSingleFlight(requestGen: number): Promise<string | null> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    try {
      const refreshToken = await AsyncStorage.getItem('refresh');
      if (!refreshToken || authGeneration !== requestGen) return null;
      const response = await axios.post(
        `${BaseUrl}/token/refresh/`,
        { refresh: refreshToken },
        { validateStatus: (s) => s < 500 },
      );
      const access = (response.data as { access?: string })?.access;
      if (response.status >= 200 && response.status < 300 && access && authGeneration === requestGen) {
        await AsyncStorage.setItem('access', access);
        return access;
      }
    } catch {
      // Refresh endpoint failed or rejected
    }
    return null;
  })().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}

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
      const reqConfig = config as InternalAxiosRequestConfig & { _authGen?: number };
      reqConfig._authGen = authGeneration;
      config.headers = config.headers ?? {};
      const skipAuth = isAuthEndpointUrl(config.url);
      const [accessToken, deviceId, storedLang] = await Promise.all([
        skipAuth ? Promise.resolve(null) : AsyncStorage.getItem('access'),
        getOrCreateHeaderDeviceId(),
        AsyncStorage.getItem(APP_LANGUAGE_STORAGE_KEY),
      ]);
      const activeLang =
        storedLang === 'uz' || storedLang === 'ru' || storedLang === 'en'
          ? storedLang
          : getCurrentAppLanguage();

      if (accessToken && !skipAuth) {
        config.headers['Authorization'] = `Bearer ${accessToken}`;
      } else if (skipAuth && config.headers['Authorization']) {
        delete config.headers['Authorization'];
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
      | (InternalAxiosRequestConfig & { _retry?: boolean; _authGen?: number })
      | undefined;

    if (error.code === 'ECONNABORTED') {
      error.message = "So'rov vaqti tugadi. Internetni tekshiring.";
      return Promise.reject(error);
    }

    if (error.message === 'Network Error') {
      error.message = "Internet aloqasi yo'q. Internetni tekshiring.";
      return Promise.reject(error);
    }

    const hadAuthHeader = Boolean(originalRequest?.headers?.['Authorization']);
    const isAuthEndpoint = isAuthEndpointUrl(originalRequest?.url);
    const requestAuthGen = originalRequest?._authGen ?? authGeneration;

    const clearSessionIfNeeded = async () => {
      if (requestAuthGen !== authGeneration) {
        // Newer explicit login/signup happened while old request was in flight; never wipe it
        return;
      }
      await AsyncStorage.multiRemove(['access', 'refresh', 'user', 'ziyo_flix_device_db_id']);
      DeviceEventEmitter.emit(SESSION_EXPIRED_EVENT, {
        kicked: true,
        message: 'Ushbu qurilma boshqa qurilma orqali tizimdan chiqarildi.',
      });
    };

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;
      if (hadAuthHeader && !isAuthEndpoint) {
        const refreshedAccess = await refreshAccessTokenSingleFlight(requestAuthGen);
        if (refreshedAccess && requestAuthGen === authGeneration) {
          originalRequest.headers = originalRequest.headers ?? {};
          originalRequest.headers['Authorization'] = `Bearer ${refreshedAccess}`;
          return apiService(originalRequest);
        }
        await clearSessionIfNeeded();
      }
    } else if (error.response?.status === 401 && originalRequest?._retry && hadAuthHeader && !isAuthEndpoint) {
      // Refresh succeeded but retry still returned 401 (e.g., device blocked in backend cache)
      await clearSessionIfNeeded();
    } else if (error.response?.status === 403 && hadAuthHeader && !isAuthEndpoint) {
      const errData = (error.response.data || {}) as { detail?: string; error?: string; code?: string };
      const msg = `${errData.detail || ''} ${errData.error || ''} ${errData.code || ''}`.toLowerCase();
      if (
        msg.includes('qurilma') ||
        msg.includes('chiqaril') ||
        msg.includes('tasdiqlanmagan') ||
        msg.includes('device')
      ) {
        await clearSessionIfNeeded();
      }
    }

    if (error.response && error.response.status >= 500 && !(originalRequest as { _silent5xx?: boolean })?._silent5xx) {
      console.warn('Server Error:', error.response.status, originalRequest?.url);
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
