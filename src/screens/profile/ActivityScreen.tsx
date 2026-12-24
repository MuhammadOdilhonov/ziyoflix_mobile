import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  DeviceEventEmitter,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  GrowingStreakTree,
  MutolaaCircleRing,
} from '../../components/common/MutolaaProgressWidgets';
import {
  DAILY_GOAL_MINUTES,
  DAILY_PROGRESS_EVENT,
  FREEZE_UPDATED_EVENT,
  getDailyWatchProgress,
  getFreezeState,
  getTodayKey,
  getTreeGrowthStage,
  purchaseFreezePack,
  type DailyProgressState,
  type FreezeState,
} from '../../utils/dailyProgress';
import { getDailyPlan, getGameProfile, getUserOverview } from '../../services/apiGamification';
import { getWalletBalance } from '../../services/apiProfile';

const MONTHS_BY_LANG: Record<'uz' | 'ru' | 'en', string[]> = {
  uz: ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'],
  ru: ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};

const WEEKDAYS = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];

const GROWTH_MILESTONES = [
  { id: '1d', days: 1, title: '1 kun' },
  { id: '3d', days: 3, title: '3 kun' },
  { id: '5d', days: 5, title: '5 kun' },
  { id: '10d', days: 10, title: '10 kun' },
  { id: '15d', days: 15, title: '15 kun' },
  { id: '20d', days: 20, title: '20 kun' },
];

const MONTHLY_MILESTONES = [
  { id: '1m', days: 30, title: '1 oy' },
  { id: '2m', days: 60, title: '2 oy' },
  { id: '3m', days: 90, title: '3 oy' },
  { id: '4m', days: 120, title: '4 oy' },
  { id: '5m', days: 150, title: '5 oy' },
  { id: '6m', days: 180, title: '6 oy' },
  { id: '9m', days: 270, title: '9 oy' },
  { id: '12m', days: 365, title: '12 oy' },
];

const GROWTH_STAGE_META = [
  { minDays: 0, label: "Urug'" },
  { minDays: 1, label: 'Niholcha' },
  { minDays: 3, label: "Ko'chat" },
  { minDays: 5, label: 'Yosh daraxt' },
  { minDays: 10, label: 'Katta daraxt' },
  { minDays: 15, label: 'Gullagan daraxt' },
  { minDays: 20, label: 'Oltin daraxt' },
];

const FREEZE_PACKS = [
  { id: 'f1', qty: 1, cost: 150, title: '1 dona muz', badge: 'Start' },
  { id: 'f3', qty: 3, cost: 400, title: '3 dona muz', badge: '-11%' },
  { id: 'f5', qty: 5, cost: 650, title: '5 dona muz', badge: 'Ommabop' },
  { id: 'f10', qty: 10, cost: 1200, title: '10 dona muz', badge: '-20%' },
];

interface MonthGridData {
  key: string;
  title: string;
  activeCount: number;
  daysInMonth: number;
  cells: (number | null)[];
  prefix: string;
}

export default function ActivityScreen() {
  const { theme, isDarkMode } = useTheme();
  const { language, t } = useLanguage();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();

  const [refreshing, setRefreshing] = useState(false);
  const [streakDays, setStreakDays] = useState(0);
  const [totalXp, setTotalXp] = useState(0);
  const [walletBalance, setWalletBalance] = useState(0);
  const [previewStage, setPreviewStage] = useState<number | null>(null);
  const [previewTargetDays, setPreviewTargetDays] = useState<number | null>(null);
  const [freezeState, setFreezeState] = useState<FreezeState>({
    freezes: 0,
    frozenDays: [],
    spentCoins: 0,
    startedDate: '',
  });
  const [dailyProgress, setDailyProgress] = useState<DailyProgressState>({
    dateKey: getTodayKey(),
    watchedSeconds: 0,
    watchedMinutes: 0,
    goalMinutes: DAILY_GOAL_MINUTES,
    progressRatio: 0,
    percent: 0,
    isGoalMet: false,
    activeDays: [],
  });

  const loadAll = useCallback(async () => {
    try {
      const [localDaily, localFreeze, overview, gameProf, plan, walletRes] = await Promise.all([
        getDailyWatchProgress(),
        getFreezeState(),
        getUserOverview().catch(() => null),
        getGameProfile().catch(() => null),
        getDailyPlan().catch(() => null),
        getWalletBalance().catch(() => null),
      ]);

      const planMins = Number(plan?.active_minutes) || 0;
      const mergedMins = Math.max(localDaily.watchedMinutes, planMins);
      const mergedRatio = Math.min(1, mergedMins / DAILY_GOAL_MINUTES);

      setDailyProgress({
        ...localDaily,
        watchedMinutes: mergedMins,
        progressRatio: mergedRatio,
        percent: Math.round(mergedRatio * 100),
        isGoalMet: mergedMins >= DAILY_GOAL_MINUTES,
      });
      setFreezeState(localFreeze);

      const fallbackXp = (Number(overview?.stats?.videos_watched) || 0) * 40;
      const resolvedXp = Number.isFinite(Number(gameProf?.xp)) ? Number(gameProf?.xp) : fallbackXp;
      const resolvedStreak = Number.isFinite(Number(gameProf?.streak_days))
        ? Number(gameProf?.streak_days)
        : localDaily.activeDays.length;

      setTotalXp(Math.max(0, Math.round(resolvedXp || 0)));
      setStreakDays(Math.max(0, Math.round(resolvedStreak || 0)));

      const rawBalance = Number(
        walletRes?.balance ?? walletRes?.calculated_balance ?? overview?.stats?.wallet_balance ?? 0,
      );
      setWalletBalance(Number.isFinite(rawBalance) ? Math.max(0, rawBalance) : 0);
    } catch (e) {
      console.warn('ActivityScreen load error:', e);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
    const progSub = DeviceEventEmitter.addListener(DAILY_PROGRESS_EVENT, (s?: DailyProgressState) => {
      if (s) setDailyProgress(s);
    });
    const frSub = DeviceEventEmitter.addListener(FREEZE_UPDATED_EVENT, (fs?: FreezeState) => {
      if (fs) setFreezeState(fs);
    });
    return () => {
      progSub.remove();
      frSub.remove();
    };
  }, [loadAll]);

  const activeSet = useMemo(() => new Set(dailyProgress.activeDays || []), [dailyProgress.activeDays]);
  const frozenSet = useMemo(() => new Set(freezeState.frozenDays || []), [freezeState.frozenDays]);
  const todayKey = getTodayKey();
  const stageInfo = useMemo(() => getTreeGrowthStage(streakDays), [streakDays]);

  const availableCoins = Math.max(0, walletBalance - freezeState.spentCoins);

  // Current month FIRST at top, previous 4 months stacked below when scrolling down!
  const monthsList = useMemo<MonthGridData[]>(() => {
    const now = new Date();
    const monthNames = MONTHS_BY_LANG[language] || MONTHS_BY_LANG.uz;
    const list: MonthGridData[] = [];

    for (let offset = 0; offset < 5; offset++) {
      const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const y = d.getFullYear();
      const m = d.getMonth();
      const prefix = `${y}-${String(m + 1).padStart(2, '0')}`;
      const daysInMonth = new Date(y, m + 1, 0).getDate();
      const firstOffset = (new Date(y, m, 1).getDay() + 6) % 7;

      const cells: (number | null)[] = [];
      for (let i = 0; i < firstOffset; i++) cells.push(null);
      for (let day = 1; day <= daysInMonth; day++) cells.push(day);

      let activeCount = 0;
      for (let day = 1; day <= daysInMonth; day++) {
        const key = `${prefix}-${String(day).padStart(2, '0')}`;
        if (activeSet.has(key) || (key === todayKey && dailyProgress.watchedMinutes >= 1)) {
          activeCount += 1;
        }
      }

      list.push({
        key: prefix,
        title: `${monthNames[m]} ${y}`,
        activeCount,
        daysInMonth,
        cells,
        prefix,
      });
    }
    return list;
  }, [activeSet, todayKey, dailyProgress.watchedMinutes, language]);

  const handleBuyFreeze = (pack: { qty: number; cost: number; title: string }) => {
    if (availableCoins < pack.cost) {
      Alert.alert(
        'Mablag‘ yetarli emas',
        `${pack.title} uchun ${pack.cost} FixCoin kerak. Hozirgi hisob: ${availableCoins.toLocaleString()} FixCoin.`,
      );
      return;
    }

    Alert.alert(
      'Zaxira sotib olish',
      `${pack.title}ni ${pack.cost} FixCoin evaziga sotib olasizmi?`,
      [
        { text: 'Bekor qilish', style: 'cancel' },
        {
          text: 'Sotib olish',
          onPress: async () => {
            const next = await purchaseFreezePack(pack.qty, pack.cost);
            setFreezeState(next);
            Alert.alert('Muvaffaqiyatli!', `${pack.qty} ta muz zaxirasi hisobingizga qo'shildi ❄️`);
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      {/* Fixed Header */}
      <View style={[styles.topBar, { borderBottomColor: theme.border }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.backBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
        >
          <Feather name="arrow-left" size={20} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.topTitle, { color: theme.text }]}>{t('activity.title')}</Text>
        <View style={styles.freezeHeaderBadge}>
          <Ionicons name="snow" size={14} color="#38bdf8" />
          <Text style={styles.freezeHeaderText}>{freezeState.freezes}</Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadAll();
            }}
            tintColor={theme.primary}
          />
        }
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 14,
          paddingBottom: Math.max(insets.bottom, 24) + 28,
          gap: 18,
        }}
      >
        {/* Hero Card: Daily 25-Min Ring + Dynamic Growing Tree */}
        <LinearGradient
          colors={isDarkMode ? ['#064e3b', '#0f172a'] : ['#059669', '#0f766e']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.heroSideCol}>
            <MutolaaCircleRing
              size={92}
              strokeWidth={7}
              progressRatio={dailyProgress.progressRatio}
              isGoalMet={dailyProgress.isGoalMet}
              watchedMinutes={dailyProgress.watchedMinutes}
            />
            <Text style={styles.heroRingTitle} numberOfLines={2}>
              {dailyProgress.isGoalMet ? t('activity.goalDone') : t('activity.goalLeft')}
            </Text>
            <Text style={styles.heroRingSub}>
              {dailyProgress.watchedMinutes} / {DAILY_GOAL_MINUTES} daq
            </Text>
          </View>

          <View style={styles.heroDivider} />

          {(() => {
            const activeStage = previewStage ?? stageInfo.stage;
            const stageMeta = GROWTH_STAGE_META[Math.max(0, Math.min(6, activeStage))];
            const isPreviewing = previewStage !== null && previewStage !== stageInfo.stage;
            const targetDays = previewTargetDays ?? (isPreviewing ? stageMeta.minDays : stageInfo.targetDays);
            const stageRatio = targetDays > 0 ? Math.min(1, streakDays / targetDays) : 1;
            const remaining = Math.max(0, targetDays - streakDays);

            return (
              <View style={styles.heroSideCol}>
                <View style={styles.treeControlsRow}>
                  <TouchableOpacity
                    disabled={activeStage <= 0}
                    onPress={() => {
                      const next = Math.max(0, activeStage - 1);
                      setPreviewStage(next === stageInfo.stage ? null : next);
                      setPreviewTargetDays(next === stageInfo.stage ? null : GROWTH_STAGE_META[next].minDays);
                    }}
                    style={[styles.treeStepBtn, activeStage <= 0 && { opacity: 0.35 }]}
                  >
                    <Feather name="chevron-left" size={16} color="#f8fafc" />
                  </TouchableOpacity>

                  <GrowingStreakTree stage={activeStage} size={86} />

                  <TouchableOpacity
                    disabled={activeStage >= 6}
                    onPress={() => {
                      const next = Math.min(6, activeStage + 1);
                      setPreviewStage(next === stageInfo.stage ? null : next);
                      setPreviewTargetDays(next === stageInfo.stage ? null : GROWTH_STAGE_META[next].minDays);
                    }}
                    style={[styles.treeStepBtn, activeStage >= 6 && { opacity: 0.35 }]}
                  >
                    <Feather name="chevron-right" size={16} color="#f8fafc" />
                  </TouchableOpacity>
                </View>

                <Text style={styles.heroTreeTitle}>{stageMeta.label}</Text>

                <View style={styles.stagePillsWrap}>
                  <View style={styles.stagePill}>
                    <Feather name="trending-up" size={11} color="#fde047" />
                    <Text style={styles.stagePillText}>
                      {isPreviewing
                        ? `Ko'rish: ${targetDays} kun`
                        : `Keyingi: ${stageInfo.nextMilestoneLabel}`}
                    </Text>
                  </View>
                  {isPreviewing && (
                    <TouchableOpacity
                      onPress={() => {
                        setPreviewStage(null);
                        setPreviewTargetDays(null);
                      }}
                      style={styles.resetStagePill}
                    >
                      <Feather name="rotate-ccw" size={10} color="#fff" />
                      <Text style={styles.resetStageText}>Hozirgi</Text>
                    </TouchableOpacity>
                  )}
                </View>

                <View style={styles.treeProgressWrap}>
                  <View style={styles.treeProgressHead}>
                    <Text style={styles.treeProgressMeta}>
                      {remaining === 0 ? '✓ Ochilgan' : `${remaining} kun qoldi`}
                    </Text>
                    <Text style={styles.treeProgressMeta}>
                      {Math.min(streakDays, targetDays)}/{targetDays}
                    </Text>
                  </View>
                  <View style={styles.treeProgressTrack}>
                    <View style={[styles.treeProgressFill, { width: `${Math.round(stageRatio * 100)}%` }]} />
                  </View>
                </View>
              </View>
            );
          })()}
        </LinearGradient>

        {/* 2x2 Bento Stats Grid ("Faolligingiz") — Single-line Non-wrapping Values */}
        <View style={{ gap: 10 }}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('activity.statsTitle')}</Text>
          <View style={styles.bentoGrid}>
            <View style={[styles.bentoCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
              <View style={styles.bentoRow}>
                <View style={styles.bentoTextCol}>
                  <Text style={[styles.bentoLabel, { color: theme.secondaryText }]} numberOfLines={1}>
                    {t('activity.currentStreak')}
                  </Text>
                  <Text
                    style={[styles.bentoValue, { color: theme.text }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                  >
                    {streakDays} {t('profile.dailyLabel')}
                  </Text>
                </View>
                <View style={[styles.bentoIcon, { backgroundColor: 'rgba(16, 185, 129, 0.16)' }]}>
                  <Feather name="calendar" size={18} color="#10b981" />
                </View>
              </View>
            </View>

            <View style={[styles.bentoCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
              <View style={styles.bentoRow}>
                <View style={styles.bentoTextCol}>
                  <Text style={[styles.bentoLabel, { color: theme.secondaryText }]} numberOfLines={1}>
                    {t('activity.nextMilestone')}
                  </Text>
                  <Text
                    style={[styles.bentoValue, { color: theme.text }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                  >
                    {stageInfo.nextMilestoneLabel}
                  </Text>
                </View>
                <View style={[styles.bentoIcon, { backgroundColor: 'rgba(56, 189, 248, 0.16)' }]}>
                  <Ionicons name="leaf" size={18} color="#38bdf8" />
                </View>
              </View>
            </View>

            <View style={[styles.bentoCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
              <View style={styles.bentoRow}>
                <View style={styles.bentoTextCol}>
                  <Text style={[styles.bentoLabel, { color: theme.secondaryText }]} numberOfLines={1}>
                    {t('activity.started')}
                  </Text>
                  <Text
                    style={[styles.bentoValue, { color: theme.text }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.72}
                  >
                    {freezeState.startedDate || '—'}
                  </Text>
                </View>
                <View style={[styles.bentoIcon, { backgroundColor: 'rgba(250, 204, 21, 0.16)' }]}>
                  <Feather name="clock" size={18} color="#facc15" />
                </View>
              </View>
            </View>

            <View style={[styles.bentoCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
              <View style={styles.bentoRow}>
                <View style={styles.bentoTextCol}>
                  <Text style={[styles.bentoLabel, { color: theme.secondaryText }]} numberOfLines={1}>
                    {t('activity.totalXp')}
                  </Text>
                  <Text
                    style={[styles.bentoValue, { color: theme.text }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                  >
                    {Number(totalXp || 0).toLocaleString()} XP
                  </Text>
                </View>
                <View style={[styles.bentoIcon, { backgroundColor: 'rgba(249, 115, 22, 0.16)' }]}>
                  <Ionicons name="flash" size={18} color="#fb923c" />
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* Growth Milestones ("O'sish marralari") */}
        <View style={{ gap: 10 }}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('activity.growthMilestones')}</Text>
          <View style={[styles.milestonesCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
            <View style={styles.milestoneGrid}>
              {GROWTH_MILESTONES.map((m) => {
                const unlocked = streakDays >= m.days;
                const isSelected = previewTargetDays === m.days;
                return (
                  <TouchableOpacity
                    key={m.id}
                    activeOpacity={0.8}
                    onPress={() => {
                      const nextStage = getTreeGrowthStage(m.days).stage;
                      if (isSelected) {
                        setPreviewStage(null);
                        setPreviewTargetDays(null);
                      } else {
                        setPreviewStage(nextStage);
                        setPreviewTargetDays(m.days);
                      }
                    }}
                    style={styles.milestoneItem}
                  >
                    <View
                      style={[
                        styles.milestoneBadgeCircle,
                        {
                          backgroundColor: isSelected
                            ? 'rgba(56, 189, 248, 0.24)'
                            : unlocked
                              ? 'rgba(16, 185, 129, 0.18)'
                              : theme.background,
                          borderColor: isSelected ? '#38bdf8' : unlocked ? '#10b981' : theme.border,
                        },
                      ]}
                    >
                      <Ionicons
                        name={unlocked ? 'leaf' : 'lock-closed-outline'}
                        size={20}
                        color={isSelected ? '#38bdf8' : unlocked ? '#10b981' : theme.placeholderText}
                      />
                    </View>
                    <Text style={[styles.milestoneLabel, { color: unlocked || isSelected ? theme.text : theme.secondaryText }]}>
                      {m.title}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>

        {/* Monthly Milestones ("Oylik marralar") */}
        <View style={{ gap: 10 }}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('activity.monthlyMilestones')}</Text>
          <View style={[styles.milestonesCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
            <View style={styles.milestoneGrid}>
              {MONTHLY_MILESTONES.map((m) => {
                const unlocked = streakDays >= m.days;
                return (
                  <View key={m.id} style={[styles.milestoneItem, { width: '25%' }]}>
                    <View
                      style={[
                        styles.milestoneBadgeCircle,
                        {
                          backgroundColor: unlocked ? 'rgba(250, 204, 21, 0.18)' : theme.background,
                          borderColor: unlocked ? '#facc15' : theme.border,
                        },
                      ]}
                    >
                      <Ionicons
                        name={unlocked ? 'ribbon' : 'shield-outline'}
                        size={20}
                        color={unlocked ? '#facc15' : theme.placeholderText}
                      />
                    </View>
                    <Text style={[styles.milestoneLabel, { color: unlocked ? theme.text : theme.secondaryText }]}>
                      {m.title}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>

        {/* Zaxiralar (Streak Freeze / Muz Shop with FixCoin) */}
        <View style={{ gap: 10 }}>
          <View style={styles.sectionHeaderRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('activity.reserves')}</Text>
              <Text style={[styles.sectionSub, { color: theme.secondaryText }]}>{t('activity.freezeSub')}</Text>
            </View>
            <View style={styles.coinWalletChip}>
              <Ionicons name="wallet-outline" size={14} color="#34d399" />
              <Text style={styles.coinWalletText}>{availableCoins.toLocaleString()} Coin</Text>
            </View>
          </View>

          <View style={styles.freezeGrid}>
            {FREEZE_PACKS.map((pack) => (
              <View
                key={pack.id}
                style={[styles.freezeCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
              >
                <View style={styles.freezeTopBadgeRow}>
                  <View style={styles.freezeSnowBubble}>
                    <Ionicons name="snow" size={18} color="#38bdf8" />
                    <Text style={styles.freezeQtyBadge}>x{pack.qty}</Text>
                  </View>
                  <View style={styles.packTagPill}>
                    <Text style={styles.packTagText}>{pack.badge}</Text>
                  </View>
                </View>

                <Text style={[styles.freezeTitle, { color: theme.text }]}>{pack.title}</Text>
                <Text style={styles.freezePrice}>{pack.cost} FixCoin</Text>

                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => handleBuyFreeze(pack)}
                  style={styles.buyFreezeBtn}
                >
                  <Text style={styles.buyFreezeBtnText}>{t('activity.buyFreeze')}</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </View>

        {/* Multi-Month Activity Calendars: Current Month at TOP, Older Months Below on Scroll */}
        <View style={{ gap: 12 }}>
          {monthsList.map((mItem) => (
            <View
              key={mItem.key}
              style={[styles.monthBlock, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
            >
              <View style={styles.monthHeaderRow}>
                <Text style={[styles.monthTitle, { color: theme.text }]}>{mItem.title}</Text>
                <Text style={[styles.monthCounter, { color: '#10b981' }]}>
                  {mItem.activeCount}/{mItem.daysInMonth}
                </Text>
              </View>

              <View style={styles.weekRow}>
                {WEEKDAYS.map((w) => (
                  <Text key={w} style={[styles.weekCell, { color: theme.secondaryText }]}>{w}</Text>
                ))}
              </View>

              <View style={styles.daysGrid}>
                {mItem.cells.map((day, idx) => {
                  if (day === null) return <View key={`e-${idx}`} style={styles.dayCell} />;
                  const key = `${mItem.prefix}-${String(day).padStart(2, '0')}`;
                  const isActive = activeSet.has(key) || (key === todayKey && dailyProgress.watchedMinutes >= 1);
                  const isFrozen = !isActive && frozenSet.has(key);
                  const isToday = key === todayKey;

                  return (
                    <View key={key} style={styles.dayCell}>
                      <View
                        style={[
                          styles.dayCircle,
                          {
                            backgroundColor: isActive
                              ? '#10b981'
                              : isFrozen
                                ? 'rgba(56, 189, 248, 0.25)'
                                : isToday
                                  ? 'rgba(16, 185, 129, 0.14)'
                                  : theme.background,
                            borderColor: isFrozen
                              ? '#38bdf8'
                              : isToday && !isActive
                                ? '#10b981'
                                : 'transparent',
                            borderWidth: isToday || isFrozen ? 1.5 : 0,
                          },
                        ]}
                      >
                        {isFrozen ? (
                          <Ionicons name="snow" size={13} color="#38bdf8" />
                        ) : (
                          <Text
                            style={[
                              styles.dayNumber,
                              { color: isActive ? '#ffffff' : isToday ? '#10b981' : theme.secondaryText },
                            ]}
                          >
                            {day}
                          </Text>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: { fontSize: 18, fontWeight: '900' },
  freezeHeaderBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.35)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  freezeHeaderText: { color: '#38bdf8', fontSize: 13, fontWeight: '900' },
  heroCard: {
    borderRadius: 22,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroSideCol: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  heroDivider: {
    width: 1,
    height: 112,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    marginHorizontal: 8,
  },
  heroRingTitle: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  heroRingSub: {
    color: '#a7f3d0',
    fontSize: 11.5,
    fontWeight: '700',
  },
  heroTreeTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '900',
  },
  stagePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  stagePillText: { color: '#fde047', fontSize: 10.5, fontWeight: '700' },
  sectionTitle: { fontSize: 16.5, fontWeight: '900' },
  sectionSub: { fontSize: 12, marginTop: 2 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  bentoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  bentoCard: {
    width: '48.3%',
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
  },
  bentoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  bentoTextCol: {
    flex: 1,
    minWidth: 0,
  },
  bentoLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    marginBottom: 4,
  },
  bentoValue: {
    fontSize: 17,
    fontWeight: '900',
  },
  bentoIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  milestonesCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
  },
  milestoneGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 14,
  },
  milestoneItem: {
    width: '33.33%',
    alignItems: 'center',
    gap: 6,
  },
  milestoneBadgeCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  milestoneLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  coinWalletChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  coinWalletText: {
    color: '#10b981',
    fontSize: 12,
    fontWeight: '800',
  },
  freezeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  freezeCard: {
    width: '48.3%',
    borderRadius: 18,
    borderWidth: 1,
    padding: 13,
    gap: 6,
  },
  freezeTopBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  freezeSnowBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  freezeQtyBadge: {
    color: '#38bdf8',
    fontSize: 12,
    fontWeight: '900',
  },
  packTagPill: {
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  packTagText: {
    color: '#10b981',
    fontSize: 10.5,
    fontWeight: '800',
  },
  freezeTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    marginTop: 2,
  },
  freezePrice: {
    color: '#38bdf8',
    fontSize: 13,
    fontWeight: '800',
  },
  buyFreezeBtn: {
    marginTop: 4,
    backgroundColor: '#10b981',
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
  },
  buyFreezeBtnText: {
    color: '#fff',
    fontSize: 12.5,
    fontWeight: '800',
  },
  monthBlock: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
  },
  monthHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  monthTitle: { fontSize: 15.5, fontWeight: '800' },
  monthCounter: { fontSize: 13.5, fontWeight: '900' },
  weekRow: { flexDirection: 'row', marginBottom: 8 },
  weekCell: { flex: 1, textAlign: 'center', fontSize: 11.5, fontWeight: '700' },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: {
    width: '14.2857%',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  dayCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNumber: { fontSize: 13, fontWeight: '800' },
  treeControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  treeStepBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stagePillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
  },
  resetStagePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(56, 189, 248, 0.25)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  resetStageText: {
    color: '#fff',
    fontSize: 10.5,
    fontWeight: '700',
  },
  treeProgressWrap: {
    width: '100%',
    gap: 4,
    marginTop: 2,
  },
  treeProgressHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  treeProgressMeta: {
    color: '#cbd5e1',
    fontSize: 10,
    fontWeight: '700',
  },
  treeProgressTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    overflow: 'hidden',
  },
  treeProgressFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: '#34d399',
  },
});
