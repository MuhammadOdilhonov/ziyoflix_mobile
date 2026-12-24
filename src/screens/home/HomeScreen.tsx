// @ts-nocheck
import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  Linking,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image as ExpoImage } from 'expo-image';
import Feather from '@expo/vector-icons/Feather';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { getHomepageBanners } from '../../services/apiHomepageBanners';
import { getHomepageChannels } from '../../services/apiHomepageChannels';
import { getHomepageCourses } from '../../services/apiHomepageCourses';
import { demoPodcasts, getPodcasts, resolvePodcastMedia } from '../../services/apiPodcasts';
import { subscribeChannel, unsubscribeChannel } from '../../services/apiChannels';
import { BannerSkeleton, ChannelCardSkeleton } from '../../components/common/SkeletonLoader';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { BaseUrlReels } from '../../services/apiService';

function resolveImg(path?: string | null, fallback?: string): string {
  if (!path) return fallback || '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return path.startsWith('/') ? `${BaseUrlReels}${path}` : `${BaseUrlReels}/${path}`;
}

function SectionHeader({ title, subtitle, actionText = 'Barchasi', onPress, theme }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>{title}</Text>
        {!!subtitle && (
          <Text style={[styles.sectionSubtitle, { color: theme.secondaryText }]}>{subtitle}</Text>
        )}
      </View>
      {onPress && (
        <TouchableOpacity onPress={onPress} activeOpacity={0.85}>
          <LinearGradient
            colors={['#10b981', '#0ea5e9']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.gradBtn}
          >
            <Text style={styles.gradBtnText}>{actionText}</Text>
            <Feather name="chevron-right" size={13} color="#fff" />
          </LinearGradient>
        </TouchableOpacity>
      )}
    </View>
  );
}

function CourseCardHorizontal({ item, theme }) {
  const navigation = useNavigation();
  const { t } = useLanguage();
  const thumb = resolveImg(item.thumbnail || item.cover, `https://picsum.photos/seed/course${item.id}/500/320`);

  return (
    <TouchableOpacity
      style={[styles.courseCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
      activeOpacity={0.86}
      onPress={() =>
        item.slug
          ? navigation.navigate('CourseDetail', { courseSlug: item.slug })
          : navigation.navigate('MainTabs', { screen: 'Course' })
      }
    >
      <View style={styles.courseThumbWrap}>
        <ExpoImage
          source={{ uri: thumb, isAnimated: thumb.toLowerCase().includes('.gif') }}
          style={styles.courseThumb}
          contentFit="cover"
          transition={0}
          autoplay
          allowDownscaling={false}
          decodeFormat="argb"
        />
        <LinearGradient colors={['transparent', 'rgba(0,0,0,0.65)']} style={StyleSheet.absoluteFill} />
        <View style={styles.courseBadgeContainer}>
          <View style={[styles.courseBadge, { backgroundColor: item.is_free ? '#10b981' : '#3b82f6' }]}>
            <Text style={styles.courseBadgeText}>
              {item.is_free ? t('common.free') : item.price ? `${parseInt(item.price, 10).toLocaleString()} so'm` : t('common.paid')}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.courseInfoContainer}>
        <Text style={[styles.courseTitleText, { color: theme.text }]} numberOfLines={2}>
          {item.title}
        </Text>

        <View style={styles.courseStatsRow}>
          <View style={styles.courseStatItem}>
            <Feather name="users" size={12} color="#10b981" />
            <Text style={[styles.courseStatText, { color: theme.secondaryText }]}>{item.students_count || 0}</Text>
          </View>
          <View style={styles.courseStatItem}>
            <Feather name="star" size={12} color="#facc15" />
            <Text style={[styles.courseStatText, { color: theme.secondaryText }]}>{item.rating_avg || '0.0'}</Text>
          </View>
          <View style={styles.courseStatItem}>
            <Feather name="book-open" size={12} color="#3b82f6" />
            <Text style={[styles.courseStatText, { color: theme.secondaryText }]}>{item.lessons_count || 0} {t('common.lessons')}</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

function PodcastCardHorizontal({ item, theme }) {
  const navigation = useNavigation();
  const { t } = useLanguage();
  const coverUri = resolvePodcastMedia(item.cover);
  const epCount = item.episodes?.length || 1;

  return (
    <TouchableOpacity
      style={[styles.podcastCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
      activeOpacity={0.86}
      onPress={() => navigation.navigate('PodcastDetail', { slug: item.slug, podcast: item })}
    >
      <View style={styles.podcastCoverWrap}>
        {coverUri ? (
          <Image source={{ uri: coverUri }} style={styles.podcastCover} />
        ) : (
          <LinearGradient
            colors={['#10b981', '#0f766e']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.podcastCover, { alignItems: 'center', justifyContent: 'center' }]}
          >
            <Feather name="video" size={32} color="#fff" />
          </LinearGradient>
        )}
        <View style={[styles.podcastFormatBadge, { backgroundColor: 'rgba(16,185,129,0.9)' }]}>
          <Feather name="play" size={10} color="#fff" />
          <Text style={styles.courseBadgeText}>Video</Text>
        </View>
      </View>

      <View style={styles.courseInfoContainer}>
        <Text style={[styles.courseTitleText, { color: theme.text }]} numberOfLines={2}>
          {item.title}
        </Text>
        <View style={styles.courseStatsRow}>
          <Text style={[styles.courseStatText, { color: theme.secondaryText }]} numberOfLines={1}>
            {item.channel?.name || 'ZiyoFlix'}
          </Text>
          <Text style={[styles.courseStatText, { color: theme.primary, fontWeight: '700' }]}>
            {item.type === 'series' ? `${epCount} ${t('podcasts.episodesSuffix')}` : t('podcasts.single')}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

function ChannelCardHorizontal({ item, theme }) {
  const navigation = useNavigation();
  const { t } = useLanguage();
  const subscriberCount = item.subscriber_count || 0;
  const initialSubscribed = item.is_subscribed || item.is_subscripted || false;
  const [isSubscribed, setIsSubscribed] = useState(initialSubscribed);
  const [loading, setLoading] = useState(false);

  const handleSubscribe = async () => {
    if (loading) return;
    setLoading(true);
    try {
      if (isSubscribed) {
        await unsubscribeChannel(item.slug);
        setIsSubscribed(false);
      } else {
        await subscribeChannel(item.slug);
        setIsSubscribed(true);
      }
    } catch (error) {
      console.error('Subscription error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <TouchableOpacity
      style={[styles.chCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
      activeOpacity={0.86}
      onPress={() => navigation.navigate('ChannelProfile', { channel: item })}
    >
      <View style={styles.chBanner}>
        <Image
          source={{ uri: resolveImg(item.banner || item.avatar, `https://picsum.photos/seed/ch${item.id}/600/300`) }}
          style={[StyleSheet.absoluteFillObject, { borderRadius: 18 }]}
          resizeMode="cover"
        />
        <LinearGradient colors={['rgba(0,0,0,0.18)', 'rgba(0,0,0,0.86)']} style={styles.chGradientOverlay} />

        <View style={styles.chCategoryTag}>
          <Text style={styles.chCategoryText}>{item.specialty || item.badge || t('home.eduTag')}</Text>
        </View>

        <View style={styles.chInfoSection}>
          <View style={styles.chAvatarSection}>
            <View style={styles.chAvatarWrap}>
              <Image
                source={{ uri: resolveImg(item.avatar, `https://picsum.photos/seed/av${item.id}/100/100`) }}
                style={styles.chAvatar}
              />
              {item.verified && (
                <View style={styles.chVerifiedBadge}>
                  <Feather name="check" size={10} color="#ffffff" />
                </View>
              )}
            </View>

            <View style={styles.chInfoWrap}>
              <Text style={styles.chTitle} numberOfLines={1}>
                {item.title || item.name || 'Kanal'}
              </Text>
              <Text style={styles.chSlug} numberOfLines={1}>
                @{item.slug || 'kanal'} • {subscriberCount.toLocaleString()} {t('common.subscribers')}
              </Text>
            </View>

            <TouchableOpacity style={styles.followButton} activeOpacity={0.85} onPress={handleSubscribe}>
              <LinearGradient
                colors={isSubscribed ? ['#334155', '#1e293b'] : ['#10b981', '#059669']}
                style={styles.followButtonGradient}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Feather name={isSubscribed ? 'check' : 'plus'} size={13} color="#ffffff" />
                    <Text style={styles.followButtonText}>{isSubscribed ? t('home.subscribed') : t('home.subscribe')}</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function HomeScreen() {
  const { theme } = useTheme();
  const { t, language } = useLanguage();
  const { width } = useWindowDimensions();
  const navigation = useNavigation();

  const [banners, setBanners] = useState([]);
  const [courses, setCourses] = useState([]);
  const [podcasts, setPodcasts] = useState([]);
  const [channels, setChannels] = useState([]);

  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState({
    banners: true,
    courses: true,
    podcasts: true,
    channels: true,
  });

  const bannerRef = useRef(null);
  const [bannerIndex, setBannerIndex] = useState(0);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading({ banners: true, courses: true, podcasts: true, channels: true });

    try {
      const [bannersData, coursesData, podcastsData, channelsData] = await Promise.all([
        getHomepageBanners(),
        getHomepageCourses().catch(() => ({ courses: [] })),
        getPodcasts().catch(() => []),
        getHomepageChannels(),
      ]);

      setBanners(bannersData || []);
      setCourses(coursesData?.courses || []);
      setPodcasts(podcastsData && podcastsData.length > 0 ? podcastsData : demoPodcasts);
      setChannels(channelsData || []);
    } catch (error) {
      console.error('Error loading homepage data:', error);
    } finally {
      setLoading({ banners: false, courses: false, podcasts: false, channels: false });
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData, language]);

  const onRefresh = useCallback(() => {
    loadData(true);
  }, [loadData]);

  useEffect(() => {
    if (!banners || banners.length <= 1) return;
    const id = setInterval(() => {
      const next = (bannerIndex + 1) % banners.length;
      try {
        bannerRef.current?.scrollToOffset({ offset: width * next, animated: true });
        setBannerIndex(next);
      } catch {}
    }, 5000);
    return () => clearInterval(id);
  }, [banners, bannerIndex, width]);

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.safe, { backgroundColor: theme.background }]}>
      <ScrollView
        style={[styles.container, { backgroundColor: theme.background }]}
        contentContainerStyle={{ paddingBottom: 112, paddingTop: 12 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />
        }
      >
        {/* 1. BANNER */}
        {loading.banners ? (
          <View style={{ paddingHorizontal: 16 }}>
            <BannerSkeleton />
          </View>
        ) : banners.length > 0 ? (
          <View style={{ height: 214 }}>
            <FlatList
              ref={bannerRef}
              data={banners}
              keyExtractor={(i) => String(i.id)}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => {
                const idx = Math.round(e.nativeEvent.contentOffset.x / width);
                setBannerIndex(idx);
              }}
              renderItem={({ item }) => {
                const isAdvertisement = item.position === 'advertisement';
                return (
                  <TouchableOpacity
                    activeOpacity={0.92}
                    onPress={() => {
                      if (item?.target_url && item.target_url.startsWith('http')) {
                        Linking.openURL(item.target_url);
                      }
                    }}
                  >
                    <View style={[styles.hero, { width: width - 32, marginHorizontal: 16 }]}>
                      <Image
                        source={{
                          uri: resolveImg(
                            item.image_mobile || item.image,
                            `https://picsum.photos/seed/banner${item.id}/800/420`,
                          ),
                        }}
                        style={[StyleSheet.absoluteFillObject, { borderRadius: 22 }]}
                        resizeMode="cover"
                      />
                      <LinearGradient
                        colors={['rgba(11,18,32,0.18)', 'rgba(11,18,32,0.88)']}
                        style={StyleSheet.absoluteFill}
                      />
                      <View style={styles.heroContent}>
                        <View style={styles.heroKickerPill}>
                          <Text style={styles.heroKicker}>{isAdvertisement ? t('home.ad') : t('home.featured')}</Text>
                        </View>
                        <Text style={styles.heroTitle} numberOfLines={2}>
                          {item.title || 'ZiyoFlix'}
                        </Text>
                        {!!item.alt_text && (
                          <Text style={styles.heroDesc} numberOfLines={2}>
                            {item.alt_text}
                          </Text>
                        )}
                        <View style={styles.primaryBtn}>
                          <Feather name={isAdvertisement ? 'external-link' : 'play'} color="#0b1220" size={14} />
                          <Text style={styles.primaryBtnText}>{isAdvertisement ? t('home.details') : t('home.watch')}</Text>
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              }}
            />
            {banners.length > 1 && (
              <View style={styles.dotsRow}>
                {banners.map((_, i) => (
                  <View key={i} style={[styles.dot, i === bannerIndex && styles.dotActive]} />
                ))}
              </View>
            )}
          </View>
        ) : (
          <View style={[styles.heroEmpty, { marginHorizontal: 16, backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
            <Feather name="image" size={24} color={theme.secondaryText} />
            <Text style={{ color: theme.secondaryText, fontWeight: '600' }}>{t('home.noBanners')}</Text>
          </View>
        )}

        {/* 2. TOP KURSLAR */}
        <SectionHeader
          title={t('home.topCourses')}
          subtitle={t('home.topCoursesSub')}
          actionText={t('common.viewAll')}
          onPress={() => navigation.navigate('MainTabs', { screen: 'Course' })}
          theme={theme}
        />
        {loading.courses ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color={theme.primary} />
            <Text style={[styles.loadingText, { color: theme.secondaryText }]}>{t('home.loadingCourses')}</Text>
          </View>
        ) : courses.length > 0 ? (
          <FlatList
            data={courses}
            keyExtractor={(i) => String(i.id)}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 14 }}
            renderItem={({ item }) => <CourseCardHorizontal item={item} theme={theme} />}
          />
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={{ color: theme.secondaryText }}>{t('home.noCourses')}</Text>
          </View>
        )}

        {/* 3. PODKASTLAR */}
        <SectionHeader
          title={t('home.podcasts')}
          subtitle={t('home.podcastsSub')}
          actionText={t('common.viewAll')}
          onPress={() => navigation.navigate('MainTabs', { screen: 'Podcasts' })}
          theme={theme}
        />
        {loading.podcasts ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color={theme.primary} />
            <Text style={[styles.loadingText, { color: theme.secondaryText }]}>{t('home.loadingPodcasts')}</Text>
          </View>
        ) : (
          <FlatList
            data={podcasts}
            keyExtractor={(i) => String(i.id)}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 14 }}
            renderItem={({ item }) => <PodcastCardHorizontal item={item} theme={theme} />}
          />
        )}

        {/* 4. TOP KANALLAR */}
        <SectionHeader
          title={t('home.topChannels')}
          subtitle={t('home.topChannelsSub')}
          actionText={t('common.viewAll')}
          onPress={() => navigation.navigate('MainTabs', { screen: 'Channels' })}
          theme={theme}
        />
        {loading.channels ? (
          <View style={{ paddingHorizontal: 16 }}>
            <ChannelCardSkeleton />
          </View>
        ) : channels.length > 0 ? (
          <FlatList
            data={channels}
            keyExtractor={(i) => String(i.id)}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 14 }}
            renderItem={({ item }) => <ChannelCardHorizontal item={item} theme={theme} />}
          />
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={{ color: theme.secondaryText }}>{t('home.noChannels')}</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginTop: 22,
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 19, fontWeight: '900', letterSpacing: -0.3 },
  sectionSubtitle: { fontSize: 12, marginTop: 2 },
  gradBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  gradBtnText: { color: '#fff', fontWeight: '700', fontSize: 12 },

  hero: { height: 204, borderRadius: 22, overflow: 'hidden', justifyContent: 'flex-end' },
  heroEmpty: {
    height: 150,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  heroContent: { padding: 18, gap: 6 },
  heroKickerPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(16, 185, 129, 0.25)',
    borderColor: 'rgba(52, 211, 153, 0.5)',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  heroKicker: { color: '#6ee7b7', fontSize: 11, fontWeight: '800' },
  heroTitle: { color: '#fff', fontSize: 20, fontWeight: '900', lineHeight: 25 },
  heroDesc: { color: '#cbd5e1', fontSize: 12.5 },
  primaryBtn: {
    alignSelf: 'flex-start',
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#22c55e',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  primaryBtnText: { color: '#0b1220', fontWeight: '800', fontSize: 12.5 },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: 8,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(148,163,184,0.35)' },
  dotActive: { width: 20, backgroundColor: '#10b981' },

  courseCard: {
    width: 226,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  courseThumbWrap: { height: 126, position: 'relative' },
  courseThumb: { width: '100%', height: '100%' },
  courseBadgeContainer: { position: 'absolute', top: 10, left: 10, flexDirection: 'row', gap: 6 },
  courseBadge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  courseBadgeText: { color: '#fff', fontSize: 10.5, fontWeight: '800' },
  courseInfoContainer: { padding: 12, gap: 8 },
  courseTitleText: { fontSize: 14.5, fontWeight: '800', lineHeight: 19 },
  courseStatsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  courseStatItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  courseStatText: { fontSize: 11.5, fontWeight: '600' },

  podcastCard: {
    width: 210,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  podcastCoverWrap: { height: 116, position: 'relative' },
  podcastCover: { width: '100%', height: '100%' },
  podcastFormatBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },

  chCard: { width: 295, borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
  chBanner: { height: 148, justifyContent: 'space-between', padding: 14 },
  chGradientOverlay: { ...StyleSheet.absoluteFillObject, borderRadius: 18 },
  chCategoryTag: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(15,23,42,0.72)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  chCategoryText: { color: '#e2e8f0', fontSize: 11, fontWeight: '700' },
  chInfoSection: { gap: 8 },
  chAvatarSection: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  chAvatarWrap: { position: 'relative' },
  chAvatar: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: '#10b981' },
  chVerifiedBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: '#10b981',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#0b1220',
  },
  chInfoWrap: { flex: 1 },
  chTitle: { color: '#fff', fontSize: 15, fontWeight: '800' },
  chSlug: { color: '#cbd5e1', fontSize: 11.5, marginTop: 2 },
  followButton: { borderRadius: 999, overflow: 'hidden' },
  followButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
  },
  followButtonText: { color: '#fff', fontSize: 11.5, fontWeight: '800' },

  loadingContainer: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 20 },
  loadingText: { fontSize: 13 },
  emptyContainer: { paddingHorizontal: 16, paddingVertical: 14 },
});
