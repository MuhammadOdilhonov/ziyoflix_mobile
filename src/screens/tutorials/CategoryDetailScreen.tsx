import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image as ExpoImage } from 'expo-image';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { getCoursesByCategory } from '../../services/apiCourses';
import { useTheme } from '../../context/ThemeContext';
import { BaseUrlReels } from '../../services/apiService';

function resolveImg(url?: string | null): string | undefined {
  if (!url) return undefined;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${BaseUrlReels}${url.startsWith('/') ? '' : '/'}${url}`;
}

export default function CategoryDetailScreen({ navigation, route }: any) {
  const { theme } = useTheme();
  const { category } = route.params || {};

  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [nextUrl, setNextUrl] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState('all');

  const loadData = async (isRefresh = false) => {
    if (!category?.slug) {
      setLoading(false);
      return;
    }
    try {
      if (!isRefresh) setLoading(true);
      else setRefreshing(true);
      const data = await getCoursesByCategory({ categorySlug: category.slug });
      setCourses(data.results || []);
      setNextUrl(data.next || null);
    } catch (e) {
      console.warn('Error loading courses:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [category?.slug]);

  const loadMore = async () => {
    if (!nextUrl || loading) return;
    try {
      const data = await getCoursesByCategory({ next: nextUrl });
      setCourses((prev) => [...prev, ...(data.results || [])]);
      setNextUrl(data.next || null);
    } catch (e) {
      console.warn('Error loading more category courses:', e);
    }
  };

  const stats = useMemo(
    () => ({
      totalCourses: courses.length || category?.courses_count || 0,
      totalStudents: courses.reduce((sum, c) => sum + (c.students_count || 0), 0),
    }),
    [courses, category],
  );

  const levels = ['all', 'beginner', 'intermediate', 'advanced'];
  const levelLabels: Record<string, string> = {
    all: 'Barchasi',
    beginner: "Boshlang'ich",
    intermediate: "O'rta",
    advanced: 'Yuqori',
  };

  const filtered = useMemo(() => {
    return courses.filter((c) => {
      const q = !query || String(c.title || '').toLowerCase().includes(query.toLowerCase());
      const lv = level === 'all' || c.level === level;
      return q && lv;
    });
  }, [courses, query, level]);

  const bannerUri = resolveImg(category?.category_banner || category?.category_img);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      {/* Clean Top Bar above Banner */}
      <View style={[styles.topBar, { borderBottomColor: theme.border }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.backBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
        >
          <Feather name="arrow-left" size={20} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.topBarTitle, { color: theme.text }]} numberOfLines={1}>
          {category?.title || 'Kategoriya'}
        </Text>
        <View style={[styles.countPill, { backgroundColor: 'rgba(16, 185, 129, 0.14)' }]}>
          <Text style={[styles.countPillText, { color: theme.primary }]}>
            {stats.totalCourses} ta
          </Text>
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item, idx) => String(item.id || item.slug || idx)}
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
        ListHeaderComponent={
          <View>
            {/* Clean Two-Part Category Header Card: Top Cover Image/GIF + Spacious Readable Info Body Below */}
            <View style={[styles.heroCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
              <View style={styles.heroMediaWrap}>
                {bannerUri ? (
                  <ExpoImage
                    source={{ uri: bannerUri }}
                    style={styles.heroImg}
                    contentFit="cover"
                    autoplay
                  />
                ) : (
                  <LinearGradient
                    colors={['#065f46', '#0f172a']}
                    style={styles.heroImg}
                  />
                )}
                <LinearGradient
                  colors={['transparent', 'rgba(2, 6, 23, 0.45)']}
                  style={StyleSheet.absoluteFill}
                />
              </View>

              <View style={styles.heroInfoBody}>
                <Text style={[styles.heroTitle, { color: theme.text }]}>
                  {category?.title || 'Kategoriya'}
                </Text>
                {Boolean(category?.description) && (
                  <Text style={[styles.heroDesc, { color: theme.secondaryText }]}>
                    {category.description}
                  </Text>
                )}
                <View style={styles.heroStats}>
                  <View style={[styles.statChip, { backgroundColor: theme.background, borderColor: theme.border }]}>
                    <Feather name="book-open" size={13} color="#10b981" />
                    <Text style={[styles.statChipText, { color: theme.text }]}>
                      {stats.totalCourses} ta kurs
                    </Text>
                  </View>
                  <View style={[styles.statChip, { backgroundColor: theme.background, borderColor: theme.border }]}>
                    <Feather name="users" size={13} color="#38bdf8" />
                    <Text style={[styles.statChipText, { color: theme.text }]}>
                      {stats.totalStudents} o'quvchi
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Level Filter Chips */}
            <View style={styles.levelsRow}>
              {levels.map((l) => (
                <TouchableOpacity
                  key={l}
                  style={[
                    styles.levelChip,
                    { backgroundColor: theme.cardBackground, borderColor: theme.border },
                    level === l && { backgroundColor: theme.primary, borderColor: theme.primary },
                  ]}
                  onPress={() => setLevel(l)}
                >
                  <Text
                    style={[
                      styles.levelText,
                      { color: theme.secondaryText },
                      level === l && { color: '#ffffff' },
                    ]}
                  >
                    {levelLabels[l]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Search Box */}
            <View
              style={[
                styles.searchBox,
                { backgroundColor: theme.inputBackground, borderColor: theme.border },
              ]}
            >
              <Feather name="search" color={theme.placeholderText} size={17} />
              <TextInput
                placeholder="Kurs qidirish..."
                placeholderTextColor={theme.placeholderText}
                style={[styles.searchInput, { color: theme.inputText }]}
                value={query}
                onChangeText={setQuery}
              />
              {query.length > 0 && (
                <TouchableOpacity onPress={() => setQuery('')}>
                  <Feather name="x-circle" size={16} color={theme.secondaryText} />
                </TouchableOpacity>
              )}
            </View>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.emptyWrap}>
              <ActivityIndicator size="large" color={theme.primary} />
              <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
                Kurslar yuklanmoqda...
              </Text>
            </View>
          ) : (
            <View style={styles.emptyWrap}>
              <Feather name="book" size={34} color={theme.secondaryText} />
              <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
                Kurslar topilmadi
              </Text>
            </View>
          )
        }
        renderItem={({ item }) => {
          const thumbUri = resolveImg(item.thumbnail || item.cover);
          const isPurchased = Boolean(item.is_purchased);
          const commentsCount =
            item.comments_count ?? item.reviews_count ?? item.rating_count ?? 0;

          return (
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={() => navigation.navigate('CourseDetail', { courseSlug: item.slug })}
              style={[
                styles.courseCard,
                {
                  backgroundColor: theme.cardBackground,
                  borderColor: isPurchased ? 'rgba(16, 185, 129, 0.5)' : theme.border,
                },
              ]}
            >
              <View style={styles.thumbWrapper}>
                {thumbUri ? (
                  <ExpoImage
                    source={{ uri: thumbUri }}
                    style={styles.courseImg}
                    contentFit="cover"
                    autoplay
                  />
                ) : (
                  <View style={[styles.courseImg, { backgroundColor: '#0f172a' }]} />
                )}

                <LinearGradient
                  colors={['rgba(2, 6, 23, 0.2)', 'rgba(2, 6, 23, 0.55)']}
                  style={styles.thumbOverlay}
                >
                  <View style={styles.badgeRowTop}>
                    <View style={styles.typePill}>
                      <Text style={styles.typePillText}>
                        {item.purchase_scope === 'course' ? "To'liq kurs" : 'Serial'}
                      </Text>
                    </View>

                    {isPurchased ? (
                      <View style={styles.purchasedBadge}>
                        <Ionicons name="checkmark-circle" size={13} color="#fff" />
                        <Text style={styles.purchasedText}>Sotib olingan</Text>
                      </View>
                    ) : (
                      <View style={styles.durationBadge}>
                        <Feather name="clock" size={11} color="#fff" />
                        <Text style={styles.durationText}>{item.total_hours || 0} soat</Text>
                      </View>
                    )}
                  </View>
                </LinearGradient>
              </View>

              <View style={styles.cardBody}>
                <View style={styles.teacherRow}>
                  <Feather name="user" size={13} color={theme.primary} />
                  <Text style={[styles.teacherName, { color: theme.primary }]} numberOfLines={1}>
                    {item.channel_info?.title || "O'qituvchi"}
                  </Text>
                </View>

                <Text style={[styles.courseTitle, { color: theme.text }]} numberOfLines={2}>
                  {item.title}
                </Text>

                {Boolean(item.description) && (
                  <Text style={[styles.courseDesc, { color: theme.secondaryText }]} numberOfLines={2}>
                    {item.description}
                  </Text>
                )}

                <View style={styles.kpiRow}>
                  <View style={styles.kpiItem}>
                    <Feather name="layers" size={12} color="#facc15" />
                    <Text style={[styles.kpiText, { color: theme.secondaryText }]}>
                      {item.videos_count ?? item.lessons_count ?? 0} dars
                    </Text>
                  </View>

                  <View style={styles.kpiItem}>
                    <Feather name="message-circle" size={12} color="#38bdf8" />
                    <Text style={[styles.kpiText, { color: theme.secondaryText }]}>
                      {commentsCount} sharh
                    </Text>
                  </View>

                  <View style={styles.kpiItem}>
                    <Feather name="star" size={12} color="#facc15" />
                    <Text style={[styles.kpiText, { color: theme.secondaryText }]}>
                      {Number(item.rating_avg || 0).toFixed(1)}
                    </Text>
                  </View>

                  {Boolean(item.certificate_available ?? item.has_certificate) && (
                    <View style={styles.kpiItem}>
                      <Feather name="award" size={12} color="#22c55e" />
                      <Text style={[styles.kpiText, { color: '#22c55e' }]}>Sertifikat</Text>
                    </View>
                  )}
                </View>

                <View style={[styles.cardFooter, { borderTopColor: theme.border }]}>
                  <View>
                    {isPurchased ? (
                      <View style={styles.purchasedPricePill}>
                        <Feather name="unlock" size={13} color="#10b981" />
                        <Text style={styles.purchasedPriceText}>Sotib olingan</Text>
                      </View>
                    ) : (
                      <Text style={[styles.priceText, { color: theme.text }]}>
                        {item.is_free
                          ? 'Bepul'
                          : item.price
                            ? `${item.price} FixCoin`
                            : "Narx ko'rsatilmagan"}
                      </Text>
                    )}
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.ctaBtn,
                      { backgroundColor: isPurchased ? '#10b981' : theme.primary },
                    ]}
                    onPress={() => navigation.navigate('CourseDetail', { courseSlug: item.slug })}
                  >
                    <Feather name={isPurchased ? 'play-circle' : 'arrow-right'} size={15} color="#fff" />
                    <Text style={styles.ctaBtnText}>
                      {isPurchased ? 'Davom ettirish' : 'Batafsil'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: { flex: 1, fontSize: 17, fontWeight: '700' },
  countPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  countPillText: { fontSize: 12, fontWeight: '800' },
  listContent: { paddingBottom: 32 },
  heroCard: {
    marginHorizontal: 16,
    marginTop: 14,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  heroMediaWrap: {
    width: '100%',
    height: 160,
    position: 'relative',
    backgroundColor: '#0f172a',
  },
  heroImg: {
    width: '100%',
    height: '100%',
  },
  heroInfoBody: {
    padding: 16,
    gap: 8,
  },
  heroTitle: {
    fontSize: 21,
    fontWeight: '900',
  },
  heroDesc: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  heroStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  statChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  statChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  levelsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    marginTop: 14,
  },
  levelChip: {
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
  },
  levelText: { fontSize: 12.5, fontWeight: '700' },
  searchBox: {
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 6,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, padding: 0 },
  emptyWrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: 56, gap: 10 },
  emptyText: { fontSize: 14, fontWeight: '600' },
  courseCard: {
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  thumbWrapper: {
    backgroundColor: '#0f172a',
    position: 'relative',
    height: 182,
    width: '100%',
  },
  courseImg: { width: '100%', height: '100%' },
  thumbOverlay: { ...StyleSheet.absoluteFill, padding: 12, justifyContent: 'space-between' },
  badgeRowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  typePill: { backgroundColor: 'rgba(139, 92, 246, 0.92)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  typePillText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  purchasedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(16, 185, 129, 0.95)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  purchasedText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  durationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  durationText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  cardBody: { padding: 14 },
  teacherRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 6 },
  teacherName: { fontSize: 12.5, fontWeight: '700', flex: 1 },
  courseTitle: { fontSize: 17, fontWeight: '800', lineHeight: 22 },
  courseDesc: { fontSize: 13, lineHeight: 18, marginTop: 5 },
  kpiRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 12 },
  kpiItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  kpiText: { fontSize: 12, fontWeight: '600' },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  purchasedPricePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  purchasedPriceText: { color: '#10b981', fontSize: 13, fontWeight: '800' },
  priceText: { fontSize: 15.5, fontWeight: '800' },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 11,
  },
  ctaBtnText: { color: '#ffffff', fontSize: 13, fontWeight: '700' },
});
