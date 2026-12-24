// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, RefreshControl, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image as ExpoImage } from 'expo-image';
import Feather from '@expo/vector-icons/Feather';
import { LinearGradient } from 'expo-linear-gradient';
import { getCourseCategories } from '../../services/apiCourses';
import SmartMediaImage from '../../components/common/SmartMediaImage';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export default function TutorialsScreen() {
  const { theme } = useTheme();
  const { t, language } = useLanguage();
  const { width } = useWindowDimensions();
  const cardWidth = Math.max(240, width - 32);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const navigation = useNavigation();

  const [refreshing, setRefreshing] = useState(false);

  const loadData = async (isRefresh = false) => {
    try {
      if (!isRefresh) setLoading(true);
      else setRefreshing(true);
      const categoriesData = await getCourseCategories();
      setCategories(categoriesData);
    } catch (error) {
      console.warn('Error loading categories:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [language]);

  const catSummaries = useMemo(() => {
    return categories.map(c => ({
      ...c,
      count: c.course_count || 0,
      hours: 0 // Will be calculated from actual course data if needed
    }));
  }, [categories]);

  const filtered = useMemo(() =>
    catSummaries.filter(c => !query || c.name.toLowerCase().includes(query.toLowerCase())),
    [catSummaries, query]);

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.safe, { backgroundColor: theme.background }]}>
      <FlatList
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
        ListHeaderComponent={(
          <View style={styles.headerWrap}>
            <Text style={[styles.hTitle, { color: theme.text }]}>{t('course.title')}</Text>
            <Text style={[styles.hSubtitle, { color: theme.secondaryText }]}>{t('course.subtitle')} • {categories.reduce((sum, cat) => sum + (cat.course_count || 0), 0)} {t('common.coursesCount')}</Text>

            <View style={[styles.searchBox, { backgroundColor: theme.inputBackground, borderColor: theme.border }]}>
              <Feather name="search" color={theme.placeholderText} size={17} />
              <TextInput
                placeholder={t('course.searchCats')}
                placeholderTextColor={theme.placeholderText}
                style={[styles.searchInput, { color: theme.inputText }]}
                value={query}
                onChangeText={setQuery}
              />
              {!!query && (
                <TouchableOpacity onPress={() => setQuery('')}>
                  <Feather name="x" size={16} color={theme.secondaryText} />
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
        data={loading ? [] : filtered}
        keyExtractor={(i) => i.id.toString()}
        contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 112 }}
        renderItem={({ item }) => {
          const mediaUri = item.category_img || item.category_banner;
          return (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => navigation.navigate('CategoryDetail', { category: item })}
              style={styles.catCard}
            >
              <View style={[styles.catImg, { width: cardWidth, height: 250 }]}>
                {mediaUri ? (
                  <SmartMediaImage
                    uri={mediaUri}
                    width={cardWidth}
                    height={250}
                    borderRadius={16}
                    contentFit="cover"
                  />
                ) : (
                  <LinearGradient colors={['#064e3b', '#0f172a']} style={StyleSheet.absoluteFillObject} />
                )}
                <LinearGradient colors={['rgba(2,6,23,0.04)', 'rgba(2,6,23,0.62)']} style={styles.catOverlay} />
                <View style={styles.catBody}>
                  <View style={styles.catHeader}>
                    <Text style={[styles.catTitle, { color: '#f8fafc' }]}>{item.display_name || item.name}</Text>
                    <Feather name="chevron-right" color="#cbd5e1" size={18} />
                  </View>

                  <Text style={[styles.catDesc, { color: '#cbd5e1' }]} numberOfLines={2}>
                    {item?.description || t('common.noDesc')}
                  </Text>
                  <View style={styles.catStatsRow}>
                    <View style={styles.statRow}><Feather name="film" color="#93c5fd" size={14} /><Text style={[styles.statText, { color: '#cbd5e1' }]}>{item.course_count || 0} {t('common.coursesCount')}</Text></View>
                  </View>
                  <View style={styles.catDivider} />
                  <View style={styles.catFooterRow}>
                    <Text style={[styles.allLevels, { color: '#60a5fa' }]}>{t('course.allLevels')}</Text>
                    <View style={[styles.levelMeter, { backgroundColor: item.color || '#16a34a' }]} />
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          loading ? (
            <View style={styles.loadingContainer}>
              <Text style={[styles.loadingText, { color: theme.secondaryText }]}>{t('course.loadingCats')}</Text>
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <ExpoImage source={require('../../../assets/loading.gif')} style={styles.loadingGif} contentFit="contain" autoplay />
              <Text style={{ color: theme.secondaryText }}>{t('course.noCats')}</Text>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  headerWrap: { gap: 4, marginBottom: 6 },
  hTitle: { fontWeight: '900', fontSize: 26, letterSpacing: -0.4 },
  hSubtitle: { fontSize: 13.5, lineHeight: 19, marginBottom: 10 },
  searchBox: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, height: 46, flexDirection: 'row', alignItems: 'center', gap: 10 },
  searchInput: { flex: 1, fontSize: 14 },

  catCard: { borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(148,163,184,0.18)', backgroundColor: '#0f172a' },
  catImg: { width: '100%', height: 250, position: 'relative', borderRadius: 16, overflow: 'hidden' },
  catImgFill: { ...StyleSheet.absoluteFillObject },
  catOverlay: { ...StyleSheet.absoluteFillObject, borderRadius: 16 },
  catBadge: { position: 'absolute', top: 10, left: 10, backgroundColor: '#d9f99d', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  catBadgeText: { color: '#052e16', fontWeight: '800', fontSize: 11 },
  catBody: { position: 'absolute', left: 12, right: 12, bottom: 10, backgroundColor: 'rgba(17,24,39,0.7)', borderRadius: 12, padding: 10, borderWidth: 1, borderColor: '#1f2937' },
  catHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  catTitle: { color: '#e5e7eb', fontWeight: '900', fontSize: 15 },
  catDesc: { color: '#94a3b8', marginTop: 4, fontSize: 12 },
  catStatsRow: { flexDirection: 'row', gap: 12, marginTop: 8 },
  statRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statText: { color: '#cbd5e1', fontWeight: '700', fontSize: 11 },
  catDivider: { height: 1, backgroundColor: '#1f2937', marginTop: 8 },
  catFooterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  allLevels: { color: '#60a5fa', fontWeight: '800', fontSize: 12 },
  levelMeter: { width: 36, height: 6, borderRadius: 999, backgroundColor: '#16a34a' },
  loadingContainer: { minHeight: 400, justifyContent: 'center', alignItems: 'center' },
  loadingGif: { width: 120, height: 120 },
  loadingText: { marginTop: 12, fontSize: 16, fontWeight: '700', opacity: 0.9 },
  emptyContainer: { minHeight: 200, justifyContent: 'center', alignItems: 'center' },
});
