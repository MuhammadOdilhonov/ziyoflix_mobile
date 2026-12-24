import apiService from './apiService';
import { BASE_URL_REELS } from '../config';

export interface NotificationItem {
  id: number;
  category?: string;
  type?: string;
  title?: string;
  message?: string;
  is_read?: boolean;
  created_at?: string;
  data?: Record<string, unknown> | null;
}

export interface PlatformNewsItem {
  id: number;
  title: string;
  status?: string;
  status_display?: string;
  short_description?: string;
  content?: string;
  created_at?: string;
}

function unwrapList<T>(raw: unknown): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (raw && typeof raw === 'object') {
    const obj = raw as { results?: unknown; notifications?: unknown; data?: unknown };
    if (Array.isArray(obj.results)) return obj.results as T[];
    if (Array.isArray(obj.notifications)) return obj.notifications as T[];
    if (Array.isArray(obj.data)) return obj.data as T[];
  }
  return [];
}

export const getNotifications = async (): Promise<NotificationItem[]> => {
  try {
    const res = await apiService.get('/notifications/', {
      validateStatus: (status) => status < 500,
    });
    if (res.status >= 400) return [];
    return unwrapList<NotificationItem>(res.data);
  } catch (error) {
    console.warn('Error fetching notifications:', error);
    return [];
  }
};

export const markNotificationRead = async (id: number | string): Promise<boolean> => {
  try {
    const res = await apiService.post(`/notifications/${id}/mark-read/`, {}, {
      validateStatus: (status) => status < 500,
    });
    return res.status >= 200 && res.status < 300;
  } catch (error) {
    console.warn('Error marking notification read:', error);
    return false;
  }
};

export const markAllNotificationsRead = async (): Promise<boolean> => {
  try {
    const res = await apiService.post('/notifications/mark-all-read/', {}, {
      validateStatus: (status) => status < 500,
    });
    return res.status >= 200 && res.status < 300;
  } catch (error) {
    console.warn('Error marking all notifications read:', error);
    return false;
  }
};

export const getPlatformNews = async (): Promise<PlatformNewsItem[]> => {
  try {
    const res = await apiService.get('/user/platform-news/', {
      validateStatus: () => true,
      _silent5xx: true,
    } as Record<string, unknown>);
    if (res.status >= 400) return [];
    return unwrapList<PlatformNewsItem>(res.data);
  } catch (error) {
    console.warn('Error fetching platform news:', error);
    return [];
  }
};

export const getNotificationsWsUrl = (token: string, deviceId?: string | null): string => {
  const wsOrigin = BASE_URL_REELS.replace(/^http:\/\//i, 'ws://').replace(/^https:\/\//i, 'wss://');
  const devParam = deviceId ? `&device_id=${encodeURIComponent(deviceId)}` : '';
  return `${wsOrigin}/ws/notifications/?token=${encodeURIComponent(token)}${devParam}`;
};
