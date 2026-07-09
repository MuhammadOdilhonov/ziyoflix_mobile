// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useEffect, useMemo, useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  ScrollView,
  Linking,
  ImageBackground,
  Dimensions,
  RefreshControl,
  ActivityIndicator,
  Platform,
  useWindowDimensions
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Feather from 'react-native-vector-icons/Feather';
import { getHomepageBanners } from '../../services/apiHomepageBanners';
import { getHomepageChannels } from '../../services/apiHomepageChannels';
import { getHomepageMovies } from '../../services/apiHomepageMovies';
import { getHomepageCourses } from '../../services/apiHomepageCourses';
import { subscribeChannel, unsubscribeChannel } from '../../services/apiChannels';
import { BannerSkeleton, MovieCardSkeleton, ChannelCardSkeleton } from '../../components/common/SkeletonLoader';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import LinearGradient from 'react-native-linear-gradient';

function SectionHeader({ title, actionText = "Barchasi", onPress, theme }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>{title}</Text>
      {onPress && (
        <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
          <LinearGradient colors={["#22c55e", "#0ea5e9"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.gradBtn}>
            <Text style={styles.gradBtnText}>{actionText}</Text>
          </LinearGradient>
        </TouchableOpacity>
      )}
    </View>
  );
}


function MovieCardHorizontal({ item, theme }) {
  const navigation = useNavigation();
  const thumb = useMemo(() => item.poster || `https://picsum.photos/seed/${item.id}/400/600`, [item]);
  const year = useMemo(() => (item.release_date ? String(item.release_date).slice(0, 4) : '2024'), [item]);
  const isSerial = item.type === 'serial';
  const duration = useMemo(() => {
    if (!item.duration) return '0 min';
    if (isSerial) {
      const seasons = item.max_season || 0;
      return `${seasons} fasl`;
    }
    return `${item.duration} min`;
  }, [item.duration, item.max_season, isSerial]);
  const rating = item.average_rating || 0;

  return (
    <TouchableOpacity
      style={[styles.movieCard, { backgroundColor: theme.cardBackground }]}
      activeOpacity={0.8}
      onPress={() => item.slug && navigation.navigate('MovieDetails', { movieSlug: item.slug })}
    >
      <ImageBackground
        source={{ uri: thumb }}
        style={styles.moviePoster}
        imageStyle={{ borderRadius: 16 }}
      >
        <LinearGradient
          colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.9)']}
          style={styles.movieGradientOverlay}
        />

        {/* Rating badge */}
        <View style={styles.ratingBadge}>
          <Feather name="star" color="#facc15" size={12} />
          <Text style={styles.ratingText}>
            {rating > 0 ? rating.toFixed(1) : '0.0'}
          </Text>
        </View>

        {/* Type badge */}
        <View style={styles.qualityBadge}>
          <Text style={styles.qualityText}>{isSerial ? 'Serial' : 'Film'}</Text>
        </View>

        {/* Movie info */}
        <View style={styles.movieInfo}>
          <View style={styles.genreTag}>
            <Text style={styles.genreText}>
              {item.categories_list?.[0]?.name || "Janr"}
            </Text>
          </View>

          <Text style={styles.movieTitle} numberOfLines={2}>
            {item.title || "Kino nomi"}
          </Text>

          <View style={styles.movieMeta}>
            <Text style={styles.movieYear}>{year}</Text>
            <View style={styles.metaDot} />
            <Text style={styles.movieDuration}>
              {duration}
            </Text>
            <View style={styles.metaDot} />
            <Text style={styles.movieLanguage}>
              {item.country || "O'zbek"}
            </Text>
          </View>
        </View>
      </ImageBackground>
    </TouchableOpacity>
  );
}

function CourseCardHorizontal({ item, theme }) {
  const navigation = useNavigation();
  const thumb = item.thumbnail || `https://picsum.photos/seed/course${item.id}/400/250`;

  return (
    <TouchableOpacity
      style={[styles.courseCard, { backgroundColor: theme.cardBackground }]}
      activeOpacity={0.8}
      onPress={() => item.slug ? navigation.navigate('CourseDetail', { courseSlug: item.slug }) : navigation.navigate('MainTabs', { screen: 'Course' })}
    >
      <Image source={{ uri: thumb }} style={styles.courseThumb} />
      <View style={styles.courseBadgeContainer}>
        <View style={[styles.courseBadge, { backgroundColor: item.is_free ? '#22c55e' : '#ef4444' }]}>
          <Text style={styles.courseBadgeText}>{item.is_free ? 'Bepul' : 'Pullik'}</Text>
        </View>
        {!item.is_free && (
          <View style={[styles.priceBadge, { backgroundColor: theme.primary }]}>
            <Text style={styles.priceText}>{parseInt(item.price).toLocaleString()} so'm</Text>
          </View>
        )}
      </View>

      <View style={styles.courseInfoContainer}>
        <Text style={[styles.courseTitleText, { color: theme.text }]} numberOfLines={2}>
          {item.title}
        </Text>

        <View style={styles.courseStatsRow}>
          <View style={styles.courseStatItem}>
            <Feather name="users" size={12} color={theme.secondaryText} />
            <Text style={[styles.courseStatText, { color: theme.secondaryText }]}>{item.students_count}</Text>
          </View>
          <View style={styles.courseStatItem}>
            <Feather name="star" size={12} color="#facc15" />
            <Text style={[styles.courseStatText, { color: theme.secondaryText }]}>{item.rating_avg}</Text>
          </View>
          <View style={styles.courseStatItem}>
            <Feather name="book-open" size={12} color={theme.secondaryText} />
            <Text style={[styles.courseStatText, { color: theme.secondaryText }]}>{item.lessons_count} dars</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

function ChannelCardHorizontal({ item, theme }) {
  const navigation = useNavigation();
  const subscriberCount = item.subscriber_count || 0;
  // Check both possible fields for subscription status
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
      style={[styles.chCard, { backgroundColor: theme.cardBackground }]}
      activeOpacity={0.8}
      onPress={() => navigation.navigate('ChannelProfile', { channel: item })}
    >
      <ImageBackground
        source={{ uri: item.banner || item.avatar || `https://picsum.photos/seed/ch${item.id}/600/300` }}
        style={styles.chBanner}
        imageStyle={{ borderRadius: 16 }}
      >
        <LinearGradient
          colors={['rgba(0,0,0,0.2)', 'rgba(0,0,0,0.8)']}
          style={styles.chGradientOverlay}
        />
        {/* Category tag moved to top area */}
        <View style={styles.chCategoryTag}>
          <Text style={styles.chCategoryText}>
            {item.specialty || "Ta'lim"}
          </Text>
        </View>

        {/* Channel info */}
        <View style={styles.chInfoSection}>
          <View style={styles.chAvatarSection}>
            <View style={styles.chAvatarWrap}>
              <Image source={{ uri: item.avatar || `https://picsum.photos/seed/av${item.id}/100/100` }} style={styles.chAvatar} />
              {item.verified && (
                <View style={styles.chVerifiedBadge}>
                  <Feather name="check" size={12} color="#ffffff" />
                </View>
              )}
            </View>
            <View style={styles.chInfoWrap}>
              <Text style={styles.chTitle} numberOfLines={1}>
                {item.title || item.name || "Kanal nomi"}
              </Text>
              <Text style={styles.chSlug} numberOfLines={1}>
                @{item.slug || "channel_username"}
              </Text>
            </View>

            {/* Follow button */}
            <TouchableOpacity
              style={styles.followButton}
              activeOpacity={0.8}
              onPress={handleSubscribe}
            >
              <LinearGradient
                colors={isSubscribed ? ['#374151', '#1f2937'] : ['#22c55e', '#16a34a']}
                style={styles.followButtonGradient}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Feather name={isSubscribed ? "check" : "plus"} size={14} color={isSubscribed ? "#9ca3af" : "#ffffff"} />
                    <Text style={[styles.followButtonText, isSubscribed && { color: '#9ca3af' }]}>
                      {isSubscribed ? 'Obunadasiz' : 'Obuna'}
                    </Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>


          {/* Stats */}
          <View style={styles.chStatsContainer}>
            <View style={styles.chStatItem}>
              <Feather name="users" size={14} color="#22c55e" />
              <Text style={styles.chStatText}>
                {subscriberCount.toLocaleString()}
              </Text>
              <Text style={styles.chStatLabel}>obunachi</Text>
            </View>
          </View>


        </View>
      </ImageBackground>
    </TouchableOpacity>
  );
}

export default function HomeScreen() {
  const { theme } = useTheme();
  const { width } = useWindowDimensions();
  const navigation = useNavigation();

  const [movieList, setMovieList] = useState([]);
  const [channels, setChannels] = useState([]);
  const [banners, setBanners] = useState([]);
  const [courses, setCourses] = useState([]);

  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState({
    movies: true,
    channels: true,
    banners: true,
    courses: true,
  });

  const bannerRef = useRef(null);
  const [bannerIndex, setBannerIndex] = useState(0);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading({ movies: true, channels: true, banners: true, courses: true });

    try {
      // Parallel loading for better performance
      const [bannersData, moviesData, channelsData, coursesData] = await Promise.all([
        getHomepageBanners(),
        getHomepageMovies(),
        getHomepageChannels(),
        getHomepageCourses().catch(() => ({ courses: [] })) // Graceful fail
      ]);

      setBanners(bannersData || []);
      setMovieList(moviesData || []);
      setChannels(channelsData || []);
      setCourses(coursesData?.courses || []);
    } catch (error) {
      console.error('Error loading homepage data:', error);
    } finally {
      setLoading({ movies: false, channels: false, banners: false, courses: false });
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(() => {
    loadData(true);
  }, [loadData]);

  const rows = useMemo(() => ({
    popular: movieList.slice(0, 10),
  }), [movieList]);

  // Auto-advance banners 
  useEffect(() => {
    if (!banners || banners.length <= 1) return;
    const id = setInterval(() => {
      const next = (bannerIndex + 1) % banners.length;
      try {
        bannerRef.current?.scrollToOffset({ offset: width * next, animated: true });
        setBannerIndex(next);
      } catch (e) { }
    }, 5000);
    return () => clearInterval(id);
  }, [banners, bannerIndex, width]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <ScrollView
        style={[styles.container, { backgroundColor: theme.background }]}
        contentContainerStyle={{ paddingBottom: 24 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />
        }
      >

        {/* Banner carousel */}
        {loading.banners ? (
          <View style={[styles.heroLoading, { width: width - 32, marginHorizontal: 16 }]}>
            <Image
              source={require('../../../assets/loading.gif')}
              style={styles.loadingGifSmall}
              resizeMode="contain"
            />
            <Text style={[styles.loadingText, { color: theme.secondaryText }]}>Yangiliklar yuklanmoqda...</Text>
          </View>
        ) : banners.length > 0 ? (
          <View style={{ height: 210 }}>
            <FlatList
              ref={bannerRef}
              data={banners}
              keyExtractor={(i) => String(i.id)}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => {
                const idx = Math.round(e.nativeEvent.contentOffset.x / (width - 32));
                setBannerIndex(idx);
              }}
              renderItem={({ item }) => {
                const isAdvertisement = item.position === 'advertisement';
                return (
                  <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={() => {
                      if (item?.target_url) {
                        if (item.target_url.startsWith('http')) Linking.openURL(item.target_url);
                      }
                    }}
                  >
                    <ImageBackground
                      source={{ uri: item.image_mobile || item.image || `https://picsum.photos/seed/banner${item.id}/800/400` }}
                      style={[styles.hero, { width: width - 32, marginHorizontal: 16 }]}
                      imageStyle={{ borderRadius: 16 }}
                    >
                      <View style={styles.heroOverlay} />
                      <View style={styles.heroContent}>
                        <Text style={styles.heroKicker}>{isAdvertisement ? 'Reklama' : 'Tanlangan'}</Text>
                        <Text style={styles.heroTitle} numberOfLines={2}>{item.title || 'Banner sarlavhasi'}</Text>
                        {!!item.alt_text && <Text style={styles.heroDesc} numberOfLines={2}>{item.alt_text}</Text>}
                        <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
                          <View style={styles.primaryBtn}>
                            <Feather name={isAdvertisement ? "external-link" : "play"} color="#0b1220" size={16} />
                            <Text style={styles.primaryBtnText}>{isAdvertisement ? 'Batafsil' : 'Ko\'rish'}</Text>
                          </View>
                        </View>
                      </View>
                    </ImageBackground>
                  </TouchableOpacity>
                );
              }}
            />
            <View style={styles.dotsRow}>
              {banners.map((_, i) => (
                <View key={i} style={[styles.dot, i === bannerIndex && styles.dotActive]} />
              ))}
            </View>
          </View>
        ) : (
          <View style={[styles.heroLoading, { width: width - 32, marginHorizontal: 16, borderStyle: 'dotted', borderWidth: 1, borderColor: theme.border }]}>
            <Image
              source={require('../../../assets/loading.gif')}
              style={styles.loadingGifSmall}
              resizeMode="contain"
            />
            <Text style={{ color: theme.secondaryText }}>Hozircha bannerlar yo'q</Text>
          </View>
        )}

        {/* Mashhur kinolar */}
        <SectionHeader title="Mashhur kinolar" onPress={() => navigation.navigate('MainTabs', { screen: 'Movies' })} theme={theme} />
        {loading.movies ? (
          <View style={styles.loadingContainer}>
            <Text style={[styles.loadingText, { color: theme.secondaryText }]}>Kinolar yuklanmoqda...</Text>
          </View>
        ) : rows.popular.length > 0 ? (
          <FlatList
            data={rows.popular}
            keyExtractor={(i) => String(i.id)}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
            renderItem={({ item }) => <MovieCardHorizontal item={item} theme={theme} />}
            style={{ marginTop: 8 }}
          />
        ) : (
          <View style={styles.emptyContainer}>
            <Image source={require('../../../assets/loading.gif')} style={styles.loadingGif} resizeMode="contain" />
            <Text style={{ color: theme.secondaryText }}>Hozircha mashhur kinolar yo'q</Text>
          </View>
        )}


        {/* Top Kurslar - NEW SECTION */}
        <SectionHeader title="Top kurslar" onPress={() => navigation.navigate('MainTabs', { screen: 'Classroom' })} theme={theme} />
        {loading.courses ? (
          <View style={styles.loadingContainer}>
            <Text style={[styles.loadingText, { color: theme.secondaryText }]}>Kurslar yuklanmoqda...</Text>
          </View>
        ) : courses.length > 0 ? (
          <FlatList
            data={courses}
            keyExtractor={(i) => String(i.id)}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
            renderItem={({ item }) => <CourseCardHorizontal item={item} theme={theme} />}
            style={{ marginTop: 8 }}
          />
        ) : (
          <View style={styles.emptyContainer}>
            <Image source={require('../../../assets/loading.gif')} style={styles.loadingGif} resizeMode="contain" />
            <Text style={{ color: theme.secondaryText }}>Hozircha kurslar mavjud emas</Text>
          </View>
        )}


        {/* Top kanallar */}
        <SectionHeader title="Top kanallar" onPress={() => navigation.navigate('MainTabs', { screen: 'Channels' })} theme={theme} />
        {loading.channels ? (
          <View style={styles.loadingContainer}>
            <Text style={[styles.loadingText, { color: theme.secondaryText }]}>Kanallar yuklanmoqda...</Text>
          </View>
        ) : channels.length > 0 ? (
          <FlatList
            data={channels}
            keyExtractor={(i) => String(i.id)}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
            renderItem={({ item }) => <ChannelCardHorizontal item={item} theme={theme} />}
            style={{ marginTop: 8 }}
          />
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={{ color: theme.secondaryText }}>Hozircha top kanallar yo'q</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, paddingTop: Platform.OS === 'android' ? 30 : 0 },
  container: { flex: 1 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 12,
    paddingHorizontal: 14,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
  },
  searchBarText: { fontSize: 14 },

  sectionHeader: { marginTop: 24, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontWeight: '800', fontSize: 18 },
  gradBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  gradBtnText: { color: '#fff', fontWeight: '800', fontSize: 12 },

  // Banner styles
  hero: { height: 200, marginBottom: 8, borderRadius: 16, overflow: 'hidden', backgroundColor: '#111827' },
  heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.3)' },
  heroContent: { position: 'absolute', left: 16, right: 16, bottom: 16 },
  heroKicker: { color: '#93c5fd', fontWeight: '700', marginBottom: 4, fontSize: 12 },
  heroTitle: { color: '#ffffff', fontSize: 20, fontWeight: '800' },
  heroDesc: { color: '#d1d5db', marginTop: 4, fontSize: 13 },
  primaryBtn: { alignSelf: 'flex-start', backgroundColor: '#22c55e', flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  primaryBtnText: { color: '#0b1220', fontWeight: '800', fontSize: 14 },
  dotsRow: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#374151' },
  dotActive: { backgroundColor: '#22c55e', width: 15 },

  heroLoading: {
    height: 210,
    backgroundColor: '#111827',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  loadingGifSmall: {
    width: 120,
    height: 120,
  },

  // Tutorial card styles - YANGI DIZAYN (OLD, REMOVED)
  // tCard: {
  //   width: 280,
  //   height: 360,
  //   marginRight: 16,
  //   borderRadius: 16,
  //   overflow: 'hidden',
  //   elevation: 8,
  //   shadowColor: '#000',
  //   shadowOffset: { width: 0, height: 4 },
  //   shadowOpacity: 0.3,
  //   shadowRadius: 8,
  // },
  // tImg: {
  //   width: '100%',
  //   height: '100%',
  //   justifyContent: 'space-between',
  // },
  // gradientOverlay: {
  //   ...StyleSheet.absoluteFillObject,
  //   borderRadius: 16,
  // },
  // levelBadge: {
  //   position: 'absolute',
  //   top: 16,
  //   left: 16,
  //   backgroundColor: 'rgba(34, 197, 94, 0.9)',
  //   paddingHorizontal: 12,
  //   paddingVertical: 6,
  //   borderRadius: 20,
  // },
  // levelText: {
  //   color: '#ffffff',
  //   fontSize: 12,
  //   fontWeight: '700',
  // },
  // actionButton: {
  //   position: 'absolute',
  //   top: 16,
  //   right: 16,
  //   borderRadius: 20,
  //   overflow: 'hidden',
  // },
  // actionButtonGradient: {
  //   flexDirection: 'row',
  //   alignItems: 'center',
  //   paddingHorizontal: 12,
  //   paddingVertical: 8,
  // },
  // actionButtonText: {
  //   color: '#ffffff',
  //   fontSize: 11,
  //   fontWeight: '700',
  // },
  // bottomContent: {
  //   position: 'absolute',
  //   bottom: 16,
  //   left: 16,
  //   right: 16,
  // },
  // categoryRow: {
  //   flexDirection: 'row',
  //   alignItems: 'center',
  //   marginBottom: 8,
  // },
  // categoryDot: {
  //   width: 8,
  //   height: 8,
  //   borderRadius: 4,
  //   backgroundColor: '#22c55e',
  //   marginRight: 8,
  // },
  // categoryText: {
  //   color: '#a1a1aa',
  //   fontSize: 12,
  //   fontWeight: '600',
  //   textTransform: 'uppercase',
  // },
  // courseTitle: {
  //   color: '#ffffff',
  //   fontSize: 18,
  //   fontWeight: '800',
  //   marginBottom: 6,
  //   lineHeight: 24,
  // },
  // teacherText: {
  //   color: '#d4d4d8',
  //   fontSize: 13,
  //   fontWeight: '500',
  //   marginBottom: 12,
  // },
  // statsRow: {
  //   flexDirection: 'row',
  //   alignItems: 'center',
  //   justifyContent: 'space-between',
  //   backgroundColor: 'rgba(17, 24, 39, 0.8)',
  //   paddingHorizontal: 12,
  //   paddingVertical: 8,
  //   borderRadius: 12,
  // },
  // statItem: {
  //   flexDirection: 'row',
  //   alignItems: 'center',
  //   flex: 1,
  //   justifyContent: 'center',
  // },
  // statText: {
  //   color: '#ffffff',
  //   fontSize: 11,
  //   fontWeight: '600',
  //   marginLeft: 4,
  // },
  // statDivider: {
  //   width: 1,
  //   height: 12,
  //   backgroundColor: '#374151',
  //   marginHorizontal: 8,
  // },

  // Movie card
  movieCard: {
    width: 220,
    height: 320,
    marginRight: 16,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  moviePoster: {
    width: '100%',
    height: '100%',
    justifyContent: 'flex-end',
  },
  movieGradientOverlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  ratingBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 4,
  },
  ratingText: {
    color: '#facc15',
    fontSize: 11,
    fontWeight: '700',
  },
  qualityBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(34, 197, 94, 0.8)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
  },
  qualityText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  movieInfo: {
    padding: 12,
  },
  genreTag: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
    borderWidth: 1,
    borderColor: '#3b82f6',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    marginBottom: 4,
  },
  genreText: {
    color: '#3b82f6',
    fontSize: 9,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  movieTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 4,
    lineHeight: 18,
  },
  movieMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  movieYear: {
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: '600',
  },
  movieDuration: {
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: '600',
  },
  movieLanguage: {
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: '600',
  },
  metaDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#64748b',
    marginHorizontal: 6,
  },

  // Course card
  courseCard: {
    width: 260,
    marginRight: 16,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
  },
  courseThumb: {
    width: '100%',
    height: 140,
    resizeMode: 'cover',
  },
  courseBadgeContainer: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  courseBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  courseBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
  },
  priceBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  priceText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  courseInfoContainer: {
    padding: 12,
  },
  courseTitleText: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 12,
    height: 40, // Fixed height for consistent layout
  },
  // Loading/Empty
  loadingContainer: { height: 240, justifyContent: 'center', alignItems: 'center', marginVertical: 10 },
  loadingGif: { width: 100, height: 100 },
  loadingText: { marginTop: 12, fontSize: 14, fontWeight: '700', opacity: 0.9 },
  emptyCourses: { height: 120, justifyContent: 'center', alignItems: 'center' },
  emptyContainer: {
    height: 140,
    justifyContent: 'center',
    alignItems: 'center',
    width: Dimensions.get('window').width - 32,
    marginHorizontal: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.03)',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(0,0,0,0.1)',
    marginTop: 10,
  },
  courseStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  courseStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  courseStatText: {
    fontSize: 11,
    fontWeight: '600',
  },

  // Channel card
  chCard: {
    width: 280,
    height: 160,
    marginRight: 16,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  chBanner: {
    width: '100%',
    height: '100%',
    justifyContent: 'flex-end',
  },
  chGradientOverlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  chCategoryTag: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(34, 197, 94, 0.8)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  chCategoryText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  chInfoSection: {
    padding: 12,
  },
  chAvatarSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  chAvatarWrap: {
    position: 'relative',
  },
  chAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  chVerifiedBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: '#22c55e',
    width: 14,
    height: 14,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#ffffff',
  },
  chInfoWrap: {
    flex: 1,
  },
  chTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  chSlug: {
    color: '#94a3b8',
    fontSize: 11,
  },
  followButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  followButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 4,
  },
  followButtonText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  chStatsContainer: {
    marginTop: 8,
    flexDirection: 'row',
  },
  chStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  chStatText: {
    color: '#22c55e',
    fontSize: 12,
    fontWeight: '800',
  },
  chStatLabel: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '500',
  },
  chStatDivider: {
    width: 1,
    height: 16,
    backgroundColor: '#374151',
    marginHorizontal: 16,
  },
  chCategoryTag: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(34, 197, 94, 0.2)',
    borderWidth: 1,
    borderColor: '#22c55e',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    margin: 10,
  },
  chCategoryText: {
    color: '#22c55e',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});