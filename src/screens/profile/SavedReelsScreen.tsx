import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image as ExpoImage } from 'expo-image';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useNavigation } from '@react-navigation/native';
import apiService, { BaseUrlReels } from '../../services/apiService';
import { getPurchases, getSavedReels } from '../../services/apiProfile';
import { buildHlsUrl } from '../../services/apiReels';
import { demoPodcasts, getPodcasts, resolvePodcastMedia, type Podcast } from '../../services/apiPodcasts';
import { getLocalSavedPodcastSlugs } from '../../utils/dailyProgress';

const { width } = Dimensions.get('window');
const REEL_COL_WIDTH = Math.floor((width - 44) / 3);

type SavedTab = 'courses' | 'podcasts' | 'reels';

function resolveImg(path?: string | null): string | undefined {
  if (!path) return undefined;
  const s = String(path);
  if (s.startsWith('http://') || s.startsWith('https://')) return s;
  return `${BaseUrlReels}${s.startsWith('/') ? '' : '/'}${s}`;
}

export default function SavedReelsScreen() {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const navigation = useNavigation<any>();

  const [activeTab, setActiveTab] = useState<SavedTab>('courses');
  const [savedCourses, setSavedCourses] = useState<any[]>([]);
  const [savedPodcasts, setSavedPodcasts] = useState<Podcast[]>([]);
  const [savedReels, setSavedReels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadAllSaved = useCallback(async () => {
    try {
      const [reelsRes, purchasesRes, playlistsRes, podcastsRes, localPodSlugs] = await Promise.all([
        getSavedReels().catch(() => ({ saved_reels: [] })),
        getPurchases().catch(() => ({ courses: [] })),
        apiService.get('/saved/', { validateStatus: (s) => s < 500 }).catch(() => ({ data: { playlists: [] } })),
        getPodcasts({}).catch(() => []),
        getLocalSavedPodcastSlugs(),
      ]);

      // Reels
      setSavedReels(Array.isArray(reelsRes?.saved_reels) ? reelsRes.saved_reels : []);

      // Video darsliklar (courses + playlists)
      const purchasedList = Array.isArray(purchasesRes?.courses) ? purchasesRes.courses : [];
      const playlistList = Array.isArray(playlistsRes?.data?.playlists) ? playlistsRes.data.playlists : [];
      const mergedCourses = [
        ...purchasedList.map((c: any) => ({ ...c, _kind: 'course' })),
        ...playlistList.map((p: any) => ({
          id: `pl-${p.id}`,
          title: p.title || p.name,
          slug: p.slug,
          cover: p.cover || p.thumbnail,
          lessons_count: p.course_videos_count ?? p.videos_count ?? 0,
          _kind: 'playlist',
        })),
      ];
      setSavedCourses(mergedCourses);

      // Podkastlar (backend saved=true + local saved bookmarks)
      const combinedPool = [...(Array.isArray(podcastsRes) ? podcastsRes : []), ...demoPodcasts];
      const uniqueMap = new Map<string, Podcast>();
      for (const p of combinedPool) {
        if (!uniqueMap.has(p.slug)) uniqueMap.set(p.slug, p);
      }
      const slugSet = new Set(localPodSlugs);
      const savedPods = Array.from(uniqueMap.values()).filter(
        (p) => Boolean(p.saved) || slugSet.has(p.slug),
      );
      setSavedPodcasts(savedPods);
    } catch (e) {
      console.warn('Saved load warning:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAllSaved();
  }, [loadAllSaved]);

  const onRefresh = () => {
    setRefreshing(true);
    loadAllSaved();
  };

  const openReel = (reel: any, index: number) => {
    const reelsData = savedReels.map((r) => ({
      id: r.reel_id,
      title: r.title,
      hls_url: r.hls_playlist_url,
      hls_playlist_url: r.hls_playlist_url,
      file_url: r.file_url,
      duration: r.duration,
      saved: true,
    }));

    navigation.navigate('ReelsViewer', {
      reelId: reel.reel_id,
      channelReels: reelsData,
      startIndex: index,
      fromChannel: false,
    });
  };

  const renderCourseCard = ({ item }: { item: any }) => {
    const thumb = resolveImg(item.cover || item.thumbnail);
    return (
      <TouchableOpacity
        activeOpacity={0.86}
        onPress={() => item.slug && navigation.navigate('CourseDetail', { courseSlug: item.slug })}
        style={[styles.mediaRowCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
      >
        <View style={styles.mediaThumbBox}>
          {thumb ? (
            <ExpoImage source={{ uri: thumb }} style={styles.mediaThumb} contentFit="cover" autoplay />
          ) : (
            <Feather name="book-open" size={24} color="#38bdf8" />
          )}
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[styles.mediaTitle, { color: theme.text }]} numberOfLines={2}>
            {item.title}
          </Text>
          <View style={styles.metaLine}>
            <Feather name="layers" size={12} color={theme.primary} />
            <Text style={[styles.mediaMeta, { color: theme.secondaryText }]}>
              {item.lessons_count ?? item.videos_count ?? 0} {t('common.lessons')} • {t('saved.coursesTab', 'Video darslik')}
            </Text>
          </View>
        </View>
        <Feather name="chevron-right" size={18} color={theme.secondaryText} />
      </TouchableOpacity>
    );
  };

  const renderPodcastCard = ({ item }: { item: Podcast }) => {
    const cover = resolvePodcastMedia(item.cover);
    return (
      <TouchableOpacity
        activeOpacity={0.86}
        onPress={() => navigation.navigate('PodcastDetail', { slug: item.slug, podcast: item })}
        style={[styles.mediaRowCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
      >
        <View style={styles.mediaThumbBox}>
          {cover ? (
            <ExpoImage source={{ uri: cover }} style={styles.mediaThumb} contentFit="cover" autoplay />
          ) : (
            <Feather name="video" size={24} color="#10b981" />
          )}
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[styles.mediaTitle, { color: theme.text }]} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={[styles.mediaMeta, { color: theme.secondaryText }]} numberOfLines={1}>
            {item.channel?.name || 'ZiyoFlix Podkast'} • Video podkast
          </Text>
        </View>
        <Feather name="chevron-right" size={18} color={theme.secondaryText} />
      </TouchableOpacity>
    );
  };

  const renderReelCard = ({ item, index }: { item: any; index: number }) => {
    const posterUrl = item.poster ? buildHlsUrl(item.poster) : undefined;
    return (
      <TouchableOpacity
        style={[styles.reelGridCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
        onPress={() => openReel(item, index)}
        activeOpacity={0.85}
      >
        {posterUrl ? (
          <ExpoImage source={{ uri: posterUrl }} style={styles.reelPoster} contentFit="cover" autoplay />
        ) : (
          <View style={[styles.reelPoster, { backgroundColor: '#1e293b', alignItems: 'center', justifyContent: 'center' }]}>
            <Ionicons name="film" size={26} color="#94a3b8" />
          </View>
        )}
        <View style={styles.reelOverlay}>
          <View style={styles.reelPlayDot}>
            <Ionicons name="play" size={13} color="#fff" />
          </View>
          {Boolean(item.title) && (
            <Text style={styles.reelTitleTxt} numberOfLines={2}>
              {item.title}
            </Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const tabConfig: Array<{ key: SavedTab; label: string; icon: any; count: number }> = [
    { key: 'courses', label: t('saved.coursesTab', 'Video darslik'), icon: 'book-open', count: savedCourses.length },
    { key: 'podcasts', label: t('saved.podcastsTab', 'Podkast'), icon: 'video', count: savedPodcasts.length },
    { key: 'reels', label: t('tabs.reels'), icon: 'film', count: savedReels.length },
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
      {/* Top Bar */}
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
          onPress={() => navigation.goBack()}
        >
          <Feather name="arrow-left" size={20} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>{t('profile.saved')}</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* 3 Tab Buttons */}
      <View style={styles.threeTabBar}>
        {tabConfig.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              activeOpacity={0.85}
              onPress={() => setActiveTab(tab.key)}
              style={[
                styles.threeTabBtn,
                {
                  backgroundColor: active ? theme.primary : theme.cardBackground,
                  borderColor: active ? theme.primary : theme.border,
                },
              ]}
            >
              <Feather name={tab.icon} size={15} color={active ? '#fff' : theme.secondaryText} />
              <Text
                style={[styles.threeTabLabel, { color: active ? '#fff' : theme.text }]}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
              <View
                style={[
                  styles.threeTabBadge,
                  { backgroundColor: active ? 'rgba(255,255,255,0.22)' : theme.background },
                ]}
              >
                <Text style={[styles.threeTabBadgeText, { color: active ? '#fff' : theme.secondaryText }]}>
                  {tab.count}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      ) : activeTab === 'courses' ? (
        <FlatList
          key="tab-courses"
          data={savedCourses}
          keyExtractor={(item, idx) => String(item.id || idx)}
          renderItem={renderCourseCard}
          contentContainerStyle={styles.listPad}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <View style={[styles.emptyIconWrap, { backgroundColor: theme.cardBackground }]}>
                <Feather name="book-open" size={30} color={theme.secondaryText} />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>{t('saved.emptyCourses', "Saqlangan video darsliklar yo'q")}</Text>
              <Text style={[styles.emptySub, { color: theme.secondaryText }]}>
                {t('saved.emptyCoursesSub', "Kurslar va darsliklaringiz shu yerda jamlanadi")}
              </Text>
            </View>
          }
        />
      ) : activeTab === 'podcasts' ? (
        <FlatList
          key="tab-podcasts"
          data={savedPodcasts}
          keyExtractor={(item) => `pod-${item.slug}`}
          renderItem={renderPodcastCard}
          contentContainerStyle={styles.listPad}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <View style={[styles.emptyIconWrap, { backgroundColor: theme.cardBackground }]}>
                <Feather name="video" size={30} color={theme.secondaryText} />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>{t('saved.emptyPodcasts', "Saqlangan podkastlar yo'q")}</Text>
              <Text style={[styles.emptySub, { color: theme.secondaryText }]}>
                {t('saved.emptyPodcastsSub', 'Podkast sahifasidagi "Saqlash" tugmasini bossangiz, shu yerda chiqadi')}
              </Text>
            </View>
          }
        />
      ) : (
        <FlatList
          key="tab-reels"
          data={savedReels}
          numColumns={3}
          keyExtractor={(item, idx) => String(item.save_id || item.reel_id || idx)}
          renderItem={renderReelCard}
          columnWrapperStyle={{ gap: 6 }}
          contentContainerStyle={styles.listPad}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <View style={[styles.emptyIconWrap, { backgroundColor: theme.cardBackground }]}>
                <Feather name="film" size={30} color={theme.secondaryText} />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>{t('saved.emptyReels', "Saqlangan Reels yo'q")}</Text>
              <Text style={[styles.emptySub, { color: theme.secondaryText }]}>
                {t('saved.emptyReelsSub', "Reels bo'limida saqlangan videolar shu yerda ko'rinadi")}
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '800' },
  threeTabBar: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  threeTabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 13,
    borderWidth: 1,
  },
  threeTabLabel: { fontSize: 12, fontWeight: '800' },
  threeTabBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
  },
  threeTabBadgeText: { fontSize: 10.5, fontWeight: '800' },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listPad: { paddingHorizontal: 16, paddingBottom: 32, gap: 10 },
  mediaRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  mediaThumbBox: {
    width: 82,
    height: 58,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaThumb: { width: '100%', height: '100%' },
  mediaTitle: { fontSize: 14.5, fontWeight: '700', lineHeight: 19 },
  metaLine: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  mediaMeta: { fontSize: 12 },
  reelGridCard: {
    width: REEL_COL_WIDTH,
    aspectRatio: 9 / 15,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  reelPoster: { width: '100%', height: '100%' },
  reelOverlay: {
    ...StyleSheet.absoluteFill,
    padding: 8,
    justifyContent: 'space-between',
    backgroundColor: 'rgba(2, 6, 23, 0.25)',
  },
  reelPlayDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-end',
  },
  reelTitleTxt: { color: '#fff', fontSize: 11, fontWeight: '700' },
  emptyBox: { alignItems: 'center', paddingVertical: 64, paddingHorizontal: 24 },
  emptyIconWrap: {
    width: 70,
    height: 70,
    borderRadius: 35,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: { fontSize: 16.5, fontWeight: '700', marginBottom: 6, textAlign: 'center' },
  emptySub: { fontSize: 13.5, textAlign: 'center', lineHeight: 20 },
});
