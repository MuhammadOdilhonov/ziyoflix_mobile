// @ts-nocheck
import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Modal,
  ActivityIndicator,
  RefreshControl,
  DeviceEventEmitter,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { devicesAPI } from '../../services/apiDevices';
import { BaseUrlReels } from '../../services/apiService';
import {
  getDailyPlan,
  getGameProfile,
  getLeaderboard,
  getUserOverview,
} from '../../services/apiGamification';
import { getWalletBalance } from '../../services/apiProfile';
import { NOTIFICATIONS_UPDATED_EVENT } from '../../components/common/NotificationBanner';
import {
  ActivityCalendarModal,
} from '../../components/common/MutolaaProgressWidgets';
import {
  calculateLevelProgress,
  DAILY_GOAL_MINUTES,
  DAILY_PROGRESS_EVENT,
  getDailyWatchProgress,
  type DailyProgressState,
} from '../../utils/dailyProgress';

function resolveAvatar(avatar?: string | null): string | null {
  if (!avatar) return null;
  if (avatar.startsWith('http://') || avatar.startsWith('https://')) return avatar;
  return avatar.startsWith('/') ? `${BaseUrlReels}${avatar}` : `${BaseUrlReels}/${avatar}`;
}

export default function ProfileScreen() {
  const { user, logout, isAuthenticated } = useAuth();
  const { theme, isDarkMode, toggleTheme } = useTheme();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [xp, setXp] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [balance, setBalance] = useState<number | string>(0);
  const [myRank, setMyRank] = useState<number | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [dailyProgress, setDailyProgress] = useState<DailyProgressState>({
    dateKey: '',
    watchedSeconds: 0,
    watchedMinutes: 0,
    goalMinutes: DAILY_GOAL_MINUTES,
    progressRatio: 0,
    percent: 0,
    isGoalMet: false,
    activeDays: [],
  });
  const [calendarOpen, setCalendarOpen] = useState(false);

  const loadStats = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const [localDaily, overview, gameProf, plan, walletRes, lbRes] = await Promise.all([
        getDailyWatchProgress(),
        getUserOverview().catch(() => null),
        getGameProfile().catch(() => null),
        getDailyPlan().catch(() => null),
        getWalletBalance().catch(() => null),
        getLeaderboard('overall', 'week').catch(() => null),
      ]);

      // Merge watched minutes from local tracker and backend daily plan
      const planMins = Number(plan?.active_minutes || 0);
      const mergedMins = Math.max(localDaily.watchedMinutes, planMins);
      const mergedRatio = Math.min(1, mergedMins / DAILY_GOAL_MINUTES);
      setDailyProgress({
        ...localDaily,
        watchedMinutes: mergedMins,
        progressRatio: mergedRatio,
        percent: Math.round(mergedRatio * 100),
        isGoalMet: mergedMins >= DAILY_GOAL_MINUTES,
      });

      const resolvedXp = Number(gameProf?.xp ?? overview?.stats?.videos_watched * 40 ?? 0);
      const resolvedStreak = Number(gameProf?.streak_days ?? (localDaily.activeDays.length || 0));
      setXp(resolvedXp);
      setStreak(resolvedStreak);

      if (walletRes) {
        setBalance(walletRes.balance ?? walletRes.calculated_balance ?? 0);
      } else if (overview?.stats?.wallet_balance !== undefined) {
        setBalance(overview.stats.wallet_balance);
      }

      if (lbRes?.my_rank) {
        setMyRank(lbRes.my_rank);
      } else if (lbRes?.results) {
        const me = lbRes.results.find((r) => r.is_me);
        setMyRank(me?.rank ?? 4);
      } else {
        setMyRank(4);
      }
    } catch (e) {
      console.warn('Profile stats load error:', e);
    } finally {
      setRefreshing(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadStats();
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
    return () => {
      sub.remove();
      progSub.remove();
    };
  }, [loadStats]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      const deviceId = await devicesAPI.getCurrentDeviceDbId();
      if (deviceId) {
        await devicesAPI.logoutDevice(deviceId);
      }
    } catch (error) {
      console.warn('Logout sequence ignored error:', error);
    } finally {
      const keys = await AsyncStorage.getAllKeys();
      const keysToKeep = ['alreadyLaunched', 'theme', 'theme_preference', 'ziyo_flix_device_id'];
      const keysToRemove = keys.filter((key) => !keysToKeep.includes(key));
      if (keysToRemove.length > 0) {
        await AsyncStorage.multiRemove(keysToRemove);
      }
      setIsLoggingOut(false);
      logout();
    }
  };

  const avatarUri = resolveAvatar(user?.avatar);
  const fullName =
    [user?.first_name, user?.last_name].filter(Boolean).join(' ').trim() ||
    user?.username ||
    'Foydalanuvchi';

  const levelInfo = calculateLevelProgress(xp);

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
        <View style={styles.topBar}>
          <TouchableOpacity
            style={[styles.iconBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
            onPress={() => navigation.canGoBack() && navigation.goBack()}
          >
            <Feather name="arrow-left" size={20} color={theme.text} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.iconBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
            onPress={toggleTheme}
          >
            <Feather name={isDarkMode ? 'sun' : 'moon'} size={18} color={theme.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.guestWrap}>
          <View style={[styles.guestCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
            <View style={[styles.guestIconCircle, { backgroundColor: 'rgba(16, 185, 129, 0.14)' }]}>
              <Feather name="user" size={40} color={theme.primary} />
            </View>
            <Text style={[styles.guestTitle, { color: theme.text }]}>Hisobingizga kiring</Text>
            <Text style={[styles.guestSub, { color: theme.secondaryText }]}>
              Kurslar, XP tahlili, hamyon va bildirishnomalardan foydalanish uchun tizimga kiring.
            </Text>

            <TouchableOpacity
              style={[styles.guestPrimaryBtn, { backgroundColor: theme.primary }]}
              onPress={() => navigation.navigate('Login')}
            >
              <Text style={styles.guestPrimaryText}>Tizimga kirish</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.guestSecondaryBtn, { borderColor: theme.border }]}
              onPress={() => navigation.navigate('Register')}
            >
              <Text style={[styles.guestSecondaryText, { color: theme.text }]}>Ro'yxatdan o'tish</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const bentoActions = [
    { title: 'Umumiy analiz', sub: 'Kunlik maqsad & XP', icon: 'bar-chart-2', color: '#10b981', screen: 'StudentOverview' },
    { title: "Ko'nikmalar", sub: "O'zlashtirish darajasi", icon: 'trending-up', color: '#38bdf8', screen: 'Skills' },
    { title: "Reyting & Do'stlar", sub: 'Haftalik yetakchilar', icon: 'award', color: '#f59e0b', screen: 'Leaderboard' },
    { title: 'Nishonlar', sub: 'Yutuq va mukofotlar', icon: 'shield', color: '#a855f7', screen: 'Achievements' },
    { title: 'ZiyoFlix Market', sub: "XP ga sovg'alar", icon: 'shopping-bag', color: '#06b6d4', screen: 'Market' },
    {
      title: 'Bildirishnomalar',
      sub: 'Yangilik & Xabarlar',
      icon: 'bell',
      color: '#ec4899',
      badge: unreadCount > 0 ? unreadCount : undefined,
      screen: 'Notifications',
    },
  ];

  const learningMenu = [
    { title: 'Mening obunalarim', icon: 'users', color: '#10b981', screen: 'MySubscriptions' },
    { title: 'Video darsliklarim', icon: 'play-circle', color: '#3b82f6', screen: 'PurchasedCourses' },
    { title: 'Saqlanganlar', icon: 'bookmark', color: '#f43f5e', screen: 'SavedReels' },
    { title: 'Yuborilgan vazifalar', icon: 'file-text', color: '#14b8a6', screen: 'SubmittedAssignments' },
    { title: 'Test natijalari', icon: 'check-square', color: '#6366f1', screen: 'TestResults' },
    { title: 'Sertifikatlarim', icon: 'award', color: '#eab308', screen: 'Certificates' },
    { title: 'Like & Izohlar', icon: 'heart', color: '#ef4444', screen: 'LikesComments' },
    { title: 'Platforma yangiliklari', icon: 'rss', color: '#22c55e', screen: 'PlatformNews' },
  ];

  const accountMenu = [
    { title: 'Hamyon (FixCoin)', icon: 'credit-card', color: '#0ea5e9', screen: 'Wallet' },
    { title: 'QR-kod skaneri', icon: 'maximize', color: '#10b981', screen: 'QRScanner' },
    { title: 'Sozlamalar', icon: 'settings', color: '#94a3b8', screen: 'Settings' },
  ];

  const nextLevelStepXp = Math.round(levelInfo.requiredForNext * 1.3);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
      {/* Fixed Clean Top Bar */}
      <View style={[styles.topBar, { borderBottomColor: theme.border }]}>
        <TouchableOpacity
          style={[styles.iconBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
          onPress={() => navigation.canGoBack() && navigation.goBack()}
        >
          <Feather name="arrow-left" size={20} color={theme.text} />
        </TouchableOpacity>

        <Text style={[styles.headerBrand, { color: theme.text }]}>Profil</Text>

        <View style={styles.topRightActions}>
          <TouchableOpacity
            style={[styles.iconBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
            onPress={() => navigation.navigate('Notifications')}
          >
            <Feather name="bell" size={18} color={theme.text} />
            {unreadCount > 0 && <View style={styles.bellDot} />}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.iconBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
            onPress={toggleTheme}
          >
            <Feather name={isDarkMode ? 'sun' : 'moon'} size={18} color={theme.text} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.iconBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
            onPress={() => navigation.navigate('Settings')}
          >
            <Feather name="settings" size={18} color={theme.text} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadStats();
            }}
            tintColor={theme.primary}
          />
        }
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 14,
          paddingBottom: Math.max(insets.bottom, 24) + 32,
          gap: 16,
        }}
      >
        {/* Sleek Gradient Hero Card */}
        <LinearGradient
          colors={isDarkMode ? ['#064e3b', '#0f172a'] : ['#059669', '#047857']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.heroRow}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => navigation.navigate('Settings')}
              style={styles.avatarRing}
            >
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={styles.heroAvatar} />
              ) : (
                <View style={[styles.heroAvatar, styles.avatarFallback]}>
                  <Text style={styles.avatarLetter}>{fullName.charAt(0).toUpperCase()}</Text>
                </View>
              )}
              <View style={styles.editBadge}>
                <Feather name="edit-2" size={11} color="#fff" />
              </View>
            </TouchableOpacity>

            <View style={styles.heroInfo}>
              <Text style={styles.heroName} numberOfLines={1}>{fullName}</Text>
              <Text style={styles.heroUsername} numberOfLines={1}>@{user?.username || 'user'}</Text>
              {Boolean(user?.email) && (
                <Text style={styles.heroEmail} numberOfLines={1}>{user.email}</Text>
              )}
            </View>
          </View>

          <View style={styles.statStrip}>
            <View style={styles.statCell}>
              <View style={styles.statValueRow}>
                <Ionicons name="flash" size={14} color="#fde047" />
                <Text style={styles.statNum}>{xp.toLocaleString()}</Text>
              </View>
              <Text style={styles.statLabel}>Jami XP</Text>
            </View>

            <View style={styles.statDivider} />

            <TouchableOpacity style={styles.statCell} onPress={() => setCalendarOpen(true)}>
              <View style={styles.statValueRow}>
                <Ionicons name="flame" size={14} color="#fb923c" />
                <Text style={styles.statNum}>{streak} kun</Text>
              </View>
              <Text style={styles.statLabel}>Faollik</Text>
            </TouchableOpacity>

            <View style={styles.statDivider} />

            <TouchableOpacity style={styles.statCell} onPress={() => navigation.navigate('Wallet')}>
              <View style={styles.statValueRow}>
                <Ionicons name="wallet" size={14} color="#34d399" />
                <Text style={styles.statNum}>{balance}</Text>
              </View>
              <Text style={styles.statLabel}>FixCoin</Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>

        {/* Mutolaa-style Elongated Glowing 25-Min Daily Video Goal Card */}
        <View style={[styles.goalCard, { backgroundColor: theme.cardBackground, borderColor: 'rgba(34, 197, 94, 0.38)' }]}>
          <View style={styles.goalHeaderRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
              <View style={[styles.goalIconBubble, { backgroundColor: dailyProgress.isGoalMet ? '#22c55e' : 'rgba(34, 197, 94, 0.16)' }]}>
                <Feather name={dailyProgress.isGoalMet ? 'check' : 'clock'} size={15} color={dailyProgress.isGoalMet ? '#fff' : '#22c55e'} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.goalTitle, { color: theme.text }]}>
                  {dailyProgress.isGoalMet ? 'Bugungi reja bajarildi' : 'Kunlik video rejasi (25 min)'}
                </Text>
                <Text style={[styles.goalSub, { color: '#4ade80' }]}>
                  Bugun: {dailyProgress.watchedMinutes} / {DAILY_GOAL_MINUTES} daqiqa
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => setCalendarOpen(true)}
              style={styles.streakPillBtn}
            >
              <Ionicons name="flame" size={14} color="#fb923c" />
              <Text style={styles.streakPillText}>Faollik</Text>
            </TouchableOpacity>
          </View>

          {/* Elongated Glowing Bar */}
          <View style={styles.glowTrackWrap}>
            <LinearGradient
              colors={['#84cc16', '#22c55e']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[
                styles.glowFillBar,
                { width: `${Math.max(4, dailyProgress.percent)}%` },
              ]}
            />
          </View>
        </View>

        {/* Inline Rank + Level XP Progression (Stays on Profile — 300 XP +30% per level) */}
        <View style={[styles.levelRankCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
          <View style={styles.levelTopRow}>
            <View style={styles.levelBadgePill}>
              <Ionicons name="trophy" size={14} color="#facc15" />
              <Text style={styles.levelBadgeText}>{levelInfo.level}-daraja</Text>
            </View>

            <View style={styles.inlineRankBadge}>
              <Feather name="award" size={13} color="#38bdf8" />
              <Text style={styles.inlineRankText}>
                Reyting: #{myRank ?? '—'} o'rin
              </Text>
            </View>
          </View>

          <View style={styles.levelProgressMeta}>
            <Text style={[styles.levelXpText, { color: theme.text }]}>
              {levelInfo.xpInLevel} / {levelInfo.requiredForNext} XP
            </Text>
            <Text style={[styles.levelPctText, { color: theme.primary }]}>
              {levelInfo.percent}%
            </Text>
          </View>

          <View style={[styles.levelBarTrack, { backgroundColor: theme.border }]}>
            <LinearGradient
              colors={['#38bdf8', '#10b981']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.levelBarFill, { width: `${Math.max(4, levelInfo.percent)}%` }]}
            />
          </View>

          <Text style={[styles.levelHintText, { color: theme.secondaryText }]}>
            Keyingi ({levelInfo.level + 1}-daraja) talabi: {nextLevelStepXp} XP (+30% o'sish)
          </Text>
        </View>

        {/* Bento Grid: Student Dashboard & Quick Hub */}
        <View>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>O'quvchi paneli</Text>
          <View style={styles.bentoGrid}>
            {bentoActions.map((card) => (
              <TouchableOpacity
                key={card.title}
                activeOpacity={0.85}
                onPress={() => navigation.navigate(card.screen)}
                style={[styles.bentoCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
              >
                <View style={styles.bentoTop}>
                  <View style={[styles.bentoIconWrap, { backgroundColor: `${card.color}20` }]}>
                    <Feather name={card.icon as any} size={18} color={card.color} />
                  </View>
                  {typeof card.badge === 'number' && card.badge > 0 && (
                    <View style={styles.bentoBadge}>
                      <Text style={styles.bentoBadgeText}>{card.badge}</Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.bentoTitle, { color: theme.text }]} numberOfLines={1}>{card.title}</Text>
                <Text style={[styles.bentoSub, { color: theme.secondaryText }]} numberOfLines={1}>{card.sub}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Learning Activity Menu */}
        <View>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Ta'lim va natijalar</Text>
          <View style={[styles.menuCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
            {learningMenu.map((item, idx) => (
              <TouchableOpacity
                key={item.title}
                activeOpacity={0.78}
                onPress={() => navigation.navigate(item.screen)}
                style={[
                  styles.menuRow,
                  idx < learningMenu.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: theme.border,
                  },
                ]}
              >
                <View style={[styles.menuIconBox, { backgroundColor: `${item.color}1E` }]}>
                  <Feather name={item.icon as any} size={17} color={item.color} />
                </View>
                <Text style={[styles.menuRowTitle, { color: theme.text }]}>{item.title}</Text>
                <Feather name="chevron-right" size={18} color={theme.secondaryText} />
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Account & Tools Menu */}
        <View>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Hisob va xavfsizlik</Text>
          <View style={[styles.menuCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
            {accountMenu.map((item) => (
              <TouchableOpacity
                key={item.title}
                activeOpacity={0.78}
                onPress={() => navigation.navigate(item.screen)}
                style={[styles.menuRow, { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.border }]}
              >
                <View style={[styles.menuIconBox, { backgroundColor: `${item.color}1E` }]}>
                  <Feather name={item.icon as any} size={17} color={item.color} />
                </View>
                <Text style={[styles.menuRowTitle, { color: theme.text }]}>{item.title}</Text>
                <Feather name="chevron-right" size={18} color={theme.secondaryText} />
              </TouchableOpacity>
            ))}

            <TouchableOpacity activeOpacity={0.78} onPress={handleLogout} style={styles.menuRow}>
              <View style={[styles.menuIconBox, { backgroundColor: 'rgba(239, 68, 68, 0.14)' }]}>
                <Feather name="log-out" size={17} color="#ef4444" />
              </View>
              <Text style={[styles.menuRowTitle, { color: '#ef4444' }]}>Tizimdan chiqish</Text>
              <Feather name="chevron-right" size={18} color="#ef4444" />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Mutolaa-style Activity Calendar Modal */}
      <ActivityCalendarModal
        visible={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        streakDays={streak}
        totalXp={xp}
        activeDays={dailyProgress.activeDays}
      />

      <Modal transparent visible={isLoggingOut} animationType="fade">
        <View style={styles.logoutOverlay}>
          <View style={[styles.logoutBox, { backgroundColor: theme.cardBackground }]}>
            <ActivityIndicator size="large" color={theme.primary} />
            <Text style={[styles.logoutText, { color: theme.text }]}>Chiqilmoqda...</Text>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerBrand: { fontSize: 18, fontWeight: '800' },
  topRightActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellDot: {
    position: 'absolute',
    top: 7,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ef4444',
  },
  heroCard: {
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatarRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2.5,
    borderColor: '#34d399',
    padding: 2,
    position: 'relative',
  },
  heroAvatar: { width: '100%', height: '100%', borderRadius: 32 },
  avatarFallback: { backgroundColor: '#10b981', alignItems: 'center', justifyContent: 'center' },
  avatarLetter: { color: '#ffffff', fontSize: 24, fontWeight: '900' },
  editBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#10b981',
    borderWidth: 2,
    borderColor: '#064e3b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroInfo: { flex: 1 },
  heroName: { color: '#ffffff', fontSize: 18, fontWeight: '900' },
  heroUsername: { color: '#a7f3d0', fontSize: 13, fontWeight: '700', marginTop: 2 },
  heroEmail: { color: 'rgba(255, 255, 255, 0.72)', fontSize: 12, marginTop: 2 },
  statStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(2, 6, 23, 0.35)',
    borderRadius: 15,
    paddingVertical: 11,
    marginTop: 14,
  },
  statCell: { flex: 1, alignItems: 'center' },
  statValueRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  statNum: { color: '#ffffff', fontSize: 14.5, fontWeight: '800' },
  statLabel: { color: 'rgba(255, 255, 255, 0.7)', fontSize: 11, marginTop: 2, fontWeight: '600' },
  statDivider: { width: 1, height: 24, backgroundColor: 'rgba(255, 255, 255, 0.14)' },

  // Mutolaa Elongated Daily Bar Card
  goalCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  goalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  goalIconBubble: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalTitle: { fontSize: 14.5, fontWeight: '800' },
  goalSub: { fontSize: 12, fontWeight: '700', marginTop: 1 },
  streakPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(251, 146, 60, 0.16)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  streakPillText: { color: '#fb923c', fontSize: 12, fontWeight: '800' },
  glowTrackWrap: {
    height: 11,
    borderRadius: 6,
    backgroundColor: 'rgba(34, 197, 94, 0.16)',
    overflow: 'hidden',
  },
  glowFillBar: {
    height: '100%',
    borderRadius: 6,
    shadowColor: '#22c55e',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 8,
    elevation: 6,
  },

  // Inline Rank & 300+30% Level Progress Card
  levelRankCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  levelTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  levelBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(250, 204, 21, 0.16)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  levelBadgeText: { color: '#facc15', fontSize: 13, fontWeight: '800' },
  inlineRankBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  inlineRankText: { color: '#38bdf8', fontSize: 12.5, fontWeight: '800' },
  levelProgressMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  levelXpText: { fontSize: 13.5, fontWeight: '700' },
  levelPctText: { fontSize: 13, fontWeight: '800' },
  levelBarTrack: { height: 8, borderRadius: 4, overflow: 'hidden' },
  levelBarFill: { height: '100%', borderRadius: 4 },
  levelHintText: { fontSize: 11.5 },

  sectionTitle: { fontSize: 16, fontWeight: '800', marginBottom: 10 },
  bentoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  bentoCard: { width: '48.4%', borderRadius: 16, borderWidth: 1, padding: 14 },
  bentoTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  bentoIconWrap: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  bentoBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#ef4444',
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bentoBadgeText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  bentoTitle: { fontSize: 14, fontWeight: '800' },
  bentoSub: { fontSize: 11.5, marginTop: 2 },
  menuCard: { borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
  menuRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 13, gap: 12 },
  menuIconBox: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  menuRowTitle: { flex: 1, fontSize: 14.5, fontWeight: '700' },
  guestWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  guestCard: { width: '100%', borderRadius: 22, borderWidth: 1, padding: 24, alignItems: 'center' },
  guestIconCircle: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  guestTitle: { fontSize: 20, fontWeight: '800', marginBottom: 8 },
  guestSub: { fontSize: 13.5, textAlign: 'center', lineHeight: 20, marginBottom: 22 },
  guestPrimaryBtn: { width: '100%', paddingVertical: 14, borderRadius: 14, alignItems: 'center', marginBottom: 10 },
  guestPrimaryText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  guestSecondaryBtn: { width: '100%', paddingVertical: 14, borderRadius: 14, borderWidth: 1, alignItems: 'center' },
  guestSecondaryText: { fontSize: 15, fontWeight: '700' },
  logoutOverlay: { flex: 1, backgroundColor: 'rgba(2, 6, 23, 0.65)', alignItems: 'center', justifyContent: 'center' },
  logoutBox: { paddingHorizontal: 28, paddingVertical: 22, borderRadius: 18, alignItems: 'center', gap: 12 },
  logoutText: { fontSize: 15, fontWeight: '700' },
});
