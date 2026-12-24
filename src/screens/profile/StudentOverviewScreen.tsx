import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  getDailyPlan,
  getGameProfile,
  getPlatformNews,
  getUserOverview,
  type DailyPlan,
  type GameProfile,
  type PlatformNewsItem,
  type UserOverviewResponse,
} from '../../services/apiGamification';

export default function StudentOverviewScreen() {
  const { theme, isDarkMode } = useTheme();
  const { t, language } = useLanguage();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();

  const [overview, setOverview] = useState<UserOverviewResponse | null>(null);
  const [game, setGame] = useState<GameProfile | null>(null);
  const [plan, setPlan] = useState<DailyPlan | null>(null);
  const [news, setNews] = useState<PlatformNewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [ov, gp, dp, nw] = await Promise.all([
        getUserOverview(),
        getGameProfile(),
        getDailyPlan(),
        getPlatformNews(),
      ]);
      setOverview(ov);
      setGame(gp);
      setPlan(dp);
      setNews(nw);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData, language]);

  const stats = overview?.stats;
  const planPercent = plan
    ? Math.min(100, Math.round((plan.active_minutes / Math.max(1, plan.target_minutes)) * 100))
    : 0;
  const watchMinutes = stats ? Math.round((stats.seconds_watched || 0) / 60) : 0;

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 8) + 6, borderBottomColor: theme.border }]}>
        <TouchableOpacity style={[styles.backBtn, { backgroundColor: theme.cardBackground }]} onPress={() => navigation.goBack()}>
          <Feather name="arrow-left" size={20} color={theme.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>{t('overview.title')}</Text>
          <Text style={[styles.headerSub, { color: theme.secondaryText }]}>{t('overview.sub')}</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: Math.max(insets.bottom, 20) + 20, gap: 16 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} tintColor={theme.primary} />
        }
      >
        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={theme.primary} />
          </View>
        ) : (
          <>
            {/* Learning Stats Grid (from real /api/user/overview/) */}
            <View style={styles.grid}>
              {[
                { label: t('overview.watched'), value: stats?.videos_watched ?? 0, icon: 'play-circle', color: '#10b981' },
                { label: t('overview.watchTime'), value: `${watchMinutes} min`, icon: 'clock', color: '#3b82f6' },
                {
                  label: t('overview.avgTest'),
                  value: stats?.avg_test_score != null ? `${stats.avg_test_score}%` : `${stats?.tests_attempts ?? 0}`,
                  icon: 'check-square',
                  color: '#8b5cf6',
                },
                { label: t('overview.tasksCerts'), value: `${stats?.assignments_submitted ?? 0} / ${stats?.certificates_count ?? 0}`, icon: 'award', color: '#f59e0b' },
              ].map((card) => (
                <View key={card.label} style={[styles.metricCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
                  <View style={[styles.metricIcon, { backgroundColor: `${card.color}20` }]}>
                    <Feather name={card.icon as any} size={18} color={card.color} />
                  </View>
                  <Text style={[styles.metricValue, { color: theme.text }]}>{card.value}</Text>
                  <Text style={[styles.metricLabel, { color: theme.secondaryText }]}>{card.label}</Text>
                </View>
              ))}
            </View>

            {/* Gamification / Wallet Strip */}
            <View style={[styles.panel, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
              <Text style={[styles.panelTitle, { color: theme.text }]}>{t('overview.balanceLevel')}</Text>
              <View style={styles.balanceRow}>
                <View style={styles.balanceBox}>
                  <Text style={[styles.balanceLabel, { color: theme.secondaryText }]}>FixCoin</Text>
                  <Text style={[styles.balanceVal, { color: '#3b82f6' }]}>
                    {Number(stats?.wallet_balance ?? 0).toLocaleString()}
                  </Text>
                </View>
                <View style={[styles.vDivider, { backgroundColor: theme.border }]} />
                <View style={styles.balanceBox}>
                  <Text style={[styles.balanceLabel, { color: theme.secondaryText }]}>ZiyoCoin</Text>
                  <Text style={[styles.balanceVal, { color: '#10b981' }]}>
                    {game ? game.ziyo_coin_balance.toLocaleString() : '0'}
                  </Text>
                </View>
                <View style={[styles.vDivider, { backgroundColor: theme.border }]} />
                <View style={styles.balanceBox}>
                  <Text style={[styles.balanceLabel, { color: theme.secondaryText }]}>Daraja / XP</Text>
                  <Text style={[styles.balanceVal, { color: '#f59e0b' }]}>
                    {game ? `Lv ${game.level}` : 'Lv 1'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Daily Plan */}
            <View style={[styles.panel, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
              <View style={styles.panelHeadRow}>
                <Text style={[styles.panelTitle, { color: theme.text }]}>Kunlik reja</Text>
                <Text style={{ color: theme.primary, fontWeight: '800', fontSize: 13 }}>{planPercent}%</Text>
              </View>
              {plan ? (
                <>
                  <Text style={[styles.panelSub, { color: theme.secondaryText }]}>
                    {plan.active_minutes} / {plan.target_minutes} daqiqa faol o'qish
                  </Text>
                  <View style={[styles.progressBg, { backgroundColor: isDarkMode ? '#1e293b' : '#e2e8f0' }]}>
                    <View style={[styles.progressFill, { width: `${planPercent}%`, backgroundColor: theme.primary }]} />
                  </View>
                  {(plan.tasks || []).map((t) => (
                    <View key={t.id} style={styles.taskRow}>
                      <Feather
                        name={t.completed ? 'check-circle' : 'circle'}
                        size={16}
                        color={t.completed ? '#10b981' : theme.secondaryText}
                      />
                      <Text style={[styles.taskText, { color: theme.text }]}>{t.title}</Text>
                    </View>
                  ))}
                </>
              ) : (
                <Text style={[styles.panelSub, { color: theme.secondaryText }]}>
                  Kunlik reja ma'lumotlari darslarni ko'rish bilan yangilanadi.
                </Text>
              )}
            </View>

            {/* Student Sub-Sections */}
            <Text style={[styles.sectionHeading, { color: theme.text }]}>O'quvchi bo'limlari</Text>
            <View style={{ gap: 10 }}>
              {[
                { title: "Ko'nikmalar", sub: "Yo'nalishlar bo'yicha o'sish", icon: 'trending-up', color: '#10b981', screen: 'Skills' },
                { title: "Reyting va do'stlar", sub: 'XP jadvali va yetakchilar', icon: 'award', color: '#f59e0b', screen: 'Leaderboard' },
                { title: 'Nishonlar va kartochkalar', sub: 'Yutuqlar albomi', icon: 'star', color: '#8b5cf6', screen: 'Achievements' },
                { title: 'Ziyoflix Market', sub: "ZiyoCoin evaziga sovg'alar", icon: 'shopping-bag', color: '#0ea5e9', screen: 'Market' },
                { title: 'Platforma yangiliklari', sub: `So'nggi e'lonlar (${news.length})`, icon: 'bell', color: '#ec4899', screen: 'PlatformNews' },
              ].map((row) => (
                <TouchableOpacity
                  key={row.screen}
                  onPress={() => navigation.navigate(row.screen)}
                  activeOpacity={0.85}
                  style={[styles.navCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
                >
                  <View style={[styles.navIcon, { backgroundColor: `${row.color}20` }]}>
                    <Feather name={row.icon as any} size={18} color={row.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.navTitle, { color: theme.text }]}>{row.title}</Text>
                    <Text style={[styles.navSub, { color: theme.secondaryText }]}>{row.sub}</Text>
                  </View>
                  <Feather name="chevron-right" size={18} color={theme.secondaryText} />
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}
      </ScrollView>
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
  backBtn: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 19, fontWeight: '900' },
  headerSub: { fontSize: 12 },
  centerBox: { paddingVertical: 60, alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  metricCard: {
    width: '48%',
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 6,
  },
  metricIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  metricValue: { fontSize: 20, fontWeight: '900', marginTop: 4 },
  metricLabel: { fontSize: 12, fontWeight: '600' },
  panel: { borderRadius: 18, borderWidth: 1, padding: 16, gap: 10 },
  panelHeadRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  panelTitle: { fontSize: 16, fontWeight: '800' },
  panelSub: { fontSize: 13 },
  balanceRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  balanceBox: { flex: 1, alignItems: 'center', gap: 4 },
  balanceLabel: { fontSize: 11.5, fontWeight: '600' },
  balanceVal: { fontSize: 18, fontWeight: '900' },
  vDivider: { width: 1, height: 32 },
  progressBg: { height: 8, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
  taskRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  taskText: { fontSize: 13.5, fontWeight: '600' },
  sectionHeading: { fontSize: 17, fontWeight: '900', marginTop: 4 },
  navCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  navIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  navTitle: { fontSize: 14.5, fontWeight: '800' },
  navSub: { fontSize: 12, marginTop: 2 },
});
