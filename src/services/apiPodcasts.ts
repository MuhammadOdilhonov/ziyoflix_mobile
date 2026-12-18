import apiService, { BaseUrlReels } from './apiService';

export interface PodcastEpisode {
  id: number;
  title: string;
  order: number;
  season?: number;
  duration?: number;
  media_url?: string;
  progress_percent?: number;
}

export interface Podcast {
  id: number;
  slug: string;
  title: string;
  description?: string;
  cover?: string;
  format: 'video';
  type: 'single' | 'series';
  language?: string;
  category?: { id: number; name: string; slug?: string };
  hashtags?: string[];
  skills?: { id: number; name: string }[];
  channel?: { name: string; username: string; title?: string; slug?: string; avatar?: string };
  related_course?: { title: string; slug: string };
  episodes?: PodcastEpisode[];
  saved?: boolean;
  rating?: number;
}

export interface PodcastCategory {
  id: number;
  name: string;
  slug: string;
}

export interface PodcastFilters {
  hashtag?: string;
  channel?: string;
  search?: string;
  category?: string;
  language?: string;
  type?: 'single' | 'series';
}

export const demoPodcasts: Podcast[] = [
  {
    id: -1,
    slug: 'demo-video-seriya',
    title: "ZiyoFlix Podkast: Zamonaviy Ta'lim va IT",
    description: "Qismli video podkast formati va epizodlararo o'tishni ko'rish uchun namuna.",
    cover: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80',
    format: 'video',
    type: 'series',
    language: 'uz',
    category: { id: -1, name: 'Texnologiya', slug: 'texnologiya' },
    channel: { name: 'ZiyoFlix Studio', username: 'ziyo-flix' },
    episodes: [
      {
        id: -101,
        title: "1-qism: Dasturlashda to'g'ri start",
        order: 1,
        season: 1,
        duration: 18,
        media_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      },
      {
        id: -102,
        title: '2-qism: Portfolio va amaliyot sirlari',
        order: 2,
        season: 1,
        duration: 24,
        media_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
      },
    ],
    rating: 4.9,
  },
  {
    id: -2,
    slug: 'demo-video-suhbat',
    title: "Samarali o'qish va fokus texnikalari",
    description: 'Bitta to‘liq video son: chuqur diqqat va vaqtni boshqarish bo‘yicha amaliy maslahatlar.',
    cover: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=80',
    format: 'video',
    type: 'single',
    language: 'uz',
    category: { id: -2, name: 'Shaxsiy rivojlanish', slug: 'shaxsiy-rivojlanish' },
    channel: { name: 'ZiyoFlix Studio', username: 'ziyo-flix' },
    episodes: [
      {
        id: -201,
        title: 'Asosiy son: Fokus va vaqt boshqaruvi',
        order: 1,
        season: 1,
        duration: 12,
        media_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4',
      },
    ],
    rating: 4.8,
  },
  {
    id: -3,
    slug: 'demo-ai-kelajak',
    title: "Sun'iy Intellekt va Kelajak Kasblari",
    description: "AI davrida qaysi ko'nikmalar qadrlanadi va yosh mutaxassislar nimalarni o'rganishi kerak?",
    cover: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=900&q=80',
    format: 'video',
    type: 'series',
    language: 'uz',
    category: { id: -1, name: 'Texnologiya', slug: 'texnologiya' },
    channel: { name: 'ZiyoFlix AI Lab', username: 'ziyo-ai' },
    episodes: [
      {
        id: -301,
        title: '1-qism: Prompt muhandisligi va amaliy AI',
        order: 1,
        season: 1,
        duration: 21,
        media_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
      },
      {
        id: -302,
        title: '2-qism: Dasturchilar uchun AI vositalar',
        order: 2,
        season: 1,
        duration: 27,
        media_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
      },
    ],
    rating: 4.9,
  },
  {
    id: -4,
    slug: 'demo-startup-tajriba',
    title: "Startapdan Biznesgacha: Tajriba va Xatolar",
    description: "G'oyani real mahsulotga aylantirish, jamoa yig'ish va ilk foydalanuvchilarni jalb qilish haqida.",
    cover: 'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=900&q=80',
    format: 'video',
    type: 'single',
    language: 'uz',
    category: { id: -3, name: 'Biznes', slug: 'biznes' },
    channel: { name: 'ZiyoFlix Talks', username: 'ziyo-talks' },
    episodes: [
      {
        id: -401,
        title: "To'liq video suhbat",
        order: 1,
        season: 1,
        duration: 32,
        media_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      },
    ],
    rating: 4.7,
  },
];

export function resolvePodcastMedia(path?: string | null): string | undefined {
  if (!path) return undefined;
  const s = String(path);
  if (s.startsWith('http://') || s.startsWith('https://')) return s;
  return s.startsWith('/') ? `${BaseUrlReels}${s}` : `${BaseUrlReels}/${s}`;
}

const silentConfig = { validateStatus: (status: number) => status < 500 };

export async function getPodcasts(filters: PodcastFilters = {}): Promise<Podcast[]> {
  try {
    const res = await apiService.get('/podcasts/', { params: filters, ...silentConfig });
    if (res.status >= 400 || typeof res.data === 'string') return [];
    const items = Array.isArray(res.data) ? res.data : res.data?.results || [];
    return items.filter((p: Podcast) => p.format !== ('audio' as any));
  } catch {
    return [];
  }
}

export async function getPodcast(slug: string): Promise<Podcast | null> {
  const demo = demoPodcasts.find((p) => p.slug === slug);
  try {
    const res = await apiService.get(`/podcasts/${encodeURIComponent(slug)}/`, silentConfig);
    if (res.status >= 400 || typeof res.data === 'string') return demo || null;
    return res.data as Podcast;
  } catch {
    return demo || null;
  }
}

export async function getPodcastCategories(): Promise<PodcastCategory[]> {
  try {
    const res = await apiService.get('/podcasts/categories/', silentConfig);
    if (res.status >= 400 || typeof res.data === 'string') return [];
    return Array.isArray(res.data) ? res.data : res.data?.results || [];
  } catch {
    return [];
  }
}

export async function getContinueWatchingPodcasts(): Promise<Podcast[]> {
  try {
    const res = await apiService.get('/podcasts/continue/', silentConfig);
    if (res.status >= 400 || typeof res.data === 'string') return [];
    const items = Array.isArray(res.data) ? res.data : res.data?.results || [];
    return items.filter((p: Podcast) => p.format !== ('audio' as any));
  } catch {
    return [];
  }
}

export async function savePodcastProgress(episodeId: number, position: number, duration: number): Promise<void> {
  try {
    await apiService.post(
      `/podcasts/episodes/${episodeId}/progress/`,
      { position_seconds: position, duration_seconds: duration },
      silentConfig,
    );
  } catch {
    // ignore
  }
}

export async function setPodcastSaved(slug: string, saved: boolean): Promise<boolean> {
  await apiService.post(`/podcasts/${encodeURIComponent(slug)}/save/`, { saved });
  return saved;
}

export async function ratePodcast(slug: string, rating: number): Promise<void> {
  await apiService.post(`/podcasts/${encodeURIComponent(slug)}/ratings/`, { rating });
}

export interface PodcastComment {
  id: number | string;
  author_name: string;
  author_avatar?: string | null;
  text: string;
  created_at?: string;
}

export async function getPodcastComments(slug: string): Promise<PodcastComment[]> {
  try {
    const res = await apiService.get(`/podcasts/${encodeURIComponent(slug)}/comments/`, silentConfig);
    if (res.status < 400 && typeof res.data !== 'string') {
      const list = Array.isArray(res.data) ? res.data : res.data?.results || res.data?.comments || [];
      if (Array.isArray(list) && list.length > 0) return list;
    }
  } catch {
    // ignore and fall back to sample comments for demo preview
  }
  if (slug.startsWith('demo-')) {
    return [
      {
        id: 'demo-c-1',
        author_name: 'Azizbek T.',
        text: "Juda foydali suhbat bo'libdi, keyingi epizodlarni ham kutamiz!",
        created_at: '2 soat oldin',
      },
      {
        id: 'demo-c-2',
        author_name: 'Madina R.',
        text: "Amaliy maslahatlar va fokus texnikasi juda yoqdi.",
        created_at: 'Kecha',
      },
    ];
  }
  return [];
}

export async function commentOnPodcast(slug: string, text: string): Promise<PodcastComment> {
  const res = await apiService.post(`/podcasts/${encodeURIComponent(slug)}/comments/`, { text });
  if (res.data && typeof res.data === 'object' && res.data.id) {
    return res.data as PodcastComment;
  }
  return {
    id: `local-${Date.now()}`,
    author_name: 'Siz',
    text,
    created_at: 'Hozirgina',
  };
}
