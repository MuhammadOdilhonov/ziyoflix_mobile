import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  DeviceEventEmitter,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Feather from '@expo/vector-icons/Feather';
import type { NavigationContainerRef } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import {
  getNotifications,
  getNotificationsWsUrl,
  getPlatformNews,
  NotificationItem,
  PlatformNewsItem,
} from '../../services/apiNotifications';
import { devicesAPI } from '../../services/apiDevices';
import type { RootStackParamList } from '../../types';
import { sanitizeHtmlText } from '../../utils/textUtils';

interface BannerToast {
  id: string;
  title: string;
  body: string;
  kind: 'notification' | 'news';
}

const LAST_NOTIF_ID_KEY = 'ziyo_last_seen_notif_id';
const LAST_NEWS_ID_KEY = 'ziyo_last_seen_news_id';

export const NOTIFICATIONS_UPDATED_EVENT = 'ziyo_notifications_updated';

export default function NotificationBanner({
  navigationRef,
}: {
  navigationRef: React.RefObject<NavigationContainerRef<RootStackParamList> | null>;
}) {
  const { user, token } = useAuth();
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<BannerToast | null>(null);
  const translateY = useRef(new Animated.Value(-160)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shownIdsRef = useRef<Set<string>>(new Set());

  const hideBanner = useCallback(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -160,
        duration: 240,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setToast(null);
    });
  }, [opacity, translateY]);

  const showBanner = useCallback(
    (item: BannerToast) => {
      if (shownIdsRef.current.has(item.id)) return;
      shownIdsRef.current.add(item.id);
      if (shownIdsRef.current.size > 100) {
        shownIdsRef.current.clear();
        shownIdsRef.current.add(item.id);
      }

      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
      }

      setToast(item);
      translateY.setValue(-160);
      opacity.setValue(0);

      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          friction: 7,
          tension: 70,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();

      hideTimerRef.current = setTimeout(() => {
        hideBanner();
      }, 4800);
    },
    [hideBanner, opacity, translateY],
  );

  // Sync unread notifications + latest platform news and trigger slide-down toast when new items arrive
  const checkUpdates = useCallback(
    async (notifyIfUnseenLatest = true) => {
      if (!user || !token) return;
      const [notifs, news] = await Promise.all([getNotifications(), getPlatformNews()]);
      const unreadCount = notifs.filter((n) => !n.is_read).length;
      DeviceEventEmitter.emit(NOTIFICATIONS_UPDATED_EVENT, { unreadCount });

      if (!notifyIfUnseenLatest) return;

      const latestNotif: NotificationItem | undefined = notifs.find((n) => !n.is_read) || notifs[0];
      if (latestNotif?.id) {
        const storedNotifId = await AsyncStorage.getItem(LAST_NOTIF_ID_KEY);
        const currentKey = String(latestNotif.id);
        if (!latestNotif.is_read && storedNotifId !== currentKey) {
          await AsyncStorage.setItem(LAST_NOTIF_ID_KEY, currentKey);
          showBanner({
            id: `notif-${latestNotif.id}`,
            title: latestNotif.title || 'Yangi xabarnoma',
            body: latestNotif.message || "Platformada yangi bildirishnoma mavjud.",
            kind: latestNotif.category === 'site_news' ? 'news' : 'notification',
          });
          return;
        }
        if (!storedNotifId) {
          await AsyncStorage.setItem(LAST_NOTIF_ID_KEY, currentKey);
        }
      }

      const latestNews: PlatformNewsItem | undefined = news[0];
      if (latestNews?.id) {
        const storedNewsId = await AsyncStorage.getItem(LAST_NEWS_ID_KEY);
        const newsKey = String(latestNews.id);
        if (storedNewsId && storedNewsId !== newsKey) {
          await AsyncStorage.setItem(LAST_NEWS_ID_KEY, newsKey);
          showBanner({
            id: `news-${latestNews.id}`,
            title: sanitizeHtmlText(latestNews.title, 120) || 'Platforma yangiligi',
            body: sanitizeHtmlText(latestNews.short_description || latestNews.content, 160) || "Batafsil o'qish uchun bosing.",
            kind: 'news',
          });
        } else if (!storedNewsId) {
          await AsyncStorage.setItem(LAST_NEWS_ID_KEY, newsKey);
        }
      }
    },
    [showBanner, user],
  );

  useEffect(() => {
    if (!user || !token) {
      setToast(null);
      return;
    }

    let isMounted = true;
    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let pollInterval: ReturnType<typeof setInterval> | null = null;

    const connectWs = async () => {
      try {
        const [accessToken, localDeviceId] = await Promise.all([
          AsyncStorage.getItem('access'),
          devicesAPI.getOrCreateDeviceId(),
        ]);
        if (!accessToken || !isMounted) return;

        const wsUrl = getNotificationsWsUrl(accessToken, localDeviceId);
        ws = new WebSocket(wsUrl);

        ws.onmessage = async (event) => {
          try {
            const payload = JSON.parse(event.data);
            if (payload?.type === 'device_logged_out') {
              const [curFp, curPk] = await Promise.all([
                AsyncStorage.getItem('ziyo_flix_device_id'),
                AsyncStorage.getItem('ziyo_flix_device_db_id'),
              ]);
              const targetFp = payload.device_fingerprint ? String(payload.device_fingerprint) : '';
              const targetPk = payload.device_id !== undefined && payload.device_id !== null ? String(payload.device_id) : '';
              const matchesFp = Boolean(targetFp && curFp && targetFp === curFp);
              const matchesPk = Boolean(targetPk && curPk && targetPk === curPk);
              const matchesAll = !targetFp && !targetPk;
              if (matchesFp || matchesPk || matchesAll) {
                try {
                  ws?.close();
                } catch {}
                await devicesAPI.forceLocalLogoutFromKickout(payload.message);
              }
              return;
            }
            if (payload?.type === 'new_notification' && payload.data) {
              const n = payload.data as NotificationItem;
              await AsyncStorage.setItem(LAST_NOTIF_ID_KEY, String(n.id));
              showBanner({
                id: `notif-${n.id}`,
                title: n.title || 'Yangi bildirishnoma',
                body: n.message || '',
                kind: n.category === 'site_news' ? 'news' : 'notification',
              });
              checkUpdates(false);
            } else if (payload?.type === 'unread_count') {
              DeviceEventEmitter.emit(NOTIFICATIONS_UPDATED_EVENT, {
                unreadCount: Number(payload.count || 0),
              });
            } else if (payload?.type === 'unread_notifications' && Array.isArray(payload.data)) {
              DeviceEventEmitter.emit(NOTIFICATIONS_UPDATED_EVENT, {
                unreadCount: payload.data.length,
              });
              const first = payload.data[0] as NotificationItem | undefined;
              if (first?.id) {
                const stored = await AsyncStorage.getItem(LAST_NOTIF_ID_KEY);
                if (stored !== String(first.id)) {
                  await AsyncStorage.setItem(LAST_NOTIF_ID_KEY, String(first.id));
                  showBanner({
                    id: `notif-${first.id}`,
                    title: first.title || 'Yangi xabarnoma',
                    body: first.message || '',
                    kind: first.category === 'site_news' ? 'news' : 'notification',
                  });
                }
              }
            }
          } catch {
            // ignore non-JSON frames
          }
        };

        ws.onclose = () => {
          if (isMounted) {
            reconnectTimer = setTimeout(connectWs, 12000);
          }
        };

        ws.onerror = () => {
          // handled silently; REST poll remains active
        };
      } catch {
        // silent fallback
      }
    };

    checkUpdates(true);
    connectWs();
    pollInterval = setInterval(() => {
      checkUpdates(true);
    }, 30000);

    return () => {
      isMounted = false;
      if (ws) {
        try {
          ws.close();
        } catch {
          // ignore
        }
      }
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [checkUpdates, showBanner, token, user]);

  if (!toast) return null;

  const handlePress = () => {
    hideBanner();
    try {
      navigationRef.current?.navigate('Notifications');
    } catch {
      // ignore navigation timing error
    }
  };

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        {
          top: Math.max(insets.top, 8) + 6,
          opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      <TouchableOpacity activeOpacity={0.92} onPress={handlePress} style={styles.card}>
        <View style={styles.leftIconWrap}>
          <Image
            source={require('../../../assets/Ziyo-Flix-Logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        <View style={styles.textCol}>
          <View style={styles.topRow}>
            <View style={styles.brandBadge}>
              <Feather
                name={toast.kind === 'news' ? 'rss' : 'bell'}
                size={11}
                color="#10b981"
              />
              <Text style={styles.brandTitle}>ZiyoFlix</Text>
            </View>
            <Text style={styles.timeText}>hozir</Text>
          </View>
          <Text style={styles.msgTitle} numberOfLines={1}>
            {toast.title}
          </Text>
          {Boolean(toast.body) && (
            <Text style={styles.msgBody} numberOfLines={2}>
              {toast.body}
            </Text>
          )}
        </View>

        <TouchableOpacity
          onPress={hideBanner}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={styles.closeBtn}
        >
          <Feather name="x" size={16} color="#94a3b8" />
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 99999,
    elevation: 20,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.96)',
    borderRadius: 18,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.45)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
  },
  leftIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  logo: {
    width: 24,
    height: 24,
  },
  textCol: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  brandTitle: {
    color: '#10b981',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  timeText: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '500',
  },
  msgTitle: {
    color: '#f8fafc',
    fontSize: 14,
    fontWeight: '700',
  },
  msgBody: {
    color: '#cbd5e1',
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
    marginLeft: 8,
  },
});
