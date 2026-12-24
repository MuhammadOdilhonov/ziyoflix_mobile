import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  DeviceEventEmitter,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  getNotifications,
  getPlatformNews,
  markAllNotificationsRead,
  markNotificationRead,
  NotificationItem,
  PlatformNewsItem,
} from '../../services/apiNotifications';
import { NOTIFICATIONS_UPDATED_EVENT } from '../../components/common/NotificationBanner';
import { sanitizeHtmlText } from '../../utils/textUtils';

type TabKey = 'notifications' | 'news';

function formatRelativeDate(dateStr?: string): string {
  if (!dateStr) return '';
  try {
    const date = new Date(dateStr);
    const diffMs = Date.now() - date.getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'hozirgina';
    if (mins < 60) return `${mins} daqiqa oldin`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} soat oldin`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days} kun oldin`;
    return date.toLocaleDateString('uz-UZ');
  } catch {
    return dateStr;
  }
}

function getNotifVisual(category?: string, type?: string): { icon: any; color: string } {
  const key = (category || type || '').toLowerCase();
  if (key.includes('payment') || key.includes('wallet') || key.includes('coin')) {
    return { icon: 'credit-card', color: '#10b981' };
  }
  if (key.includes('course') || key.includes('lesson') || key.includes('test')) {
    return { icon: 'book-open', color: '#38bdf8' };
  }
  if (key.includes('warning') || key.includes('alert') || key.includes('error')) {
    return { icon: 'alert-circle', color: '#f59e0b' };
  }
  if (key.includes('news') || key.includes('update')) {
    return { icon: 'rss', color: '#22c55e' };
  }
  return { icon: 'bell', color: '#10b981' };
}

export default function NotificationsScreen({ navigation }: any) {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<TabKey>('notifications');
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [newsList, setNewsList] = useState<PlatformNewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [expandedNewsId, setExpandedNewsId] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [notifRes, newsRes] = await Promise.all([
        getNotifications(),
        getPlatformNews(),
      ]);
      setNotifications(
        notifRes.map((n) => ({
          ...n,
          title: sanitizeHtmlText(n.title, 180),
          message: sanitizeHtmlText(n.message, 500),
        })),
      );
      setNewsList(
        newsRes.map((item) => ({
          ...item,
          title: sanitizeHtmlText(item.title, 180) || 'Yangilik',
          short_description: sanitizeHtmlText(item.short_description, 300),
          content: sanitizeHtmlText(item.content, 4000),
        })),
      );
      const unreadCount = notifRes.filter((n) => !n.is_read).length;
      DeviceEventEmitter.emit(NOTIFICATIONS_UPDATED_EVENT, { unreadCount });
    } catch (error) {
      console.warn('Error loading notifications screen:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const sub = DeviceEventEmitter.addListener(NOTIFICATIONS_UPDATED_EVENT, () => {
      // keep silent reload optional
    });
    return () => sub.remove();
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleMarkRead = async (item: NotificationItem) => {
    if (item.is_read) return;
    setNotifications((prev) => {
      const next = prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n));
      DeviceEventEmitter.emit(NOTIFICATIONS_UPDATED_EVENT, {
        unreadCount: next.filter((n) => !n.is_read).length,
      });
      return next;
    });
    await markNotificationRead(item.id);
  };

  const handleMarkAllRead = async () => {
    if (markingAll) return;
    setMarkingAll(true);
    const ok = await markAllNotificationsRead();
    if (ok) {
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      DeviceEventEmitter.emit(NOTIFICATIONS_UPDATED_EVENT, { unreadCount: 0 });
    }
    setMarkingAll(false);
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const renderNotification = ({ item }: { item: NotificationItem }) => {
    const visual = getNotifVisual(item.category, item.type);
    const isUnread = !item.is_read;

    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => handleMarkRead(item)}
        style={[
          styles.card,
          {
            backgroundColor: isUnread ? 'rgba(16, 185, 129, 0.08)' : theme.cardBackground,
            borderColor: isUnread ? 'rgba(16, 185, 129, 0.35)' : theme.border,
          },
        ]}
      >
        <View style={[styles.iconBox, { backgroundColor: `${visual.color}1E` }]}>
          <Feather name={visual.icon} size={19} color={visual.color} />
        </View>

        <View style={styles.cardBody}>
          <View style={styles.cardTopRow}>
            <Text style={[styles.cardTitle, { color: theme.text }]} numberOfLines={2}>
              {item.title || 'Bildirishnoma'}
            </Text>
            {isUnread && <View style={styles.unreadDot} />}
          </View>

          {Boolean(item.message) && (
            <Text style={[styles.cardMessage, { color: theme.secondaryText }]} numberOfLines={4}>
              {item.message}
            </Text>
          )}

          <Text style={[styles.cardTime, { color: theme.placeholderText }]}>
            {formatRelativeDate(item.created_at)}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderNewsItem = ({ item }: { item: PlatformNewsItem }) => {
    const expanded = expandedNewsId === item.id;
    const isUpdate = (item.status || '').toLowerCase() === 'update';
    const badgeColor = isUpdate ? '#38bdf8' : '#10b981';

    return (
      <TouchableOpacity
        activeOpacity={0.88}
        onPress={() => setExpandedNewsId(expanded ? null : item.id)}
        style={[
          styles.card,
          {
            backgroundColor: theme.cardBackground,
            borderColor: theme.border,
          },
        ]}
      >
        <View style={[styles.iconBox, { backgroundColor: `${badgeColor}1E` }]}>
          <Feather name={isUpdate ? 'zap' : 'rss'} size={19} color={badgeColor} />
        </View>

        <View style={styles.cardBody}>
          <View style={styles.newsHeaderRow}>
            <View style={[styles.newsBadge, { backgroundColor: `${badgeColor}20` }]}>
              <Text style={[styles.newsBadgeText, { color: badgeColor }]}>
                {item.status_display || (isUpdate ? 'Yangilanish' : 'Yangilik')}
              </Text>
            </View>
            <Text style={[styles.cardTime, { color: theme.placeholderText, marginTop: 0 }]}>
              {formatRelativeDate(item.created_at)}
            </Text>
          </View>

          <Text style={[styles.cardTitle, { color: theme.text, marginTop: 6 }]}>
            {item.title}
          </Text>

          {Boolean(item.short_description) && (
            <Text style={[styles.cardMessage, { color: theme.secondaryText }]} numberOfLines={expanded ? undefined : 2}>
              {item.short_description}
            </Text>
          )}

          {expanded && Boolean(item.content) && item.content !== item.short_description && (
            <Text style={[styles.newsFullContent, { color: theme.text, borderTopColor: theme.border }]}>
              {item.content}
            </Text>
          )}

          <Text style={[styles.expandHint, { color: theme.primary }]}>
            {expanded ? t('notifications.readLess', 'Yopish') : t('notifications.readMoreExpand', 'Batafsil o‘qish')}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
      {/* Top Header */}
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.backBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
        >
          <Feather name="arrow-left" size={20} color={theme.text} />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>{t('notifications.title')}</Text>
          {unreadCount > 0 && (
            <View style={[styles.headerBadge, { backgroundColor: theme.primary }]}>
              <Text style={styles.headerBadgeText}>{unreadCount}</Text>
            </View>
          )}
        </View>

        {unreadCount > 0 ? (
          <TouchableOpacity
            onPress={handleMarkAllRead}
            disabled={markingAll}
            style={[styles.markAllBtn, { backgroundColor: 'rgba(16, 185, 129, 0.14)' }]}
          >
            <Feather name="check-circle" size={16} color={theme.primary} />
            <Text style={[styles.markAllText, { color: theme.primary }]}>{t('notifications.markAll', 'Barchasi')}</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      {/* Segmented Tabs */}
      <View style={[styles.tabContainer, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
        <TouchableOpacity
          onPress={() => setActiveTab('notifications')}
          style={[
            styles.tabBtn,
            activeTab === 'notifications' && { backgroundColor: theme.primary },
          ]}
        >
          <Feather
            name="bell"
            size={15}
            color={activeTab === 'notifications' ? '#fff' : theme.secondaryText}
          />
          <Text
            style={[
              styles.tabText,
              { color: activeTab === 'notifications' ? '#fff' : theme.secondaryText },
            ]}
          >
            {t('notifications.tabNotif')} ({notifications.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('news')}
          style={[
            styles.tabBtn,
            activeTab === 'news' && { backgroundColor: theme.primary },
          ]}
        >
          <Feather
            name="rss"
            size={15}
            color={activeTab === 'news' ? '#fff' : theme.secondaryText}
          />
          <Text
            style={[
              styles.tabText,
              { color: activeTab === 'news' ? '#fff' : theme.secondaryText },
            ]}
          >
            {t('profile.platformNews')} ({newsList.length})
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      ) : activeTab === 'notifications' ? (
        <FlatList
          data={notifications}
          keyExtractor={(item) => `notif-${item.id}`}
          renderItem={renderNotification}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <View style={[styles.emptyIconWrap, { backgroundColor: theme.cardBackground }]}>
                <Feather name="bell-off" size={32} color={theme.secondaryText} />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                {t('notifications.tabNotif')}: {t('common.empty')}
              </Text>
              <Text style={[styles.emptySub, { color: theme.secondaryText }]}>
                Yangi xabarlar va yangilanishlar shu yerda ko'rinadi
              </Text>
            </View>
          }
        />
      ) : (
        <FlatList
          data={newsList}
          keyExtractor={(item) => `news-${item.id}`}
          renderItem={renderNewsItem}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <View style={[styles.emptyIconWrap, { backgroundColor: theme.cardBackground }]}>
                <Feather name="rss" size={32} color={theme.secondaryText} />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                {t('profile.platformNews')}: {t('common.empty')}
              </Text>
              <Text style={[styles.emptySub, { color: theme.secondaryText }]}>
                Tizimdagi muhim e'lonlar va yangilanishlar shu yerda yig'iladi
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  headerBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '800',
  },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  markAllText: {
    fontSize: 12,
    fontWeight: '700',
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 14,
    marginBottom: 8,
    padding: 4,
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  tabText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 32,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
    gap: 12,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: {
    flex: 1,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
  },
  unreadDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: '#10b981',
    marginTop: 6,
  },
  cardMessage: {
    fontSize: 13.5,
    lineHeight: 19,
    marginTop: 4,
  },
  cardTime: {
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 8,
  },
  newsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  newsBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  newsBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  newsFullContent: {
    fontSize: 13.5,
    lineHeight: 20,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  expandHint: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 8,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 70,
    paddingHorizontal: 28,
  },
  emptyIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
  },
});
