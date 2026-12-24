import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  TextInput,
  RefreshControl,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  demoPodcasts,
  getContinueWatchingPodcasts,
  getPodcastCategories,
  getPodcasts,
  resolvePodcastMedia,
  type Podcast,
  type PodcastCategory,
} from '../../services/apiPodcasts';

export default function PodcastsScreen() {
  const { theme, isDarkMode } = useTheme();
  const { t, language } = useLanguage();
  const navigation = useNavigation<any>();

  const [podcasts, setPodcasts] = useState<Podcast[]>([]);
  const [continued, setContinued] = useState<Podcast[]>([]);
  const [categories, setCategories] = useState<PodcastCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [typeFilter, setTypeFilter] = useState<'' | 'single' | 'series'>('');
  const [showDemo, setShowDemo] = useState(true);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [items, cats, cont] = await Promise.all([
        getPodcasts({}),
        getPodcastCategories(),
        getContinueWatchingPodcasts(),
      ]);
      setPodcasts(items);
      setCategories(cats);
      setContinued(cont);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData, language]);

  const sourceList = useMemo(() => {
    if (podcasts.length > 0) return podcasts;
    return showDemo ? demoPodcasts : [];
  }, [podcasts, showDemo]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sourceList.filter((p) => {
      if (q && !p.title.toLowerCase().includes(q) && !(p.description || '').toLowerCase().includes(q)) {
        return false;
      }
      if (selectedCategory && p.category?.slug !== selectedCategory && p.category?.name !== selectedCategory) {
        return false;
      }
      if (typeFilter && p.type !== typeFilter) return false;
      return true;
    });
  }, [sourceList, search, selectedCategory, typeFilter]);

  const renderPodcastCard = ({ item }: { item: Podcast }) => {
    const coverUri = resolvePodcastMedia(item.cover);
    const epCount = item.episodes?.length || 1;

    return (
      <TouchableOpacity
        activeOpacity={0.86}
        onPress={() => navigation.navigate('PodcastDetail', { slug: item.slug, podcast: item })}
        style={[
          styles.card,
          {
            backgroundColor: theme.cardBackground,
            borderColor: theme.border,
          },
        ]}
      >
        <View style={styles.coverWrap}>
          {coverUri ? (
            <Image source={{ uri: coverUri }} style={styles.coverImg} resizeMode="cover" />
          ) : (
            <LinearGradient
              colors={['#10b981', '#0d9488']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.coverImg}
            >
              <Feather name="video" size={34} color="rgba(255,255,255,0.9)" />
            </LinearGradient>
          )}
          <LinearGradient colors={['transparent', 'rgba(0,0,0,0.75)']} style={styles.coverOverlay} />

          <View style={styles.badgeTopRow}>
            <View style={[styles.formatPill, { backgroundColor: 'rgba(16,185,129,0.92)' }]}>
              <Feather name="play-circle" size={11} color="#fff" />
              <Text style={styles.pillText}>{t('podcasts.videoBadge')}</Text>
            </View>
            <View style={styles.typePill}>
              <Text style={styles.pillText}>{item.type === 'series' ? `${epCount} ${t('podcasts.episodesSuffix')}` : t('podcasts.single')}</Text>
            </View>
          </View>
        </View>

        <View style={styles.cardBody}>
          {!!item.category?.name && (
            <Text style={[styles.catLabel, { color: theme.primary }]} numberOfLines={1}>
              {item.category.name}
            </Text>
          )}
          <Text style={[styles.cardTitle, { color: theme.text }]} numberOfLines={2}>
            {item.title}
          </Text>
          {!!item.description && (
            <Text style={[styles.cardDesc, { color: theme.secondaryText }]} numberOfLines={2}>
              {item.description}
            </Text>
          )}

          <View style={[styles.cardFooter, { borderTopColor: theme.border }]}>
            <View style={styles.channelRow}>
              <Feather name="radio" size={13} color={theme.secondaryText} />
              <Text style={[styles.channelText, { color: theme.secondaryText }]} numberOfLines={1}>
                {item.channel?.name || item.channel?.title || 'ZiyoFlix'}
              </Text>
            </View>
            <View style={styles.ratingRow}>
              <Feather name="star" size={12} color="#facc15" />
              <Text style={[styles.ratingText, { color: theme.text }]}>
                {item.rating ? item.rating.toFixed(1) : '5.0'}
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.safe, { backgroundColor: theme.background }]}>
      <FlatList
        data={loading ? [] : filtered}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderPodcastCard}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <View style={[styles.eyebrowPill, { backgroundColor: isDarkMode ? 'rgba(6,182,212,0.14)' : 'rgba(16,185,129,0.12)' }]}>
              <Feather name="video" size={12} color={theme.primary} />
              <Text style={[styles.eyebrowText, { color: theme.primary }]}>{t('podcasts.eyebrow')}</Text>
            </View>
            <Text style={[styles.pageTitle, { color: theme.text }]}>{t('podcasts.title')}</Text>
            <Text style={[styles.pageSubtitle, { color: theme.secondaryText }]}>
              {t('podcasts.subtitle')}
            </Text>

            <View style={[styles.searchBox, { backgroundColor: theme.inputBackground, borderColor: theme.border }]}>
              <Feather name="search" size={17} color={theme.placeholderText} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder={t('podcasts.search')}
                placeholderTextColor={theme.placeholderText}
                style={[styles.searchInput, { color: theme.inputText }]}
              />
              {!!search && (
                <TouchableOpacity onPress={() => setSearch('')}>
                  <Feather name="x" size={16} color={theme.secondaryText} />
                </TouchableOpacity>
              )}
            </View>

            {/* Type Filter Chips */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
              {[
                { key: '', label: t('podcasts.allTypes'), onPress: () => setTypeFilter(''), active: typeFilter === '' },
                { key: 'series', label: t('podcasts.series'), onPress: () => setTypeFilter(typeFilter === 'series' ? '' : 'series'), active: typeFilter === 'series' },
                { key: 'single', label: t('podcasts.single'), onPress: () => setTypeFilter(typeFilter === 'single' ? '' : 'single'), active: typeFilter === 'single' },
              ].map((chip) => (
                <TouchableOpacity
                  key={chip.key || 'all'}
                  onPress={chip.onPress}
                  activeOpacity={0.8}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: chip.active ? theme.primary : theme.cardBackground,
                      borderColor: chip.active ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <Text style={[styles.filterChipText, { color: chip.active ? '#ffffff' : theme.secondaryText }]}>
                    {chip.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {categories.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
                <TouchableOpacity
                  onPress={() => setSelectedCategory('')}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: !selectedCategory ? theme.primary : theme.cardBackground,
                      borderColor: !selectedCategory ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <Text style={[styles.filterChipText, { color: !selectedCategory ? '#ffffff' : theme.secondaryText }]}>
                    {t('common.all')}
                  </Text>
                </TouchableOpacity>
                {categories.map((cat) => {
                  const active = selectedCategory === cat.slug;
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      onPress={() => setSelectedCategory(active ? '' : cat.slug)}
                      style={[
                        styles.filterChip,
                        {
                          backgroundColor: active ? theme.primary : theme.cardBackground,
                          borderColor: active ? theme.primary : theme.border,
                        },
                      ]}
                    >
                      <Text style={[styles.filterChipText, { color: active ? '#ffffff' : theme.secondaryText }]}>
                        {cat.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}

            {continued.length > 0 && (
              <View style={styles.continueSection}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>Tomosha qilishni davom ettirish</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
                  {continued.map((p) => (
                    <TouchableOpacity
                      key={`cont-${p.id}`}
                      onPress={() => navigation.navigate('PodcastDetail', { slug: p.slug, podcast: p })}
                      style={[styles.miniCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
                    >
                      <Feather name="play-circle" size={18} color={theme.primary} />
                      <Text style={[styles.miniTitle, { color: theme.text }]} numberOfLines={2}>
                        {p.title}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={theme.primary} />
              <Text style={[styles.emptySubtitle, { color: theme.secondaryText }]}>Podkastlar yuklanmoqda...</Text>
            </View>
          ) : (
            <View style={[styles.emptyCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
              <View style={[styles.emptyIconCircle, { backgroundColor: isDarkMode ? 'rgba(6,182,212,0.14)' : 'rgba(16,185,129,0.12)' }]}>
                <Feather name="headphones" size={30} color={theme.primary} />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>Hozircha podkastlar topilmadi</Text>
              <Text style={[styles.emptySubtitle, { color: theme.secondaryText }]}>
                Serverda podkastlar qo'shilganda shu yerda ko'rinadi. Pleyerni sinab ko'rish uchun namuna podkastlarni ochishingiz mumkin.
              </Text>
              <View style={styles.emptyActions}>
                <TouchableOpacity
                  onPress={() => loadData(true)}
                  style={[styles.outlineBtn, { borderColor: theme.border }]}
                >
                  <Feather name="refresh-cw" size={14} color={theme.text} />
                  <Text style={[styles.outlineBtnText, { color: theme.text }]}>Yangilash</Text>
                </TouchableOpacity>
                {!showDemo && (
                  <TouchableOpacity
                    onPress={() => setShowDemo(true)}
                    style={[styles.primaryBtn, { backgroundColor: theme.primary }]}
                  >
                    <Feather name="play" size={14} color="#fff" />
                    <Text style={styles.primaryBtnText}>Namuna podkastlar</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  listContent: { paddingHorizontal: 16, paddingBottom: 112, gap: 14 },
  headerBlock: { paddingTop: 12, paddingBottom: 6, gap: 10 },
  eyebrowPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  eyebrowText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.7 },
  pageTitle: { fontSize: 26, fontWeight: '900', letterSpacing: -0.4 },
  pageSubtitle: { fontSize: 13.5, lineHeight: 19 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 46,
    marginTop: 4,
  },
  searchInput: { flex: 1, fontSize: 14 },
  chipsRow: { gap: 8, paddingVertical: 2 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterChipText: { fontSize: 12.5, fontWeight: '700' },
  continueSection: { marginTop: 6, gap: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  miniCard: {
    width: 170,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
  },
  miniTitle: { fontSize: 13, fontWeight: '700' },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  coverWrap: { height: 170, position: 'relative' },
  coverImg: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  badgeTopRow: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  formatPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  typePill: {
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  pillText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  cardBody: { padding: 14, gap: 6 },
  catLabel: { fontSize: 11.5, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5 },
  cardTitle: { fontSize: 17, fontWeight: '800', lineHeight: 22 },
  cardDesc: { fontSize: 13, lineHeight: 18 },
  cardFooter: {
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  channelRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  channelText: { fontSize: 12.5, fontWeight: '600' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ratingText: { fontSize: 12.5, fontWeight: '700' },
  centerBox: { paddingVertical: 48, alignItems: 'center', gap: 12 },
  emptyCard: {
    marginTop: 12,
    padding: 24,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    gap: 10,
  },
  emptyIconCircle: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: { fontSize: 17, fontWeight: '800', textAlign: 'center' },
  emptySubtitle: { fontSize: 13, lineHeight: 19, textAlign: 'center' },
  emptyActions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  outlineBtnText: { fontSize: 13, fontWeight: '700' },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  primaryBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
});
