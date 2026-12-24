import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Pressable,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import {
  getLeaderboard,
  type LeaderboardEntry,
  type LeaderboardResponse,
} from '../../services/apiGamification';

type LeaderboardRow = LeaderboardEntry & { level?: number };

const SCOPE_OPTIONS = [
  { id: 'overall', label: 'Umumiy reyting', labelKey: 'leaderboard.overall', icon: 'globe' },
  { id: 'friends', label: "Do'stlar orasida", labelKey: 'leaderboard.friends', icon: 'users' },
] as const;

const PERIOD_OPTIONS = [
  { id: 'week', label: 'Haftalik', labelKey: 'leaderboard.week', icon: 'calendar' },
  { id: 'month', label: 'Oylik', labelKey: 'leaderboard.month', icon: 'clock' },
  { id: 'all', label: 'Barcha vaqt', labelKey: 'leaderboard.allTime', icon: 'award' },
] as const;

function buildSampleLeaderboard(
  scope: 'overall' | 'friends',
  period: 'week' | 'month' | 'all',
  myName: string,
): LeaderboardRow[] {
  const mult = period === 'week' ? 1 : period === 'month' ? 3.6 : 12;
  const baseOverall: Array<{ id: number; name: string; baseXp: number; level: number; isMe?: boolean }> = [
    { id: 1, name: 'Azizbek Karimov', baseXp: 2480, level: 18 },
    { id: 2, name: 'Madina Rahimova', baseXp: 2210, level: 16 },
    { id: 3, name: 'Jasurbek Tursunov', baseXp: 1940, level: 15 },
    { id: 4, name: myName || 'Siz', baseXp: 1690, level: 13, isMe: true },
    { id: 5, name: 'Dilshodbek Alimov', baseXp: 1520, level: 12 },
    { id: 6, name: 'Sevara Nurmatova', baseXp: 1380, level: 11 },
    { id: 7, name: 'Sardorbek Xolov', baseXp: 1190, level: 10 },
    { id: 8, name: 'Ziyoda Qodirova', baseXp: 980, level: 9 },
  ];

  const baseFriends: Array<{ id: number; name: string; baseXp: number; level: number; isMe?: boolean }> = [
    { id: 11, name: 'Bekzod Mirzayev', baseXp: 1890, level: 14 },
    { id: 4, name: myName || 'Siz', baseXp: 1690, level: 13, isMe: true },
    { id: 12, name: 'Shahnoza Ismoilova', baseXp: 1440, level: 11 },
    { id: 13, name: 'Otabek Qosimov', baseXp: 1120, level: 9 },
    { id: 14, name: 'Nilufar Saidova', baseXp: 870, level: 8 },
  ];

  const source = scope === 'friends' ? baseFriends : baseOverall;
  return source.map((u, idx) => ({
    rank: idx + 1,
    user_id: u.id,
    name: u.name,
    xp: Math.round(u.baseXp * mult),
    level: u.level,
    is_me: u.isMe,
  }));
}

export default function LeaderboardScreen() {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();

  const [scope, setScope] = useState<'overall' | 'friends'>('overall');
  const [period, setPeriod] = useState<'week' | 'month' | 'all'>('week');
  const [openDropdown, setOpenDropdown] = useState<'scope' | 'period' | null>(null);
  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getLeaderboard(scope, period)
      .then((res) => {
        if (active) setData(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [scope, period]);

  const myDisplayName =
    [user?.first_name, user?.last_name].filter(Boolean).join(' ') ||
    user?.username ||
    'Siz';

  const isSample = !data?.results || data.results.length === 0;

  const entries = useMemo<LeaderboardRow[]>(() => {
    if (data?.results && data.results.length > 0) return data.results as LeaderboardRow[];
    return buildSampleLeaderboard(scope, period, myDisplayName);
  }, [data, scope, period, myDisplayName]);

  const topThree = entries.slice(0, 3);
  const podiumOrder = useMemo(() => {
    if (topThree.length < 3) return topThree;
    return [topThree[1], topThree[0], topThree[2]];
  }, [topThree]);

  const selectedScopeObj = SCOPE_OPTIONS.find((s) => s.id === scope);
  const selectedScopeLabel = selectedScopeObj
    ? t(selectedScopeObj.labelKey, selectedScopeObj.label)
    : t('leaderboard.overall');
  const selectedPeriodObj = PERIOD_OPTIONS.find((p) => p.id === period);
  const selectedPeriodLabel = selectedPeriodObj
    ? t(selectedPeriodObj.labelKey, selectedPeriodObj.label)
    : t('leaderboard.week');

  const myEntry = entries.find((e) => e.is_me);

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 8) + 8, borderBottomColor: theme.border }]}>
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
          onPress={() => navigation.goBack()}
        >
          <Feather name="arrow-left" size={20} color={theme.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>{t('profile.leaderboard')}</Text>
          <Text style={[styles.headerSub, { color: theme.secondaryText }]}>
            {t('profile.leaderboardSub')}
          </Text>
        </View>
        {isSample && (
          <View style={styles.samplePill}>
            <Text style={styles.samplePillText}>Namuna</Text>
          </View>
        )}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: Math.max(insets.bottom, 20) + 28 }}
      >
        {/* Two Side-by-Side Select Dropdowns */}
        <View style={styles.selectsRow}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setOpenDropdown('scope')}
            style={[styles.selectBox, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
          >
            <Text style={[styles.selectLabel, { color: theme.secondaryText }]}>{t('leaderboard.filterType', 'Saralash turi')}</Text>
            <View style={styles.selectValueRow}>
              <Feather name={scope === 'friends' ? 'users' : 'globe'} size={15} color={theme.primary} />
              <Text style={[styles.selectValue, { color: theme.text }]} numberOfLines={1}>
                {selectedScopeLabel}
              </Text>
              <Feather name="chevron-down" size={16} color={theme.secondaryText} />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setOpenDropdown('period')}
            style={[styles.selectBox, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
          >
            <Text style={[styles.selectLabel, { color: theme.secondaryText }]}>{t('leaderboard.period', "Davr oralig'i")}</Text>
            <View style={styles.selectValueRow}>
              <Feather name="calendar" size={15} color="#38bdf8" />
              <Text style={[styles.selectValue, { color: theme.text }]} numberOfLines={1}>
                {selectedPeriodLabel}
              </Text>
              <Feather name="chevron-down" size={16} color={theme.secondaryText} />
            </View>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={theme.primary} />
          </View>
        ) : (
          <>
            {/* Highlight User Position */}
            {myEntry && (
              <LinearGradient
                colors={['#065f46', '#047857']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.myBanner}
              >
                <View style={styles.myBannerLeft}>
                  <View style={styles.myRankCircle}>
                    <Text style={styles.myRankNum}>#{myEntry.rank}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.myBannerLabel}>{t('leaderboard.yourRank', "Sizning joriy o'rningiz")}</Text>
                    <Text style={styles.myBannerName} numberOfLines={1}>
                      {myEntry.name}
                    </Text>
                  </View>
                </View>
                <View style={styles.myXpBadge}>
                  <Ionicons name="flash" size={14} color="#fde047" />
                  <Text style={styles.myXpText}>{myEntry.xp.toLocaleString()} XP</Text>
                </View>
              </LinearGradient>
            )}

            {/* Top 3 Podium */}
            {podiumOrder.length >= 3 && (
              <View style={[styles.podiumCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
                <Text style={[styles.podiumHeading, { color: theme.text }]}>{t('leaderboard.topStudents', "Eng faol o'quvchilar")}</Text>
                <View style={styles.podiumRow}>
                  {podiumOrder.map((entry) => {
                    const isFirst = entry.rank === 1;
                    const isSecond = entry.rank === 2;
                    const medalColor = isFirst ? '#facc15' : isSecond ? '#cbd5e1' : '#f97316';
                    const pillarHeight = isFirst ? 86 : isSecond ? 64 : 50;

                    return (
                      <View key={`pod-${entry.user_id}`} style={styles.podiumCol}>
                        <View style={[styles.podiumAvatar, { borderColor: medalColor }]}>
                          <Text style={styles.podiumInitial}>
                            {entry.name.charAt(0).toUpperCase()}
                          </Text>
                          <View style={[styles.medalTag, { backgroundColor: medalColor }]}>
                            <Text style={styles.medalTagText}>{entry.rank}</Text>
                          </View>
                        </View>

                        <Text style={[styles.podiumName, { color: theme.text }]} numberOfLines={1}>
                          {entry.name}
                        </Text>
                        <Text style={[styles.podiumXp, { color: theme.primary }]}>
                          {entry.xp.toLocaleString()} XP
                        </Text>

                        <View
                          style={[
                            styles.podiumPillar,
                            {
                              height: pillarHeight,
                              backgroundColor: `${medalColor}22`,
                              borderColor: `${medalColor}66`,
                            },
                          ]}
                        >
                          <Ionicons name="trophy" size={isFirst ? 22 : 17} color={medalColor} />
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Full Ranked List */}
            <View style={{ gap: 10 }}>
              {entries.map((entry) => {
                const isTop3 = entry.rank <= 3;
                const badgeColor =
                  entry.rank === 1
                    ? '#facc15'
                    : entry.rank === 2
                      ? '#94a3b8'
                      : entry.rank === 3
                        ? '#f97316'
                        : theme.secondaryText;

                return (
                  <View
                    key={`row-${entry.user_id}`}
                    style={[
                      styles.rankRow,
                      {
                        backgroundColor: entry.is_me
                          ? 'rgba(16, 185, 129, 0.12)'
                          : theme.cardBackground,
                        borderColor: entry.is_me ? theme.primary : theme.border,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.rankBadgeBox,
                        { backgroundColor: isTop3 ? `${badgeColor}20` : theme.background },
                      ]}
                    >
                      <Text style={[styles.rankNum, { color: badgeColor }]}>#{entry.rank}</Text>
                    </View>

                    <View style={[styles.rowAvatar, { backgroundColor: entry.is_me ? '#10b981' : '#334155' }]}>
                      <Text style={styles.rowAvatarText}>
                        {entry.name.charAt(0).toUpperCase()}
                      </Text>
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={[styles.rankName, { color: theme.text }]} numberOfLines={1}>
                        {entry.name} {entry.is_me ? t('leaderboard.you', '(Siz)') : ''}
                      </Text>
                      {typeof entry.level === 'number' && (
                        <Text style={[styles.levelText, { color: theme.secondaryText }]}>
                          {entry.level} {t('leaderboard.levelSuffix', '-daraja')}
                        </Text>
                      )}
                    </View>

                    <View style={styles.xpPill}>
                      <Text style={[styles.rankXp, { color: theme.primary }]}>
                        {entry.xp.toLocaleString()} XP
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>

      {/* Dropdown Picker Modal */}
      <Modal
        visible={openDropdown !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setOpenDropdown(null)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setOpenDropdown(null)}>
          <View
            style={[
              styles.dropdownSheet,
              { backgroundColor: theme.cardBackground, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.dropdownTitle, { color: theme.text }]}>
              {openDropdown === 'scope' ? t('leaderboard.chooseScope', 'Reyting turini tanlang') : t('leaderboard.choosePeriod', "Davr oralig'ini tanlang")}
            </Text>

            {openDropdown === 'scope'
              ? SCOPE_OPTIONS.map((opt) => {
                  const active = scope === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      onPress={() => {
                        setScope(opt.id);
                        setOpenDropdown(null);
                      }}
                      style={[
                        styles.dropdownOption,
                        active && { backgroundColor: 'rgba(16, 185, 129, 0.14)' },
                      ]}
                    >
                      <Feather
                        name={opt.icon as any}
                        size={17}
                        color={active ? theme.primary : theme.secondaryText}
                      />
                      <Text
                        style={[
                          styles.dropdownOptionText,
                          { color: active ? theme.primary : theme.text },
                        ]}
                      >
                        {t(opt.labelKey, opt.label)}
                      </Text>
                      {active && <Feather name="check" size={18} color={theme.primary} />}
                    </TouchableOpacity>
                  );
                })
              : PERIOD_OPTIONS.map((opt) => {
                  const active = period === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      onPress={() => {
                        setPeriod(opt.id);
                        setOpenDropdown(null);
                      }}
                      style={[
                        styles.dropdownOption,
                        active && { backgroundColor: 'rgba(16, 185, 129, 0.14)' },
                      ]}
                    >
                      <Feather
                        name={opt.icon as any}
                        size={17}
                        color={active ? theme.primary : theme.secondaryText}
                      />
                      <Text
                        style={[
                          styles.dropdownOptionText,
                          { color: active ? theme.primary : theme.text },
                        ]}
                      >
                        {t(opt.labelKey, opt.label)}
                      </Text>
                      {active && <Feather name="check" size={18} color={theme.primary} />}
                    </TouchableOpacity>
                  );
                })}
          </View>
        </Pressable>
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
  headerSub: { fontSize: 12, marginTop: 2 },
  samplePill: {
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  samplePillText: {
    color: '#38bdf8',
    fontSize: 11,
    fontWeight: '700',
  },
  selectsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  selectBox: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  selectLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
  selectValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  selectValue: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '700',
  },
  centerBox: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  myBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 16,
    gap: 10,
  },
  myBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  myRankCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  myRankNum: {
    color: '#ffffff',
    fontWeight: '900',
    fontSize: 15,
  },
  myBannerLabel: {
    color: '#d1fae5',
    fontSize: 11.5,
    fontWeight: '600',
  },
  myBannerName: {
    color: '#ffffff',
    fontSize: 15.5,
    fontWeight: '800',
    marginTop: 1,
  },
  myXpBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(2, 6, 23, 0.35)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  myXpText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 13,
  },
  podiumCard: {
    borderRadius: 18,
    borderWidth: 1,
    paddingTop: 14,
    paddingHorizontal: 12,
    paddingBottom: 0,
    overflow: 'hidden',
  },
  podiumHeading: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 14,
    textAlign: 'center',
  },
  podiumRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    gap: 8,
  },
  podiumCol: {
    flex: 1,
    alignItems: 'center',
  },
  podiumAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2.5,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    position: 'relative',
  },
  podiumInitial: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
  },
  medalTag: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medalTagText: {
    color: '#0f172a',
    fontSize: 11,
    fontWeight: '900',
  },
  podiumName: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  podiumXp: {
    fontSize: 11,
    fontWeight: '800',
    marginTop: 2,
    marginBottom: 8,
  },
  podiumPillar: {
    width: '100%',
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderWidth: 1,
    borderBottomWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  rankBadgeBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankNum: {
    fontSize: 13.5,
    fontWeight: '900',
  },
  rowAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowAvatarText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  rankName: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  levelText: {
    fontSize: 11.5,
    marginTop: 1,
  },
  xpPill: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  rankXp: {
    fontSize: 13,
    fontWeight: '800',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.6)',
    justifyContent: 'center',
    padding: 24,
  },
  dropdownSheet: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 6,
  },
  dropdownTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  dropdownOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  dropdownOptionText: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '600',
  },
});
