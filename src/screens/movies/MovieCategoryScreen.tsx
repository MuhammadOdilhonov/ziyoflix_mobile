// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, SafeAreaView, TextInput, TouchableOpacity, Image, ActivityIndicator, Alert, RefreshControl, Animated } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Feather from '@expo/vector-icons/Feather';
import { LinearGradient } from 'expo-linear-gradient';
import { getCategoryDetail, getMoviesByCategory } from '../../services/apiMovies';
import { useTheme } from '../../context/ThemeContext';

export default function MovieCategoryScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation();
  const route = useRoute();
  const { categorySlug, title = 'Barchasi' } = route.params || {};

  const [movies, setMovies] = useState([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [scrollY] = useState(new Animated.Value(0));

  useEffect(() => {
    if (categorySlug) {
      loadCategoryData();
    }
  }, [categorySlug]);

  const loadCategoryData = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
        setPage(1);
      } else {
        setLoading(true);
      }

      // Load category details
      const categoryResult = await getCategoryDetail(categorySlug);
      if (categoryResult.success) {
        setCategory(categoryResult.data);
      }

      // Load movies for this category
      const moviesResult = await getMoviesByCategory(categorySlug, 1, 20);
      if (moviesResult.success) {
        const uniqueMovies = moviesResult.data.results.filter((movie, index, self) =>
          index === self.findIndex(m => m.id === movie.id)
        );
        setMovies(uniqueMovies);
        setHasMore(!!moviesResult.data.next);
        setPage(2);
      } else {
        Alert.alert('Xatolik', moviesResult.error || 'Kinolarni yuklashda xatolik yuz berdi');
      }
    } catch (error) {
      console.error('Error loading category data:', error);
      Alert.alert('Xatolik', 'Ma\'lumotlarni yuklashda xatolik yuz berdi');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadMoreMovies = async () => {
    if (loadingMore || !hasMore) return;

    try {
      setLoadingMore(true);
      const result = await getMoviesByCategory(categorySlug, page, 20);

      if (result.success) {
        const newMovies = result.data.results.filter(newMovie =>
          !movies.some(existingMovie => existingMovie.id === newMovie.id)
        );
        setMovies(prev => [...prev, ...newMovies]);
        setHasMore(!!result.data.next);
        setPage(prev => prev + 1);
      }
    } catch (error) {
      console.error('Error loading more movies:', error);
    } finally {
      setLoadingMore(false);
    }
  };

  const onRefresh = () => {
    loadCategoryData(true);
  };

  const listed = useMemo(() => {
    let base = movies;
    if (query) {
      const q = query.toLowerCase();
      base = base.filter(m => (m.title || '').toLowerCase().includes(q));
    }
    return base;
  }, [movies, query]);

  const countPill = `${listed.length} ta kontent`;

  // Animated header opacity
  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 100],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const renderCard = ({ item }) => (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
      onPress={() => navigation.navigate('MovieDetails', { movieSlug: item.slug })}
      activeOpacity={0.8}
    >
      <View style={[styles.cover, { overflow: 'hidden', borderTopLeftRadius: 16, borderTopRightRadius: 16 }]}>
        <Image source={{ uri: item.poster || `https://picsum.photos/seed/${item.id}/900/600` }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
        {/* Ribbon */}
        <View style={[styles.ribbon, { backgroundColor: item.type === 'serial' ? '#2563eb' : '#16a34a' }]}>
          <Text style={styles.ribbonText}>{item.type === 'serial' ? 'Serial' : 'Movie'}</Text>
        </View>
        {/* Corner badge */}
        <View style={styles.cornerMeta}><Feather name="clock" size={12} color="#fff" /><Text style={styles.cornerMetaText}>{item.duration ? `${item.duration} min` : '1h 40m'}</Text></View>
        {/* Serial season/ep demo badge */}
        {item.type === 'serial' && (
          <View style={styles.serialBadge}><Text style={styles.serialBadgeText}>{item.max_season} fasl • {item.files_count} qism</Text></View>
        )}
      </View>

      <View style={styles.body}>
        <Text style={[styles.title, { color: theme.text }]}>{item.title}</Text>
        <View style={styles.metaRow}>
          <Text style={[styles.metaDim, { color: theme.secondaryText }]}>{item.release_date || '2025-09-13'}</Text>
          <View style={styles.dot} />
          <View style={styles.rateBadge}><Feather name="star" size={12} color="#facc15" /><Text style={styles.rateBadgeText}>{(item.average_rating || 0).toFixed(1)}</Text></View>
        </View>
        <Text style={[styles.desc, { color: theme.secondaryText }]}>{item.description || 'Tavsif mavjud emas'}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      {/* Animated Header */}
      <Animated.View style={[styles.animatedHeader, { opacity: headerOpacity }]}>
        <TouchableOpacity style={styles.headerBackButton} onPress={() => navigation.goBack()}>
          <Feather name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{category?.name || title}</Text>
        <View style={styles.headerSpacer} />
      </Animated.View>

      <Animated.FlatList
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
        scrollEventThrottle={16}
        ListHeaderComponent={(
          <>

            {/* Category banner */}
            <View style={styles.bannerWrap}>
              <View style={styles.banner}>
                <Image
                  source={{ uri: category?.category_banner || category?.category_img || 'https://i.pinimg.com/originals/95/b3/83/95b38399261f5ce3fc4159fc27767118.gif' }}
                  style={[StyleSheet.absoluteFillObject, { borderRadius: 16 }]}
                  resizeMode="cover"
                />
                <View style={styles.bannerOverlay} />
                
                {/* Back Button in Banner */}
                <TouchableOpacity
                  style={styles.backButton}
                  onPress={() => navigation.goBack()}
                >
                  <View style={styles.backButtonInner}>
                    <Feather name="arrow-left" size={22} color="#fff" />
                  </View>
                </TouchableOpacity>

                <View style={styles.bannerBody}>
                  <Text style={styles.heroTitle}>{category?.name || title}</Text>
                  <Text style={styles.heroDesc}>
                    {category?.description
                      ? category.description.length > 100
                        ? category.description.slice(0, 100) + '...'
                        : category.description
                      : 'Tavsif mavjud emas'}
                  </Text>

                  <View style={styles.pillsRow}>
                    <View style={[styles.pill, { backgroundColor: theme.cardBackgroundTransparent, borderColor: theme.border }]}><Text style={[styles.pillText, { color: theme.text }]}>{countPill}</Text></View>
                  </View>
                </View>
              </View>
            </View>

            <View style={styles.searchWrap}>
              <View style={[styles.searchBox, { backgroundColor: theme.inputBackground, borderColor: theme.inputBorder }]}>
                <Feather name="search" color={theme.placeholderText} size={16} />
                <TextInput
                  placeholder={`${category?.name || title} ichida qidirish...`}
                  placeholderTextColor={theme.placeholderText}
                  style={[styles.searchInput, { color: theme.inputText }]}
                  value={query}
                  onChangeText={setQuery}
                />
              </View>
            </View>
          </>
        )}
        data={listed}
        keyExtractor={(item, index) => `${item.id}-${item.slug}-${index}`}
        contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 24 }}
        renderItem={renderCard}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[theme.primary]}
            tintColor={theme.primary}
          />
        }
        onEndReached={loadMoreMovies}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={
          loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={theme.primary} />
              <Text style={[styles.loadingText, { color: theme.secondaryText }]}>Kinolar yuklanmoqda...</Text>
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Feather name="film" size={48} color={theme.secondaryText} />
              <Text style={[styles.emptyText, { color: theme.secondaryText }]}>Bu kategoriyada kinolar topilmadi</Text>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0b1220' },
  
  // Back Button in Banner
  backButton: {
    position: 'absolute',
    top: 16,
    left: 16,
    zIndex: 10,
    width: 44,
    height: 44,
  },
  backButtonInner: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },

  // Animated Header
  animatedHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 100,
    backgroundColor: 'rgba(11, 18, 32, 0.95)',
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingBottom: 12,
    paddingHorizontal: 16,
    zIndex: 999,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerBackButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
    color: '#fff',
  },
  headerSpacer: {
    width: 40,
  },
  hero: { margin: 16, borderRadius: 16, overflow: 'hidden' },
  heroGrad: { padding: 16 },
  heroTitle: { color: '#e5e7eb', fontWeight: '900', fontSize: 28, textTransform: 'lowercase' },
  heroDesc: { color: 'rgb(233, 233, 233)', marginTop: 4 },
  pillsRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  pill: { backgroundColor: '#0f172a', borderColor: '#1f2937', borderWidth: 1, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  pillText: { color: '#cbd5e1', fontWeight: '800' },

  bannerWrap: { marginBottom: 16, marginTop: 16, borderRadius: 16, overflow: 'hidden' },
  banner: { width: '100%', height: 220 },
  bannerOverlay: { position: 'absolute', left: 0, right: 0, bottom: 0, top: 0, backgroundColor: 'rgba(0,0,0,0.4)', borderRadius: 16 },
  bannerBody: { position: 'absolute', left: 16, right: 16, bottom: 16 },

  searchWrap: { paddingHorizontal: 16 },
  searchBox: { backgroundColor: '#0f172a', borderWidth: 1, borderColor: '#1f2937', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchInput: { flex: 1, color: '#e5e7eb' },

  card: { backgroundColor: '#111827', borderColor: '#1f2937', borderWidth: 1, borderRadius: 16, overflow: 'hidden' },
  cover: { width: '100%', height: 300 },
  ribbon: { position: 'absolute', top: 10, left: 10, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  ribbonText: { color: '#fff', fontWeight: '800', fontSize: 10, textTransform: 'uppercase' },
  serialBadge: { position: 'absolute', left: 10, bottom: 10, backgroundColor: 'rgba(37,99,235,0.9)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  serialBadgeText: { color: '#fff', fontWeight: '800', fontSize: 10 },
  cornerMeta: { position: 'absolute', right: 10, top: 10, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 4 },
  cornerMetaText: { color: '#fff', fontWeight: '700', fontSize: 10 },

  body: { padding: 12 },
  title: { color: '#e5e7eb', fontWeight: '900', fontSize: 16 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  metaDim: { color: '#94a3b8', fontSize: 12 },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#475569' },
  rateBadge: { backgroundColor: 'rgba(250, 204, 21, 0.15)', borderColor: '#facc15', borderWidth: 1, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, flexDirection: 'row', alignItems: 'center', gap: 4 },
  rateBadgeText: { color: '#facc15', fontSize: 12, fontWeight: '800' },
  desc: { color: '#94a3b8', marginTop: 6 },

  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 50 },
  loadingText: { marginTop: 16, fontSize: 16, fontWeight: '600' },

  loadingMore: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 20, gap: 8 },
  loadingMoreText: { fontSize: 14, fontWeight: '600' },

  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 50 },
  emptyText: { marginTop: 16, fontSize: 16, fontWeight: '600', textAlign: 'center' },
});
