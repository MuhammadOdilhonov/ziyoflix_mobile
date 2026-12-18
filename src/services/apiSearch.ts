import AsyncStorage from '@react-native-async-storage/async-storage';
import apiService from './apiService';

export type SearchTab = 'all' | 'podcasts' | 'courses' | 'course_videos' | 'channels' | 'reels';

export interface SearchAllResults {
  podcasts?: any[];
  courses: any[];
  course_videos: any[];
  channels: any[];
  reels: any[];
}

interface SearchOptions {
  query: string;
  type?: SearchTab;
  page?: number;
  page_size?: number;
}

const RECENT_KEY = 'recent_searches';

/** Barcha kontent turlari bo'yicha qidiruv. ziyoflix_next bilan bir xil endpoint. */
export const searchContent = async (options: SearchOptions | string): Promise<any> => {
  let q = '';
  let type: SearchTab = 'all';
  let page: number | undefined;
  let pageSize: number | undefined;

  if (typeof options === 'string') {
    q = options;
  } else {
    q = options.query || '';
    type = options.type || 'all';
    page = options.page;
    pageSize = options.page_size;
  }

  const parts = [`q=${encodeURIComponent(q)}`];
  if (type && type !== 'all') parts.push(`type=${encodeURIComponent(type)}`);
  if (typeof page === 'number') parts.push(`page=${page}`);
  if (typeof pageSize === 'number') parts.push(`page_size=${pageSize}`);

  const response = await apiService.get(`/search/?${parts.join('&')}`);
  return response.data;
};

/** Qidiruv tavsiyalari (ixtiyoriy). */
export const getSearchSuggestions = async (query: string): Promise<string[]> => {
  try {
    const response = await apiService.get(`/search/suggestions/?q=${encodeURIComponent(query)}`);
    return response.data;
  } catch {
    return [];
  }
};

/** Oxirgi qidiruvlarni saqlash (AsyncStorage — web'dagi localStorage o'rniga). */
export const saveRecentSearch = async (query: string): Promise<string[]> => {
  try {
    const raw = await AsyncStorage.getItem(RECENT_KEY);
    const list: string[] = raw ? JSON.parse(raw) : [];
    const filtered = list.filter((s) => s !== query);
    const updated = [query, ...filtered].slice(0, 10);
    await AsyncStorage.setItem(RECENT_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
};

export const getRecentSearches = async (): Promise<string[]> => {
  try {
    const raw = await AsyncStorage.getItem(RECENT_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const clearRecentSearches = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(RECENT_KEY);
  } catch {
    // ignore
  }
};
