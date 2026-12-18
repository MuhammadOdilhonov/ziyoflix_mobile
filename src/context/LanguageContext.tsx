import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';

export type AppLanguage = 'uz' | 'ru' | 'en';

export const APP_LANGUAGE_STORAGE_KEY = 'ziyo_app_lang';
export const APP_LANGUAGE_EVENT = 'ziyo_app_language_changed';

let memoryLanguage: AppLanguage = 'uz';

export function getCurrentAppLanguage(): AppLanguage {
  return memoryLanguage;
}

export async function loadStoredAppLanguage(): Promise<AppLanguage> {
  try {
    const raw = await AsyncStorage.getItem(APP_LANGUAGE_STORAGE_KEY);
    if (raw === 'uz' || raw === 'ru' || raw === 'en') {
      memoryLanguage = raw;
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return memoryLanguage;
}

export const LANGUAGE_OPTIONS: { code: AppLanguage; label: string; nativeLabel: string; short: string }[] = [
  { code: 'uz', label: "O'zbekcha", nativeLabel: "O'zbekcha", short: 'UZ' },
  { code: 'ru', label: 'Ruscha', nativeLabel: 'Русский', short: 'RU' },
  { code: 'en', label: 'Inglizcha', nativeLabel: 'English', short: 'EN' },
];

type TranslationDict = Record<string, string>;

const translations: Record<AppLanguage, TranslationDict> = {
  uz: {
    'tabs.home': 'Asosiy',
    'tabs.reels': 'Reels',
    'tabs.podcasts': 'Podkast',
    'tabs.courses': 'Kurslar',
    'tabs.classroom': 'Sinflar',
    'tabs.channels': 'Kanallar',

    'profile.title': 'Profil',
    'profile.studentPanel': "O'quvchi paneli",
    'profile.eduAndResults': "Ta'lim va natijalar",
    'profile.teacherPanel': "O'qituvchi paneli",
    'profile.activity': 'Faollik',
    'profile.activitySub': "O'sish daraxti & kunlik reja",
    'profile.overview': 'Umumiy analiz',
    'profile.overviewSub': 'Kunlik maqsad & XP',
    'profile.skills': "Ko'nikmalar",
    'profile.skillsSub': "O'zlashtirish darajasi",
    'profile.leaderboard': "Reyting & Do'stlar",
    'profile.leaderboardSub': 'Haftalik yetakchilar',
    'profile.achievements': 'Nishonlar',
    'profile.achievementsSub': 'Yutuq va mukofotlar',
    'profile.market': 'ZiyoFlix Market',
    'profile.marketSub': "XP ga sovg'alar",
    'profile.dailyLabel': 'kun',
    'profile.levelLabel': 'lvl',
    'profile.rank': 'Reyting',
    'profile.rankSuffix': "o'rin",
    'profile.wallet': 'Hamyon (FixCoin)',
    'profile.qrLogin': 'QR Kod Skanerlash',
    'profile.settings': 'Sozlamalar',
    'profile.platformNews': 'Platforma yangiliklari',
    'profile.subscriptions': 'Mening obunalarim',
    'profile.myCourses': 'Video darsliklarim',
    'profile.saved': 'Saqlanganlar',
    'profile.assignments': 'Yuborilgan vazifalar',
    'profile.tests': 'Test natijalari',
    'profile.certificates': 'Sertifikatlarim',
    'profile.logout': 'Hisobdan chiqish',
    'profile.loginBtn': 'Tizimga kirish',

    'settings.title': 'Sozlamalar',
    'settings.profileInfo': "Shaxsiy ma'lumotlar",
    'settings.languageRegion': 'Til va mintaqa',
    'settings.appLanguage': 'Ilova tili',
    'settings.languageSaved': 'Til muvaffaqiyatli almashtirildi',
    'settings.account': 'Hisob va parol',
    'settings.devices': 'Qurilmalar',
    'settings.notifications': 'Bildirishnomalar',
    'settings.privacy': 'Maxfiylik',
    'settings.theme': "Ko'rinish (Tema)",
    'settings.dark': "Qorong'i",
    'settings.light': "Yorug'",
    'settings.save': 'Saqlash',
    'settings.edit': 'Tahrirlash',
    'settings.cancel': 'Bekor qilish',
    'settings.firstName': 'Ism',
    'settings.lastName': 'Familiya',
    'settings.username': 'Slug (username)',
    'settings.email': 'Email',
    'settings.phone': 'Telefon',
    'settings.birthDate': "Tug'ilgan sana",
    'settings.location': 'Joylashuv',
    'settings.role': 'Rol',

    'activity.title': 'Faollik',
    'activity.goalDone': 'Bugungi reja bajarildi',
    'activity.goalLeft': 'Kunlik maqsad: 25 daqiqa',
    'activity.statsTitle': 'Faolligingiz',
    'activity.currentStreak': "Joriy ko'rsatkich",
    'activity.nextMilestone': 'Keyingi marra',
    'activity.started': 'Boshlangan',
    'activity.totalXp': "Yig'ilgan ballar",
    'activity.growthMilestones': "O'sish marralari",
    'activity.monthlyMilestones': 'Oylik marralar',
    'activity.reserves': 'Zaxiralar',
    'activity.freezeSub': "Kunlik reja bajarilmay qolganda o'sish daraxti saqlanadi",
    'activity.buyFreeze': 'Sotib olish',

    'tasks.submittedTitle': 'Yuborilgan vazifalar',
    'tasks.testsTitle': 'Test natijalari',
    'tasks.all': 'Barchasi',
    'tasks.videoCourse': 'Video darslik',
    'tasks.classroom': 'Sinfxona',
  },
  ru: {
    'tabs.home': 'Главная',
    'tabs.reels': 'Reels',
    'tabs.podcasts': 'Подкасты',
    'tabs.courses': 'Курсы',
    'tabs.classroom': 'Классы',
    'tabs.channels': 'Каналы',

    'profile.title': 'Профиль',
    'profile.studentPanel': 'Панель ученика',
    'profile.eduAndResults': 'Обучение и результаты',
    'profile.teacherPanel': 'Панель преподавателя',
    'profile.activity': 'Активность',
    'profile.activitySub': 'Дерево роста и план дня',
    'profile.overview': 'Общий анализ',
    'profile.overviewSub': 'Цель дня и XP',
    'profile.skills': 'Навыки',
    'profile.skillsSub': 'Уровень освоения',
    'profile.leaderboard': 'Рейтинг и друзья',
    'profile.leaderboardSub': 'Лидеры недели',
    'profile.achievements': 'Значки',
    'profile.achievementsSub': 'Награды и достижения',
    'profile.market': 'ZiyoFlix Маркет',
    'profile.marketSub': 'Подарки за XP',
    'profile.dailyLabel': 'дн',
    'profile.levelLabel': 'ур',
    'profile.rank': 'Рейтинг',
    'profile.rankSuffix': 'место',
    'profile.wallet': 'Кошелёк (FixCoin)',
    'profile.qrLogin': 'Сканировать QR-код',
    'profile.settings': 'Настройки',
    'profile.platformNews': 'Новости платформы',
    'profile.subscriptions': 'Мои подписки',
    'profile.myCourses': 'Мои видеокурсы',
    'profile.saved': 'Сохранённое',
    'profile.assignments': 'Отправленные задания',
    'profile.tests': 'Результаты тестов',
    'profile.certificates': 'Мои сертификаты',
    'profile.logout': 'Выйти из аккаунта',
    'profile.loginBtn': 'Войти',

    'settings.title': 'Настройки',
    'settings.profileInfo': 'Личные данные',
    'settings.languageRegion': 'Язык и регион',
    'settings.appLanguage': 'Язык приложения',
    'settings.languageSaved': 'Язык успешно изменён',
    'settings.account': 'Аккаунт и пароль',
    'settings.devices': 'Устройства',
    'settings.notifications': 'Уведомления',
    'settings.privacy': 'Конфиденциальность',
    'settings.theme': 'Оформление (Тема)',
    'settings.dark': 'Тёмная',
    'settings.light': 'Светлая',
    'settings.save': 'Сохранить',
    'settings.edit': 'Изменить',
    'settings.cancel': 'Отмена',
    'settings.firstName': 'Имя',
    'settings.lastName': 'Фамилия',
    'settings.username': 'Slug (username)',
    'settings.email': 'Email',
    'settings.phone': 'Телефон',
    'settings.birthDate': 'Дата рождения',
    'settings.location': 'Город / адрес',
    'settings.role': 'Роль',

    'activity.title': 'Активность',
    'activity.goalDone': 'План на сегодня выполнен',
    'activity.goalLeft': 'Цель дня: 25 минут',
    'activity.statsTitle': 'Ваша активность',
    'activity.currentStreak': 'Текущая серия',
    'activity.nextMilestone': 'Следующая цель',
    'activity.started': 'Начато',
    'activity.totalXp': 'Набрано баллов',
    'activity.growthMilestones': 'Этапы роста',
    'activity.monthlyMilestones': 'Месячные цели',
    'activity.reserves': 'Запасы заморозки',
    'activity.freezeSub': 'Сохраняет дерево роста при пропуске дня',
    'activity.buyFreeze': 'Купить',

    'tasks.submittedTitle': 'Отправленные задания',
    'tasks.testsTitle': 'Результаты тестов',
    'tasks.all': 'Все',
    'tasks.videoCourse': 'Видеокурс',
    'tasks.classroom': 'Классная комната',
  },
  en: {
    'tabs.home': 'Home',
    'tabs.reels': 'Reels',
    'tabs.podcasts': 'Podcasts',
    'tabs.courses': 'Courses',
    'tabs.classroom': 'Classes',
    'tabs.channels': 'Channels',

    'profile.title': 'Profile',
    'profile.studentPanel': 'Student Dashboard',
    'profile.eduAndResults': 'Learning & Results',
    'profile.teacherPanel': 'Teacher Panel',
    'profile.activity': 'Activity',
    'profile.activitySub': 'Growth tree & daily goal',
    'profile.overview': 'Overview',
    'profile.overviewSub': 'Daily goal & XP',
    'profile.skills': 'Skills',
    'profile.skillsSub': 'Mastery progress',
    'profile.leaderboard': 'Leaderboard & Friends',
    'profile.leaderboardSub': 'Weekly leaders',
    'profile.achievements': 'Badges',
    'profile.achievementsSub': 'Awards & milestones',
    'profile.market': 'ZiyoFlix Market',
    'profile.marketSub': 'Rewards for XP',
    'profile.dailyLabel': 'days',
    'profile.levelLabel': 'lvl',
    'profile.rank': 'Rank',
    'profile.rankSuffix': 'place',
    'profile.wallet': 'Wallet (FixCoin)',
    'profile.qrLogin': 'Scan QR Code',
    'profile.settings': 'Settings',
    'profile.platformNews': 'Platform News',
    'profile.subscriptions': 'My Subscriptions',
    'profile.myCourses': 'My Video Courses',
    'profile.saved': 'Saved Items',
    'profile.assignments': 'Submitted Tasks',
    'profile.tests': 'Test Results',
    'profile.certificates': 'My Certificates',
    'profile.logout': 'Log out',
    'profile.loginBtn': 'Sign in',

    'settings.title': 'Settings',
    'settings.profileInfo': 'Personal Info',
    'settings.languageRegion': 'Language & Region',
    'settings.appLanguage': 'App Language',
    'settings.languageSaved': 'Language updated successfully',
    'settings.account': 'Account & Security',
    'settings.devices': 'Devices',
    'settings.notifications': 'Notifications',
    'settings.privacy': 'Privacy',
    'settings.theme': 'Appearance (Theme)',
    'settings.dark': 'Dark',
    'settings.light': 'Light',
    'settings.save': 'Save',
    'settings.edit': 'Edit',
    'settings.cancel': 'Cancel',
    'settings.firstName': 'First name',
    'settings.lastName': 'Last name',
    'settings.username': 'Slug (username)',
    'settings.email': 'Email',
    'settings.phone': 'Phone',
    'settings.birthDate': 'Birth date',
    'settings.location': 'Location',
    'settings.role': 'Role',

    'activity.title': 'Activity',
    'activity.goalDone': "Today's goal completed",
    'activity.goalLeft': 'Daily goal: 25 minutes',
    'activity.statsTitle': 'Your Activity',
    'activity.currentStreak': 'Current streak',
    'activity.nextMilestone': 'Next milestone',
    'activity.started': 'Started',
    'activity.totalXp': 'Collected points',
    'activity.growthMilestones': 'Growth milestones',
    'activity.monthlyMilestones': 'Monthly milestones',
    'activity.reserves': 'Freeze Reserves',
    'activity.freezeSub': 'Protects your growth tree if you miss a day',
    'activity.buyFreeze': 'Buy',

    'tasks.submittedTitle': 'Submitted Assignments',
    'tasks.testsTitle': 'Test Results',
    'tasks.all': 'All',
    'tasks.videoCourse': 'Video Course',
    'tasks.classroom': 'Classroom',
  },
};

interface LanguageContextValue {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => Promise<void>;
  t: (key: string, fallback?: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLangState] = useState<AppLanguage>(memoryLanguage);

  useEffect(() => {
    loadStoredAppLanguage().then((stored) => {
      setLangState(stored);
    });
  }, []);

  const setLanguage = useCallback(async (nextLang: AppLanguage) => {
    memoryLanguage = nextLang;
    setLangState(nextLang);
    try {
      await AsyncStorage.setItem(APP_LANGUAGE_STORAGE_KEY, nextLang);
    } catch {
      // ignore storage errors
    }
    DeviceEventEmitter.emit(APP_LANGUAGE_EVENT, nextLang);
  }, []);

  const t = useCallback(
    (key: string, fallback?: string) => {
      return translations[language]?.[key] ?? translations.uz[key] ?? fallback ?? key;
    },
    [language],
  );

  const value = useMemo(
    () => ({ language, setLanguage, t }),
    [language, setLanguage, t],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      language: memoryLanguage,
      setLanguage: async (next: AppLanguage) => {
        memoryLanguage = next;
      },
      t: (key: string, fallback?: string) =>
        translations[memoryLanguage]?.[key] ?? translations.uz[key] ?? fallback ?? key,
    };
  }
  return ctx;
}
