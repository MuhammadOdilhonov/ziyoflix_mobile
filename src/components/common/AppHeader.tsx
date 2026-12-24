import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, DeviceEventEmitter } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { BaseUrlReels } from '../../services/apiService';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { NOTIFICATIONS_UPDATED_EVENT } from './NotificationBanner';
import { MutolaaCircleRing } from './MutolaaProgressWidgets';
import {
  DAILY_PROGRESS_EVENT,
  getDailyWatchProgress,
  type DailyProgressState,
} from '../../utils/dailyProgress';

function resolveAvatar(avatar?: string | null): string | null {
  if (!avatar) return null;
  if (avatar.startsWith('http://') || avatar.startsWith('https://')) return avatar;
  return avatar.startsWith('/') ? `${BaseUrlReels}${avatar}` : `${BaseUrlReels}/${avatar}`;
}

export default function AppHeader({ transparent = true }: { transparent?: boolean }) {
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const { theme, isDarkMode } = useTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [unreadCount, setUnreadCount] = useState(0);
  const [dailyProgress, setDailyProgress] = useState<DailyProgressState | null>(null);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(
      NOTIFICATIONS_UPDATED_EVENT,
      (payload?: { unreadCount?: number }) => {
        if (typeof payload?.unreadCount === 'number') {
          setUnreadCount(payload.unreadCount);
        }
      },
    );
    const progSub = DeviceEventEmitter.addListener(
      DAILY_PROGRESS_EVENT,
      (nextState?: DailyProgressState) => {
        if (nextState) setDailyProgress(nextState);
      },
    );
    getDailyWatchProgress().then(setDailyProgress).catch(() => {});
    return () => {
      sub.remove();
      progSub.remove();
    };
  }, []);

  const avatarUri = resolveAvatar(user?.avatar);
  const iconBtnBg = isDarkMode ? 'rgba(30, 41, 59, 0.72)' : 'rgba(241, 245, 249, 0.95)';
  const iconBtnBorder = isDarkMode ? 'rgba(148, 163, 184, 0.16)' : 'rgba(15, 23, 42, 0.08)';
  const headerBg = transparent
    ? isDarkMode
      ? 'rgba(11, 18, 32, 0.94)'
      : 'rgba(255, 255, 255, 0.94)'
    : theme.headerBackground;

  return (
    <View
      style={[
        styles.wrapper,
        {
          paddingTop: Math.max(insets.top, 8),
          backgroundColor: headerBg,
          borderBottomColor: theme.border,
        },
      ]}
    >
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.logo}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Home')}
        >
          <Image
            source={require('../../../assets/Ziyo-Flix-Logo.png')}
            style={styles.logoImg}
            resizeMode="contain"
          />
          <View style={styles.brandTextWrap}>
            <Text style={styles.ziyoText}>Ziyo</Text>
            <Text style={styles.flixText}>Flix</Text>
          </View>
        </TouchableOpacity>

        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.iconBtn, { backgroundColor: iconBtnBg, borderColor: iconBtnBorder }]}
            activeOpacity={0.8}
            onPress={() => navigation.navigate('Search')}
          >
            <Feather name="search" color={theme.text} size={18} />
          </TouchableOpacity>

          {user ? (
            <>
              <TouchableOpacity
                style={[styles.iconBtn, { backgroundColor: iconBtnBg, borderColor: iconBtnBorder }]}
                activeOpacity={0.8}
                onPress={() => navigation.navigate('Notifications')}
              >
                <Feather name="bell" color={theme.text} size={18} />
                {unreadCount > 0 && (
                  <View style={styles.unreadBadge}>
                    <Text style={styles.unreadBadgeText}>
                      {unreadCount > 9 ? '9+' : String(unreadCount)}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>

              {/* Mutolaa-style 25-min Daily Goal Ring beside Profile */}
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => navigation.navigate('Activity')}
                style={{ marginRight: 2 }}
              >
                <MutolaaCircleRing
                  size={38}
                  strokeWidth={3.5}
                  progressRatio={dailyProgress?.progressRatio ?? 0}
                  isGoalMet={Boolean(dailyProgress?.isGoalMet)}
                  watchedMinutes={dailyProgress?.watchedMinutes ?? 0}
                />
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => navigation.navigate('Profile')}
                style={[styles.avatarBtn, { borderColor: theme.primary }]}
              >
                {avatarUri ? (
                  <Image source={{ uri: avatarUri }} style={styles.avatar} />
                ) : (
                  <View style={[styles.avatar, { alignItems: 'center', justifyContent: 'center', backgroundColor: theme.primary }]}>
                    <Feather name="user" size={16} color="#ffffff" />
                  </View>
                )}
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              style={[styles.loginBtn, { backgroundColor: theme.primary }]}
              activeOpacity={0.85}
              onPress={() => navigation.navigate('Profile')}
            >
              <Feather name="log-in" size={15} color="#ffffff" />
              <Text style={styles.loginBtnText}>{t('header.login')}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logoImg: {
    width: 34,
    height: 34,
    borderRadius: 10,
  },
  brandTextWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ziyoText: {
    fontWeight: '900',
    fontSize: 21,
    letterSpacing: -0.3,
    color: '#22c55e',
  },
  flixText: {
    fontWeight: '900',
    fontSize: 21,
    letterSpacing: -0.3,
    color: '#3b82f6',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  unreadBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#ef4444',
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#0b1220',
  },
  unreadBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800',
  },
  avatarBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    padding: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
  },
  loginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  loginBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },
});
