// @ts-nocheck
import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Feather from '@expo/vector-icons/Feather';
import { useNavigation } from '@react-navigation/native';
import { getChannels, subscribeChannel, unsubscribeChannel } from '../../services/apiChannels';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { checkLogin } from '../../utils/authUtils';
import { BaseUrlReels } from '../../services/apiService';

function resolveMedia(path?: string | null): string | undefined {
  if (!path) return undefined;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return path.startsWith('/') ? `${BaseUrlReels}${path}` : `${BaseUrlReels}/${path}`;
}

export default function ChannelsScreen() {
  const { theme } = useTheme();
  const { t, language } = useLanguage();
  const navigation = useNavigation<any>();
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async (isRefresh = false) => {
    try {
      if (!isRefresh) setLoading(true);
      else setRefreshing(true);
      const res = await getChannels();
      setItems(res.results || []);
    } catch (error) {
      console.error('Error loading channels:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [language]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (ch: any) =>
        (ch.title || '').toLowerCase().includes(q) ||
        (ch.slug || '').toLowerCase().includes(q) ||
        (ch.badge || '').toLowerCase().includes(q),
    );
  }, [items, query]);

  const ChannelCard = ({ item }: { item: any }) => {
    const initialSubscribed = item.is_subscribed || item.is_subscripted || false;
    const [isSubscribed, setIsSubscribed] = useState(initialSubscribed);
    const [subscribing, setSubscribing] = useState(false);

    const handleSubscribe = async () => {
      const isLogged = await checkLogin(navigation);
      if (!isLogged || subscribing) return;
      setSubscribing(true);
      try {
        if (isSubscribed) {
          await unsubscribeChannel(item.slug);
          setIsSubscribed(false);
        } else {
          await subscribeChannel(item.slug);
          setIsSubscribed(true);
        }
      } catch (error) {
        console.error('Subscription action failed:', error);
      } finally {
        setSubscribing(false);
      }
    };

    const handleShare = () => {
      Share.share({
        message: `${item.title} — ZiyoFlix\nhttps://ziyoflix.uz/channels/${item.slug}`,
      }).catch(() => {});
    };

    const bannerUri = resolveMedia(item.banner || item.avatar);
    const avatarUri = resolveMedia(item.avatar);

    return (
      <TouchableOpacity
        activeOpacity={0.86}
        onPress={() => navigation.navigate('ChannelProfile', { channel: item })}
        style={[styles.cardWrapper, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
      >
        <View style={[styles.banner, { overflow: 'hidden' }]}>
          <Image source={{ uri: bannerUri }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
          <LinearGradient colors={['rgba(0,0,0,0.1)', 'rgba(0,0,0,0.75)']} style={StyleSheet.absoluteFill} />
          {!!item.badge && (
            <View style={styles.badgeContainer}>
              <Text style={styles.badgeText}>{item.badge}</Text>
            </View>
          )}
        </View>

        <View style={styles.avatarOverlapContainer}>
          <View style={[styles.avatarWrapper, { backgroundColor: theme.cardBackground }]}>
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, { alignItems: 'center', justifyContent: 'center', backgroundColor: theme.secondary }]}>
                <Feather name="user" size={26} color={theme.primary} />
              </View>
            )}
            {item.verified && (
              <View style={[styles.verifiedBadge, { borderColor: theme.cardBackground }]}>
                <Feather name="check" size={12} color="#fff" />
              </View>
            )}
          </View>
        </View>

        <View style={styles.cardBody}>
          <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={[styles.slug, { color: theme.primary }]} numberOfLines={1}>
            @{item.slug}
          </Text>
          {!!item.description && (
            <Text style={[styles.description, { color: theme.secondaryText }]} numberOfLines={2}>
              {item.description}
            </Text>
          )}

          <View style={[styles.statsRow, { backgroundColor: theme.background, borderColor: theme.border }]}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.text }]}>
                {(item.subscriber_count || 0).toLocaleString()}
              </Text>
              <Text style={[styles.statLabel, { color: theme.secondaryText }]}>obunachi</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.text }]}>{item.videos_count || 0}</Text>
              <Text style={[styles.statLabel, { color: theme.secondaryText }]}>video</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.text }]}>{item.rating_avg || '0.0'}</Text>
              <Text style={[styles.statLabel, { color: theme.secondaryText }]}>reyting</Text>
            </View>
          </View>

          <View style={styles.actionsContainer}>
            <TouchableOpacity
              style={[
                styles.primaryBtn,
                { backgroundColor: isSubscribed ? theme.secondary : '#10b981' },
              ]}
              onPress={handleSubscribe}
            >
              {subscribing ? (
                <ActivityIndicator size="small" color={isSubscribed ? theme.text : '#fff'} />
              ) : (
                <>
                  <Feather
                    name={isSubscribed ? 'check' : 'user-plus'}
                    size={15}
                    color={isSubscribed ? theme.text : '#fff'}
                  />
                  <Text style={[styles.primaryBtnText, isSubscribed && { color: theme.text }]}>
                    {isSubscribed ? 'Obunadasiz' : "Obuna bo'lish"}
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.iconBtn, { backgroundColor: theme.background, borderColor: theme.border }]}
              onPress={() => navigation.navigate('ChannelProfile', { channel: item })}
            >
              <Feather name="arrow-right" size={16} color={theme.primary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.iconBtn, { backgroundColor: theme.background, borderColor: theme.border }]}
              onPress={handleShare}
            >
              <Feather name="share-2" size={16} color={theme.primary} />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.container, { backgroundColor: theme.background }]}>
      <FlatList
        data={loading ? [] : filtered}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => <ChannelCard item={item} />}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} tintColor={theme.primary} colors={[theme.primary]} />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={[styles.headerTitle, { color: theme.text }]}>{t('channels.title')}</Text>
            <Text style={[styles.headerSubtitle, { color: theme.secondaryText }]}>
              {t('channels.subtitle')}
            </Text>
            <View style={[styles.searchBox, { backgroundColor: theme.inputBackground, borderColor: theme.border }]}>
              <Feather name="search" size={17} color={theme.placeholderText} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={t('channels.search')}
                placeholderTextColor={theme.placeholderText}
                style={[styles.searchInput, { color: theme.inputText }]}
              />
              {!!query && (
                <TouchableOpacity onPress={() => setQuery('')}>
                  <Feather name="x" size={16} color={theme.secondaryText} />
                </TouchableOpacity>
              )}
            </View>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={theme.primary} />
              <Text style={[styles.loadingText, { color: theme.secondaryText }]}>{t('channels.loading')}</Text>
            </View>
          ) : (
            <View style={styles.loadingContainer}>
              <Feather name="users" size={34} color={theme.secondaryText} />
              <Text style={[styles.loadingText, { color: theme.secondaryText }]}>{t('channels.empty')}</Text>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingTop: 10, paddingBottom: 6, gap: 6 },
  headerTitle: { fontSize: 26, fontWeight: '900', letterSpacing: -0.4 },
  headerSubtitle: { fontSize: 13.5, marginBottom: 6 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 46,
  },
  searchInput: { flex: 1, fontSize: 14 },
  listContent: { paddingHorizontal: 16, paddingBottom: 112, gap: 18 },
  cardWrapper: { borderRadius: 22, borderWidth: 1, overflow: 'hidden' },
  banner: { width: '100%', height: 128 },
  badgeContainer: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  avatarOverlapContainer: { alignItems: 'center', marginTop: -38, zIndex: 10 },
  avatarWrapper: { position: 'relative', padding: 4, borderRadius: 42 },
  avatar: { width: 72, height: 72, borderRadius: 36, borderWidth: 2.5, borderColor: '#10b981' },
  verifiedBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#10b981',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
  },
  cardBody: { paddingHorizontal: 16, paddingBottom: 16, paddingTop: 6, alignItems: 'center', gap: 6 },
  title: { fontSize: 18, fontWeight: '900', textAlign: 'center' },
  slug: { fontSize: 12.5, fontWeight: '700' },
  description: { fontSize: 13, textAlign: 'center', lineHeight: 18, marginTop: 2 },
  statsRow: {
    flexDirection: 'row',
    width: '100%',
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 10,
    marginTop: 8,
  },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 15, fontWeight: '900' },
  statLabel: { fontSize: 11, marginTop: 2 },
  statDivider: { width: 1, height: '100%' },
  actionsContainer: { flexDirection: 'row', width: '100%', gap: 8, marginTop: 10 },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
  },
  primaryBtnText: { color: '#fff', fontSize: 13.5, fontWeight: '800' },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingContainer: { paddingVertical: 56, alignItems: 'center', gap: 10 },
  loadingText: { fontSize: 13.5, fontWeight: '600' },
});
