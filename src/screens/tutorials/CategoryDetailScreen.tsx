// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ImageBackground, TextInput, SafeAreaView, Animated, RefreshControl, Image } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import Feather from 'react-native-vector-icons/Feather';
import LinearGradient from 'react-native-linear-gradient';
import { getCoursesByCategory } from '../../services/apiCourses';
import { useTheme } from '../../context/ThemeContext';

export default function CategoryDetailScreen() {
  const { theme } = useTheme();
  const route = useRoute();
  const navigation = useNavigation();
  const { category } = route.params || {};
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [nextUrl, setNextUrl] = useState(null);
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState('all');
  const [scrollY] = useState(new Animated.Value(0));

  const [refreshing, setRefreshing] = useState(false);

  const loadData = async (isRefresh = false) => {
    if (!category?.slug) return;
    try {
      if (!isRefresh) setLoading(true);
      else setRefreshing(true);
      const data = await getCoursesByCategory({ categorySlug: category.slug });
      setCourses(data.results || []);
      setNextUrl(data.next);
    } catch (error) {
      console.error('Error loading courses:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [category?.slug]);

  const stats = useMemo(() => ({
    count: courses.length,
    students: courses.reduce((s, c) => s + (c.students_count || 0), 0),
    hours: courses.reduce((s, c) => s + (c.total_duration_minutes || 0), 0) / 60,
  }), [courses]);

  const levels = ['all', 'beginner', 'intermediate', 'advanced'];
  const levelLabels = {
    all: 'Barchasi',
    beginner: 'Boshlang\'ich',
    intermediate: 'O\'rta',
    advanced: 'Yuqori'
  };

  const filtered = useMemo(() => courses.filter(c => {
    const q = !query || c.title.toLowerCase().includes(query.toLowerCase());
    const lv = level === 'all' || c.level === level;
    return q && lv;
  }), [courses, query, level]);

  // Animated header opacity
  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 100],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      {/* Animated Header */}
      <Animated.View style={[styles.animatedHeader, { opacity: headerOpacity }]}>
        <TouchableOpacity style={styles.headerBackButton} onPress={() => navigation.goBack()}>
          <Feather name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{category?.name || 'Kategoriya'}</Text>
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

            {/* Header card */}
            <View style={[styles.headerCard, { width: '100%', backgroundColor: theme.cardBackground, padding: 0, paddingTop: 0, overflow: 'hidden' }]}>
              <ImageBackground
                source={{ uri: category?.category_banner || category?.category_img }}
                style={{ width: '100%', padding: 16, paddingTop: 60 }}
                resizeMode="cover"
              >
                {/* Dark Overlay for readability */}
                <View style={{ ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.6)' }} />

                {/* Back Button in Header */}
                <View style={styles.headerBackButtonContainer} >
                  <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => navigation.goBack()}
                  >
                    <View style={styles.backButtonInner}>
                      <Feather name="arrow-left" size={22} color="#fff" />
                    </View>
                  </TouchableOpacity>

                  <Text style={[styles.catTitle, { color: '#fff' }]}>{category?.name}</Text>
                </View>
                <Text style={[styles.catSubtitle, { color: '#e2e8f0', zIndex: 1 }]}>Zamonaviy {category?.name?.toLowerCase()} tillari va texnologiyalar</Text>
                <View style={[styles.headerStats, { zIndex: 1 }]}>
                  <View style={[styles.headerPill, { backgroundColor: 'rgba(6, 95, 70, 0.8)' }]}><Text style={styles.headerPillText}>{stats.count} ta kurs</Text></View>
                  <View style={[styles.headerPill, { backgroundColor: 'rgba(6, 95, 70, 0.8)' }]}><Text style={styles.headerPillText}>{stats.students.toLocaleString()} o'quvchi</Text></View>
                </View>
              </ImageBackground>
            </View>

            {/* Level chips */}
            <View style={styles.levelsRow}>
              {levels.map(l => (
                <TouchableOpacity key={l} style={[styles.levelChip, { backgroundColor: theme.cardBackgroundTransparent, borderColor: theme.border }, level === l && { backgroundColor: theme.primary, borderColor: theme.primary }]} onPress={() => setLevel(l)}>
                  <Text style={[styles.levelText, { color: theme.text }, level === l && { color: theme.background }]}>
                    {levelLabels[l]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Search */}
            <View style={[styles.searchBox, { backgroundColor: theme.inputBackground, borderColor: theme.inputBorder }]}>
              <Feather name="search" color={theme.placeholderText} size={16} />
              <TextInput
                placeholder="Kurs qidirish..."
                placeholderTextColor={theme.placeholderText}
                style={[styles.searchInput, { color: theme.inputText }]}
                value={query}
                onChangeText={setQuery}
              />
            </View>
          </>
        )}
        data={filtered}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.loadingContainer}>
              <Image source={require('../../../assets/loading.gif')} style={styles.loadingGif} resizeMode="contain" />
              <Text style={[styles.loadingText, { color: theme.secondaryText }]}>Kurslar yuklanmoqda...</Text>
            </View>
          ) : (
            <View style={styles.loadingContainer}>
              <Text style={{ color: theme.secondaryText }}>Kurslar topilmadi</Text>
            </View>
          )
        }
        keyExtractor={(i) => i.id.toString()}
        contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 24 }}
        renderItem={({ item }) => (
          <TouchableOpacity activeOpacity={0.85} onPress={() => navigation.navigate('CourseDetail', { courseSlug: item.slug })} style={[styles.courseCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
            <ImageBackground source={{ uri: item.thumbnail || item.cover }} style={styles.courseImg} imageStyle={{ borderTopLeftRadius: 16, borderTopRightRadius: 16 }}>
              {/* badges */}
              <View style={styles.badgesRow}>
                {item.is_new && <View style={[styles.badge, { backgroundColor: '#22c55e' }]}><Text style={styles.badgeText}>Yangi</Text></View>}
                {item.is_bestseller && <View style={[styles.badge, { backgroundColor: '#0ea5e9' }]}><Text style={styles.badgeText}>Bestseller</Text></View>}
                {item.is_serial && <View style={[styles.badge, { backgroundColor: '#8b5cf6' }]}><Text style={styles.badgeText}>Serial</Text></View>}
              </View>
              <View style={styles.cornerMeta}><Feather name="clock" color="#fff" size={12} /><Text style={styles.cornerMetaText}>{Math.round((item.total_duration_minutes || 0) / 60)} soat</Text></View>
            </ImageBackground>

            {/* meta */}
            <View style={styles.courseMeta}>
              <View style={styles.teacherRow}>
                <Feather name="user" size={14} color={theme.primary} />
                <TouchableOpacity>
                  <Text style={[styles.teacherName, { color: theme.primary }]}>{item.channel_info?.title || 'O\'qituvchi'}</Text>
                </TouchableOpacity>
              </View>
              <Text style={[styles.courseTitle, { color: theme.text }]}>{item.title}</Text>
              <Text style={[styles.courseDesc, { color: theme.secondaryText }]}> {item?.description
                ? item.description.length > 100
                  ? item.description.slice(0, 100) + '...'
                  : item.description
                : 'Tavsif mavjud emas'}</Text>

              <View style={styles.kpisRow}>
                <Text style={[styles.kpi, { color: theme.secondaryText }]}><Feather name="layers" size={12} color="#facc15" /> {item.lessons_count || 0} dars</Text>
                {item.certificate_available && <Text style={[styles.kpi, { color: theme.secondaryText }]}><Feather name="award" size={12} color="#22c55e" /> Sertifikat</Text>}
                <Text style={[styles.kpi, { color: theme.secondaryText }]}><Feather name="star" size={12} color="#facc15" /> {item.rating_avg || '0.0'} ({item.rating_count || 0})</Text>
              </View>

              <View style={styles.priceRow}>
                <Text style={[styles.price, { color: theme.text }]}>{item.is_free ? 'Bepul' : item.price ? `${item.price} FixCoin` : 'Narx ko\'rsatilmagan'}</Text>
                <TouchableOpacity style={styles.buyBtn}>
                  <LinearGradient colors={["#22c55e", "#16a34a"]} style={styles.buyBtnGrad}>
                    <Text style={styles.buyBtnText}>Sotib olish</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0b1220' },

  headerBackButtonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'start',
    gap: 8,
  },
  // Back Button in Header Card
  backButton: {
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
  headerCard: { margin: 16, backgroundColor: '#052e2b', borderColor: '#064e3b', borderWidth: 1, borderRadius: 16, padding: 16, paddingTop: 60 },
  catTitle: { color: '#a7f3d0', fontWeight: '900', fontSize: 24 },
  catSubtitle: { color: '#99f6e4', marginTop: 6 },
  headerStats: { flexDirection: 'row', gap: 10, marginTop: 12 },
  headerPill: { backgroundColor: '#065f46', borderColor: '#10b981', borderWidth: 1, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  headerPillText: { color: '#d1fae5', fontWeight: '800' },

  levelsRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginTop: 4 },
  levelChip: { borderWidth: 1, borderColor: '#1f2937', backgroundColor: '#0f172a', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  levelChipActive: { backgroundColor: '#1d4ed8', borderColor: '#3b82f6' },
  levelText: { color: '#cbd5e1', fontWeight: '700' },
  levelTextActive: { color: '#e5e7eb' },

  searchBox: { marginHorizontal: 16, marginTop: 10, backgroundColor: '#0f172a', borderWidth: 1, borderColor: '#1f2937', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchInput: { flex: 1, color: '#e5e7eb' },

  courseCard: { backgroundColor: '#111827', borderColor: '#1f2937', borderWidth: 1, borderRadius: 16 },
  courseImg: { width: '100%', height: 160 },
  badgesRow: { position: 'absolute', left: 10, top: 10, flexDirection: 'row', gap: 6 },
  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  badgeText: { color: '#ffffff', fontWeight: '800', fontSize: 10 },
  cornerMeta: { position: 'absolute', right: 10, top: 10, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 8, paddingVertical: 6, borderRadius: 8 },
  cornerMetaText: { color: '#fff', fontWeight: '700', fontSize: 10 },

  courseMeta: { padding: 12 },
  teacherRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  teacherName: { color: '#60a5fa', fontWeight: '800' },
  courseTitle: { color: '#e5e7eb', fontWeight: '900', fontSize: 16, marginTop: 6 },
  courseDesc: { color: '#94a3b8', marginTop: 6 },

  kpisRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10 },
  kpi: { color: '#cbd5e1', fontWeight: '700', fontSize: 12 },

  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  price: { color: '#fef08a', fontWeight: '900', fontSize: 16 },
  buyBtn: { borderRadius: 10, overflow: 'hidden' },
  buyBtnGrad: { paddingHorizontal: 16, paddingVertical: 10 },
  buyBtnText: { color: '#fff', fontWeight: '800' },
  loadingContainer: { minHeight: 400, justifyContent: 'center', alignItems: 'center' },
  loadingGif: { width: 100, height: 100 },
  loadingText: { marginTop: 12, fontSize: 14, fontWeight: '700', opacity: 0.9 },
});
