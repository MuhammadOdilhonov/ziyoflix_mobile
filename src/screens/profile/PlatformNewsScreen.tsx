import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Modal,
  ScrollView,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { getPlatformNews, type PlatformNewsItem } from '../../services/apiGamification';
import { sanitizeHtmlText } from '../../utils/textUtils';

export default function PlatformNewsScreen() {
  const { theme } = useTheme();
  const { t, language } = useLanguage();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<PlatformNewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedNews, setSelectedNews] = useState<PlatformNewsItem | null>(null);

  const loadNews = useCallback(async () => {
    try {
      const res = await getPlatformNews();
      const cleaned = (Array.isArray(res) ? res : []).map((n) => ({
        ...n,
        title: sanitizeHtmlText(n.title, 180) || 'Yangilik',
        short_description: sanitizeHtmlText(n.short_description, 320),
        content: sanitizeHtmlText(n.content, 5000),
      }));
      setItems(cleaned);
    } catch (e) {
      console.warn('PlatformNews load warning:', e);
      setItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadNews();
  }, [loadNews, language]);

  const onRefresh = () => {
    setRefreshing(true);
    loadNews();
  };

  const renderNewsCard = ({ item }: { item: PlatformNewsItem }) => {
    const preview = item.short_description || item.content || '';
    const isUpdate = (item.status || '').toLowerCase() === 'update';
    const accent = isUpdate ? '#38bdf8' : '#10b981';

    return (
      <TouchableOpacity
        activeOpacity={0.86}
        onPress={() => setSelectedNews(item)}
        style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
      >
        <View style={styles.cardTopRow}>
          <View style={[styles.statusBadge, { backgroundColor: `${accent}20` }]}>
            <Feather name={isUpdate ? 'zap' : 'rss'} size={12} color={accent} />
            <Text style={[styles.statusBadgeText, { color: accent }]}>
              {isUpdate ? 'Yangilanish' : 'Yangilik'}
            </Text>
          </View>
          {Boolean(item.created_at) && (
            <Text style={[styles.date, { color: theme.secondaryText }]}>
              {new Date(item.created_at!).toLocaleDateString('uz-UZ')}
            </Text>
          )}
        </View>

        <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>
          {item.title}
        </Text>

        {Boolean(preview) && (
          <Text style={[styles.body, { color: theme.secondaryText }]} numberOfLines={3}>
            {preview}
          </Text>
        )}

        <View style={styles.readMoreRow}>
          <Text style={[styles.readMoreText, { color: theme.primary }]}>{t('news.readMore')}</Text>
          <Feather name="chevron-right" size={14} color={theme.primary} />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 8) + 6, borderBottomColor: theme.border }]}>
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
          onPress={() => navigation.goBack()}
        >
          <Feather name="arrow-left" size={20} color={theme.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>{t('news.title')}</Text>
          <Text style={[styles.headerSub, { color: theme.secondaryText }]}>
            {t('news.subtitle')}
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item, idx) => String(item.id || idx)}
          renderItem={renderNewsCard}
          initialNumToRender={8}
          maxToRenderPerBatch={6}
          windowSize={7}
          contentContainerStyle={{
            padding: 16,
            gap: 12,
            paddingBottom: Math.max(insets.bottom, 20) + 20,
          }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
          }
          ListEmptyComponent={
            <View style={[styles.emptyCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
              <Feather name="bell" size={32} color={theme.primary} />
              <Text style={[styles.emptyTitle, { color: theme.text }]}>Hozircha yangiliklar yo'q</Text>
            </View>
          }
        />
      )}

      {/* Full Article Modal */}
      <Modal
        visible={selectedNews !== null}
        animationType="slide"
        onRequestClose={() => setSelectedNews(null)}
      >
        <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top', 'bottom']}>
          <View style={[styles.header, { paddingTop: 12, borderBottomColor: theme.border }]}>
            <TouchableOpacity
              style={[styles.backBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
              onPress={() => setSelectedNews(null)}
            >
              <Feather name="x" size={20} color={theme.text} />
            </TouchableOpacity>
            <Text style={[styles.modalTopTitle, { color: theme.text }]} numberOfLines={1}>
              Yangilik tafsiloti
            </Text>
            <View style={{ width: 40 }} />
          </View>

          <ScrollView contentContainerStyle={{ padding: 18, gap: 12 }}>
            <Text style={[styles.modalHeadline, { color: theme.text }]}>
              {selectedNews?.title}
            </Text>
            {Boolean(selectedNews?.created_at) && (
              <Text style={[styles.date, { color: theme.secondaryText }]}>
                {new Date(selectedNews!.created_at!).toLocaleDateString('uz-UZ', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </Text>
            )}
            <Text style={[styles.modalBody, { color: theme.text }]}>
              {selectedNews?.content || selectedNews?.short_description || ''}
            </Text>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 12,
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
  headerSub: { fontSize: 12, marginTop: 1 },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyCard: { padding: 28, borderRadius: 18, borderWidth: 1, alignItems: 'center', gap: 10 },
  emptyTitle: { fontSize: 16, fontWeight: '700' },
  card: { padding: 16, borderRadius: 16, borderWidth: 1, gap: 8 },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusBadgeText: { fontSize: 11, fontWeight: '700' },
  date: { fontSize: 11.5 },
  title: { fontSize: 16, fontWeight: '800', lineHeight: 22 },
  body: { fontSize: 13.5, lineHeight: 19 },
  readMoreRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  readMoreText: { fontSize: 12.5, fontWeight: '700' },
  modalTopTitle: { flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '800' },
  modalHeadline: { fontSize: 21, fontWeight: '900', lineHeight: 28 },
  modalBody: { fontSize: 15, lineHeight: 23, marginTop: 4 },
});
