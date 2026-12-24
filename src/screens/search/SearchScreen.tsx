import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Image,
  Keyboard,
} from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { BaseUrlReels } from '../../services/apiService';
import {
  searchContent,
  saveRecentSearch,
  getRecentSearches,
  clearRecentSearches,
  type SearchTab,
} from '../../services/apiSearch';
import type { RootStackParamList } from '../../types';

const TABS: { id: SearchTab; name: string; labelKey: string; fallback: string }[] = [
  { id: 'all', name: 'Hammasi', labelKey: 'search.all', fallback: 'Hammasi' },
  { id: 'podcasts', name: 'Podkast', labelKey: 'search.podcasts', fallback: 'Podkast' },
  { id: 'courses', name: 'Kurslar', labelKey: 'tabs.courses', fallback: 'Kurslar' },
  { id: 'course_videos', name: 'Darslar', labelKey: 'search.lessons', fallback: 'Darslar' },
  { id: 'channels', name: 'Kanal', labelKey: 'search.channel', fallback: 'Kanal' },
  { id: 'reels', name: 'Reels', labelKey: 'tabs.reels', fallback: 'Reels' },
];

const absUrl = (u?: string): string | undefined => {
  if (!u) return undefined;
  if (u.startsWith('http')) return u;
  return u.startsWith('/') ? `${BaseUrlReels}${u}` : `${BaseUrlReels}/${u}`;
};

export default function SearchScreen() {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<Record<string, { initialQuery?: string }>, string>>();

  const [query, setQuery] = useState(route.params?.initialQuery || '');
  const [activeTab, setActiveTab] = useState<SearchTab>('all');
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    getRecentSearches().then(setRecent);
  }, []);

  // Flatten "all" results into a single list with a __type marker
  const flattenAll = (results: any): any[] => {
    if (!results) return [];
    const out: any[] = [];
    (results.podcasts || []).forEach((p: any) => out.push({ ...p, __type: 'podcasts' }));
    (results.courses || []).forEach((c: any) => out.push({ ...c, __type: 'courses' }));
    (results.course_videos || []).forEach((c: any) => out.push({ ...c, __type: 'course_videos' }));
    (results.channels || []).forEach((c: any) => out.push({ ...c, __type: 'channels' }));
    (results.reels || []).forEach((r: any) => out.push({ ...r, __type: 'reels' }));
    return out;
  };

  const runSearch = useCallback(async (q: string, tab: SearchTab) => {
    if (!q.trim()) {
      setItems([]);
      return;
    }
    setLoading(true);
    try {
      const data = await searchContent({ query: q, type: tab, page: 1, page_size: 20 });
      if (tab === 'all') {
        setItems(flattenAll(data.results));
      } else {
        const list = Array.isArray(data.results) ? data.results : [];
        setItems(list.map((it: any) => ({ ...it, __type: tab })));
      }
    } catch (e) {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Debounced search on query / tab change
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => runSearch(query, activeTab), 450);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, activeTab, runSearch]);

  const submit = async () => {
    Keyboard.dismiss();
    if (query.trim()) {
      const updated = await saveRecentSearch(query.trim());
      setRecent(updated);
    }
    runSearch(query, activeTab);
  };

  const openItem = (item: any) => {
    const type: SearchTab = item.__type;
    if (type === 'podcasts') {
      navigation.navigate('PodcastDetail', { slug: item.slug, podcast: item });
    } else if (type === 'channels') {
      navigation.navigate('ChannelProfile', { slug: item.username || item.slug, channelId: item.id });
    } else if (type === 'reels') {
      navigation.navigate('ReelsViewer', { reelId: item.id });
    } else if (type === 'courses') {
      navigation.navigate('CourseDetail', { courseSlug: item.slug, courseId: item.id });
    } else if (type === 'course_videos') {
      navigation.navigate('CourseDetail', { courseId: item.course_id || item.course || item.id });
    }
  };

  const typeLabel = (tabKey: SearchTab): string => {
    const found = TABS.find((x) => x.id === tabKey);
    return found ? t(found.labelKey, found.fallback) : '';
  };

  const renderItem = ({ item }: { item: any }) => {
    const thumb =
      absUrl(item.poster || item.thumbnail || item.image || item.avatar || item.cover);
    const title = item.title || item.name || item.username || 'Nomsiz';
    const subtitle = item.description || item.channel_name || item.author || '';
    return (
      <TouchableOpacity
        style={[styles.itemRow, { borderBottomColor: theme.border || '#1f2937' }]}
        onPress={() => openItem(item)}
        activeOpacity={0.7}
      >
        {thumb ? (
          <Image source={{ uri: thumb }} style={styles.thumb} />
        ) : (
          <View style={[styles.thumb, styles.thumbPlaceholder]}>
            <Ionicons name="image-outline" size={22} color="#64748b" />
          </View>
        )}
        <View style={styles.itemBody}>
          <Text style={[styles.itemTitle, { color: theme.text }]} numberOfLines={1}>
            {title}
          </Text>
          {!!subtitle && (
            <Text style={[styles.itemSub, { color: theme.secondaryText || '#94a3b8' }]} numberOfLines={1}>
              {subtitle}
            </Text>
          )}
          <Text style={styles.itemBadge}>{typeLabel(item.__type)}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#64748b" />
      </TouchableOpacity>
    );
  };

  const showRecent = !query.trim() && recent.length > 0;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Search bar */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <View style={[styles.searchBox, { backgroundColor: theme.cardBackground || '#1e293b' }]}>
          <Ionicons name="search" size={20} color="#94a3b8" />
          <TextInput
            style={[styles.input, { color: theme.text }]}
            placeholder={t('search.placeholder')}
            placeholderTextColor="#94a3b8"
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={submit}
            returnKeyType="search"
            autoFocus
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={20} color="#94a3b8" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Tabs */}
      <FlatList
        horizontal
        data={TABS}
        keyExtractor={(t) => t.id}
        showsHorizontalScrollIndicator={false}
        style={styles.tabsRow}
        contentContainerStyle={styles.tabsContent}
        renderItem={({ item: tab }) => {
          const active = tab.id === activeTab;
          return (
            <TouchableOpacity
              onPress={() => setActiveTab(tab.id)}
              style={[styles.tab, active && { backgroundColor: theme.primary || '#06b6d4' }]}
            >
              <Text style={[styles.tabText, { color: active ? '#fff' : theme.secondaryText || '#94a3b8' }]}>
                {t(tab.labelKey, tab.fallback)}
              </Text>
            </TouchableOpacity>
          );
        }}
      />

      {/* Body */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.primary || '#06b6d4'} />
        </View>
      ) : showRecent ? (
        <View style={styles.recentWrap}>
          <View style={styles.recentHeader}>
            <Text style={[styles.recentTitle, { color: theme.text }]}>Oxirgi qidiruvlar</Text>
            <TouchableOpacity
              onPress={async () => {
                await clearRecentSearches();
                setRecent([]);
              }}
            >
              <Text style={styles.clearText}>{t('search.clear', 'Tozalash')}</Text>
            </TouchableOpacity>
          </View>
          {recent.map((r) => (
            <TouchableOpacity key={r} style={styles.recentItem} onPress={() => setQuery(r)}>
              <Ionicons name="time-outline" size={18} color="#94a3b8" />
              <Text style={[styles.recentItemText, { color: theme.text }]}>{r}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(it, i) => `${it.__type}-${it.id ?? i}`}
          renderItem={renderItem}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            query.trim() ? (
              <View style={styles.center}>
                <Ionicons name="search-outline" size={48} color="#475569" />
                <Text style={[styles.emptyText, { color: theme.secondaryText || '#94a3b8' }]}>
                  {t('search.empty', 'Hech narsa topilmadi')}
                </Text>
              </View>
            ) : undefined
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 48, paddingBottom: 8 },
  backBtn: { padding: 6, marginRight: 4 },
  searchBox: {
    flex: 1, flexDirection: 'row', alignItems: 'center', borderRadius: 12,
    paddingHorizontal: 12, height: 44, gap: 8,
  },
  input: { flex: 1, fontSize: 15, padding: 0 },
  tabsRow: { maxHeight: 48, flexGrow: 0 },
  tabsContent: { paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  tab: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: 'rgba(148,163,184,0.12)' },
  tabText: { fontSize: 13, fontWeight: '600' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 12 },
  emptyText: { fontSize: 15 },
  itemRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, gap: 12 },
  thumb: { width: 56, height: 56, borderRadius: 8, backgroundColor: '#1e293b' },
  thumbPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  itemBody: { flex: 1, gap: 2 },
  itemTitle: { fontSize: 15, fontWeight: '600' },
  itemSub: { fontSize: 13 },
  itemBadge: { fontSize: 11, color: '#06b6d4', fontWeight: '700', marginTop: 2 },
  recentWrap: { paddingHorizontal: 16, paddingTop: 8 },
  recentHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  recentTitle: { fontSize: 15, fontWeight: '700' },
  clearText: { fontSize: 13, color: '#06b6d4', fontWeight: '600' },
  recentItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  recentItemText: { fontSize: 14 },
});
