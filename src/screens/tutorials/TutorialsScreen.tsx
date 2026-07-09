// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ImageBackground, TextInput, SafeAreaView, RefreshControl, Image } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import LinearGradient from 'react-native-linear-gradient';
import { getCourseCategories } from '../../services/apiCourses';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';

export default function TutorialsScreen() {
  const { theme } = useTheme();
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
      console.error('Error loading categories:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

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
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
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
          <View>
            <Text style={[styles.hTitle, { color: theme.text }]}>Video Darsliklar</Text>
            <Text style={[styles.hSubtitle, { color: theme.secondaryText }]}>Professional o'qituvchilar bilan sifatli ta'lim • {categories.reduce((sum, cat) => sum + (cat.course_count || 0), 0)} ta kurs</Text>

            {/* Search */}
            <View style={[styles.searchBox, { backgroundColor: theme.inputBackground, borderColor: theme.inputBorder }]}>
              <Feather name="search" color={theme.placeholderText} size={16} />
              <TextInput
                placeholder="Kategoriya qidirish..."
                placeholderTextColor={theme.placeholderText}
                style={[styles.searchInput, { color: theme.inputText }]}
                value={query}
                onChangeText={setQuery}
              />
            </View>
          </View>
        )}
        data={loading ? [] : filtered}
        keyExtractor={(i) => i.id.toString()}
        contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 24 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => navigation.navigate('CategoryDetail', { category: item })}
            style={styles.catCard}
          >
            <ImageBackground
              source={{ uri: item.category_img || item.category_banner }}
              style={styles.catImg}
              imageStyle={{ borderRadius: 16 }}
            >
              <LinearGradient colors={["rgba(0,0,0,0.15)", "rgba(0,0,0,0.6)"]} style={styles.catOverlay} />
              <View style={styles.catBody}>
                <View style={styles.catHeader}>
                  <Text style={[styles.catTitle, { color: '#e5e7eb' }]}>{item.name}</Text>
                  <Feather name="chevron-right" color="#94a3b8" size={18} />
                </View>

                <Text style={[styles.catDesc, { color: '#94a3b8' }]}>{item?.description
                  ? item.description.length > 100
                    ? item.description.slice(0, 100) + '...'
                    : item.description
                  : 'Tavsif mavjud emas'}</Text>
                <View style={styles.catStatsRow}>
                  <View style={styles.statRow}><Feather name="film" color="#93c5fd" size={14} /><Text style={[styles.statText, { color: '#cbd5e1' }]}>{item.course_count || 0} ta kurs</Text></View>
                </View>
                <View style={styles.catDivider} />
                <View style={styles.catFooterRow}>
                  <Text style={[styles.allLevels, { color: '#60a5fa' }]}>Barcha darajalar</Text>
                  <View style={[styles.levelMeter, { backgroundColor: item.color || '#16a34a' }]} />
                </View>
              </View>
            </ImageBackground>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          loading ? (
            <View style={styles.loadingContainer}>
              <Text style={[styles.loadingText, { color: theme.secondaryText }]}>Kategoriyalar yuklanmoqda...</Text>
            </View>
          ) : (
            <View style={styles.emptyContainer}>
               <Image source={require('../../../assets/loading.gif')} style={styles.loadingGif} resizeMode="contain" />
              <Text style={{ color: theme.secondaryText }}>Kategoriyalar topilmadi</Text>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0b1220' },
  hTitle: { color: '#22c55e', fontWeight: '900', fontSize: 24, paddingHorizontal: 16, paddingTop: 8 },
  hSubtitle: { color: '#94a3b8', paddingHorizontal: 16, paddingTop: 4, marginBottom: 12 },
  searchBox: { marginHorizontal: 16, backgroundColor: '#0f172a', borderWidth: 1, borderColor: '#1f2937', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchInput: { flex: 1, color: '#e5e7eb' },

  catCard: { borderRadius: 16, overflow: 'hidden', backgroundColor: '#111827', borderWidth: 1, borderColor: '#1f2937' },
  catImg: { width: '100%', height: 250 },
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
