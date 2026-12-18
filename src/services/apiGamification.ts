import apiService from './apiService';

export interface GameProfile {
  xp: number;
  level: number;
  ziyo_coin_balance: number;
  streak_days: number;
  xp_to_next_level?: number;
}

export interface DailyTask {
  id: string;
  title: string;
  completed: boolean;
  href?: string;
}

export interface DailyPlan {
  active_minutes: number;
  target_minutes: number;
  completed: boolean;
  reward_xp?: number;
  reward_ziyo_coin?: number;
  tasks: DailyTask[];
}

export interface SkillProgress {
  id: number;
  name: string;
  percent: number;
  recommended_lessons?: { title: string; url: string }[];
}

export interface LeaderboardEntry {
  user_id: number;
  name: string;
  xp: number;
  rank: number;
  is_me?: boolean;
}

export interface LeaderboardResponse {
  results: LeaderboardEntry[];
  my_rank?: number;
  referral_code?: string;
  referral_url?: string;
  friends?: { id: number; name: string }[];
}

export interface Collectible {
  id: number;
  name: string;
  image?: string;
  unlocked: boolean;
  unlock_condition?: string;
  rarity?: string;
}

export interface MarketCategory {
  id: number;
  name: string;
  slug: string;
}

export interface MarketProduct {
  id: number;
  name: string;
  description?: string;
  image?: string;
  category?: MarketCategory;
  type: string;
  price_ziyo_coin: number;
  stock?: number | null;
  locked?: boolean;
  unlock_reason?: string;
}

export interface MarketOrder {
  id: number;
  product_name: string;
  status: string;
  coupon_code?: string;
  created_at: string;
}

export interface UserOverviewResponse {
  is_student: boolean;
  stats: {
    videos_watched: number;
    seconds_watched: number;
    tests_attempts: number;
    avg_test_score: number | null;
    assignments_submitted: number;
    liked_reels: number;
    comments_count: number;
    playlists_count: number;
    wallet_balance: number | string;
    certificates_count: number;
  };
  certificates: unknown[];
}

export interface PlatformNewsItem {
  id: number;
  title: string;
  short_description?: string;
  content?: string;
  status?: string;
  created_at?: string;
}

const list = <T>(data: T[] | { results?: T[] } | null | undefined): T[] => {
  if (!data) return [];
  return Array.isArray(data) ? data : data.results || [];
};

const silentConfig = { validateStatus: (status: number) => status < 500 };

const safeGet = async <T>(url: string, params?: Record<string, unknown>): Promise<T | null> => {
  try {
    const res = await apiService.get<T>(url, { params, ...silentConfig });
    if (res.status >= 400 || typeof res.data === 'string') return null;
    return res.data;
  } catch {
    return null;
  }
};

export const getUserOverview = async (): Promise<UserOverviewResponse | null> =>
  safeGet<UserOverviewResponse>('/user/overview/');

export const getPlatformNews = async (): Promise<PlatformNewsItem[]> =>
  list(await safeGet('/user/platform-news/'));

export const getGameProfile = async (): Promise<GameProfile | null> =>
  safeGet<GameProfile>('/gamification/me/');

export const getDailyPlan = async (): Promise<DailyPlan | null> =>
  safeGet<DailyPlan>('/gamification/daily-plan/');

export const getSkills = async (): Promise<SkillProgress[]> =>
  list(await safeGet('/skills/me/'));

export const getLeaderboard = async (
  scope: 'overall' | 'friends' | 'skill',
  period: 'week' | 'month' | 'all',
  skillId?: number,
): Promise<LeaderboardResponse | null> =>
  safeGet<LeaderboardResponse>('/leaderboard/', {
    scope,
    period,
    ...(skillId ? { skill_id: skillId } : {}),
  });

export const getCollectibles = async (): Promise<{ badges: Collectible[]; cards: Collectible[] } | null> =>
  safeGet('/gamification/collectibles/');

export const getMarketCategories = async (): Promise<MarketCategory[]> =>
  list(await safeGet('/market/categories/'));

export const getMarketProducts = async (category?: string): Promise<MarketProduct[]> =>
  list(await safeGet('/market/products/', category ? { category } : undefined));

export const getMarketOrders = async (): Promise<MarketOrder[]> =>
  list(await safeGet('/market/orders/'));

export const purchaseMarketProduct = async (
  productId: number,
  delivery?: { full_name: string; phone: string; address: string },
): Promise<MarketOrder> => {
  return (await apiService.post<MarketOrder>('/market/orders/', { product_id: productId, ...(delivery || {}) })).data;
};
