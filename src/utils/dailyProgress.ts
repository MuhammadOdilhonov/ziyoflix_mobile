import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';

export const DAILY_GOAL_MINUTES = 25;
export const DAILY_GOAL_SECONDS = DAILY_GOAL_MINUTES * 60;
export const DAILY_PROGRESS_EVENT = 'ziyo_daily_progress_updated';

const WATCH_DATE_KEY = 'ziyo_daily_watch_date';
const WATCH_SECONDS_KEY = 'ziyo_daily_watch_seconds';
const ACTIVE_DAYS_KEY = 'ziyo_active_days_history';
const SAVED_PODCASTS_KEY = 'ziyo_local_saved_podcasts';

export interface DailyProgressState {
  dateKey: string;
  watchedSeconds: number;
  watchedMinutes: number;
  goalMinutes: number;
  progressRatio: number; // 0 .. 1
  percent: number; // 0 .. 100
  isGoalMet: boolean;
  activeDays: string[]; // ['YYYY-MM-DD', ...]
}

export interface LevelProgress {
  level: number;
  xpInLevel: number;
  requiredForNext: number;
  percent: number;
  nextLevelRequiredTotal: number;
}

export function getTodayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Level tizimi:
 * 1-daraja uchun 300 XP, keyingi har bir daraja uchun +30% ko'payib boradi:
 * 1 lvl = 300, 2 lvl = 390, 3 lvl = 507, 4 lvl = 659, ...
 */
export function calculateLevelProgress(totalXp: number): LevelProgress {
  const safeXp = Math.max(0, Math.floor(Number(totalXp) || 0));
  let level = 1;
  let remaining = safeXp;
  let requiredForLevel = 300;
  let cumulativeNext = 300;

  while (remaining >= requiredForLevel) {
    remaining -= requiredForLevel;
    level += 1;
    requiredForLevel = Math.round(requiredForLevel * 1.3);
    cumulativeNext += requiredForLevel;
  }

  const percent = requiredForLevel > 0 ? Math.min(100, Math.round((remaining / requiredForLevel) * 100)) : 0;
  return {
    level,
    xpInLevel: remaining,
    requiredForNext: requiredForLevel,
    percent,
    nextLevelRequiredTotal: cumulativeNext,
  };
}

export async function getDailyWatchProgress(): Promise<DailyProgressState> {
  const today = getTodayKey();
  try {
    const [storedDate, storedSecs, rawDays] = await Promise.all([
      AsyncStorage.getItem(WATCH_DATE_KEY),
      AsyncStorage.getItem(WATCH_SECONDS_KEY),
      AsyncStorage.getItem(ACTIVE_DAYS_KEY),
    ]);

    let watchedSeconds = 0;
    if (storedDate === today && storedSecs) {
      watchedSeconds = Math.max(0, parseInt(storedSecs, 10) || 0);
    } else {
      await AsyncStorage.setItem(WATCH_DATE_KEY, today);
      await AsyncStorage.setItem(WATCH_SECONDS_KEY, '0');
    }

    let activeDays: string[] = [];
    if (rawDays) {
      try {
        const parsed = JSON.parse(rawDays);
        if (Array.isArray(parsed)) activeDays = parsed;
      } catch {
        activeDays = [];
      }
    }

    if (!activeDays.includes(today) && watchedSeconds >= 60) {
      activeDays.push(today);
      await AsyncStorage.setItem(ACTIVE_DAYS_KEY, JSON.stringify(activeDays.slice(-90)));
    }

    const watchedMinutes = Math.floor(watchedSeconds / 60);
    const ratio = Math.min(1, watchedSeconds / DAILY_GOAL_SECONDS);
    return {
      dateKey: today,
      watchedSeconds,
      watchedMinutes,
      goalMinutes: DAILY_GOAL_MINUTES,
      progressRatio: ratio,
      percent: Math.round(ratio * 100),
      isGoalMet: watchedSeconds >= DAILY_GOAL_SECONDS,
      activeDays,
    };
  } catch {
    return {
      dateKey: today,
      watchedSeconds: 0,
      watchedMinutes: 0,
      goalMinutes: DAILY_GOAL_MINUTES,
      progressRatio: 0,
      percent: 0,
      isGoalMet: false,
      activeDays: [],
    };
  }
}

export async function recordWatchedSeconds(deltaSeconds: number): Promise<DailyProgressState> {
  const add = Math.max(0, Math.round(deltaSeconds));
  const current = await getDailyWatchProgress();
  if (add === 0) return current;

  const today = getTodayKey();
  const nextSeconds = current.watchedSeconds + add;
  const activeDays = current.activeDays.includes(today)
    ? current.activeDays
    : [...current.activeDays, today].slice(-90);

  await Promise.all([
    AsyncStorage.setItem(WATCH_DATE_KEY, today),
    AsyncStorage.setItem(WATCH_SECONDS_KEY, String(nextSeconds)),
    AsyncStorage.setItem(ACTIVE_DAYS_KEY, JSON.stringify(activeDays)),
  ]);

  const ratio = Math.min(1, nextSeconds / DAILY_GOAL_SECONDS);
  const nextState: DailyProgressState = {
    dateKey: today,
    watchedSeconds: nextSeconds,
    watchedMinutes: Math.floor(nextSeconds / 60),
    goalMinutes: DAILY_GOAL_MINUTES,
    progressRatio: ratio,
    percent: Math.round(ratio * 100),
    isGoalMet: nextSeconds >= DAILY_GOAL_SECONDS,
    activeDays,
  };

  DeviceEventEmitter.emit(DAILY_PROGRESS_EVENT, nextState);
  return nextState;
}

export async function getLocalSavedPodcastSlugs(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(SAVED_PODCASTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function toggleLocalSavedPodcast(slug: string, saved: boolean): Promise<string[]> {
  const current = await getLocalSavedPodcastSlugs();
  const next = saved
    ? Array.from(new Set([...current, slug]))
    : current.filter((s) => s !== slug);
  await AsyncStorage.setItem(SAVED_PODCASTS_KEY, JSON.stringify(next));
  return next;
}
