import React, { useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Pressable,
  Animated,
  Easing,
} from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTheme } from '../../context/ThemeContext';
import { getTodayKey } from '../../utils/dailyProgress';

/**
 * Mutolaa-style open-top circular daily progress gauge (for Home AppHeader beside profile).
 */
export function MutolaaCircleRing({
  size = 38,
  strokeWidth = 3.5,
  progressRatio = 0,
  isGoalMet = false,
  watchedMinutes = 0,
}: {
  size?: number;
  strokeWidth?: number;
  progressRatio: number;
  isGoalMet: boolean;
  watchedMinutes?: number;
}) {
  const r = (size - strokeWidth * 2) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  // Leave a small 44-degree gap at top like Mutolaa reference image
  const arcFraction = 0.88;
  const maxArcLen = circumference * arcFraction;
  const clamped = Math.max(0.03, Math.min(1, progressRatio));
  const filledLen = maxArcLen * clamped;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <Defs>
          <SvgGradient id="mutolaaGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#84cc16" />
            <Stop offset="100%" stopColor="#16a34a" />
          </SvgGradient>
        </Defs>

        {/* Background Track */}
        <Circle
          cx={cx}
          cy={cy}
          r={r}
          stroke="rgba(34, 197, 94, 0.22)"
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeDasharray={`${maxArcLen} ${circumference}`}
          strokeLinecap="round"
          rotation={-68}
          origin={`${cx}, ${cy}`}
        />

        {/* Active Glowing Progress */}
        <Circle
          cx={cx}
          cy={cy}
          r={r}
          stroke="url(#mutolaaGrad)"
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeDasharray={`${filledLen} ${circumference}`}
          strokeLinecap="round"
          rotation={-68}
          origin={`${cx}, ${cy}`}
        />
      </Svg>

      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={styles.ringCenter}>
          {isGoalMet ? (
            <View style={styles.ringCheckBubble}>
              <Feather name="check" size={Math.max(10, size * 0.34)} color="#fff" />
            </View>
          ) : (
            <Text style={styles.ringMinutesText}>{watchedMinutes}m</Text>
          )}
        </View>
      </View>
    </View>
  );
}

/**
 * Compact dual-purpose Circular Progress Gauge for Profile Hero (stacked Streak & Level rings).
 */
export function ProfileProgressRing({
  size = 56,
  strokeWidth = 4.5,
  progressRatio = 0,
  valueText,
  labelText,
  startColor = '#10b981',
  endColor = '#34d399',
  trackColor = 'rgba(255, 255, 255, 0.16)',
  gradId = 'profRingGrad',
}: {
  size?: number;
  strokeWidth?: number;
  progressRatio: number;
  valueText: string;
  labelText: string;
  startColor?: string;
  endColor?: string;
  trackColor?: string;
  gradId?: string;
}) {
  const r = (size - strokeWidth * 2) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  const clamped = Math.max(0.05, Math.min(1, progressRatio || 0));
  const filledLen = circumference * clamped;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <Defs>
          <SvgGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={startColor} />
            <Stop offset="100%" stopColor={endColor} />
          </SvgGradient>
        </Defs>
        <Circle
          cx={cx}
          cy={cy}
          r={r}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="transparent"
        />
        <Circle
          cx={cx}
          cy={cy}
          r={r}
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeDasharray={`${filledLen} ${circumference}`}
          strokeLinecap="round"
          rotation={-90}
          origin={`${cx}, ${cy}`}
        />
      </Svg>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={styles.ringCenter}>
          <Text style={styles.profRingValue} numberOfLines={1} adjustsFontSizeToFit>
            {valueText}
          </Text>
          <Text style={styles.profRingLabel} numberOfLines={1}>
            {labelText}
          </Text>
        </View>
      </View>
    </View>
  );
}

/**
 * Dynamic 7-Stage Growing Knowledge Tree (0: Seed -> 6: Golden Tree) with gentle sway animation.
 */
export function GrowingStreakTree({
  stage = 0,
  size = 108,
}: {
  stage: number;
  size?: number;
}) {
  const swayAnim = useRef(new Animated.Value(0)).current;
  const popAnim = useRef(new Animated.Value(0.92)).current;

  useEffect(() => {
    const swayLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(swayAnim, {
          toValue: 1,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(swayAnim, {
          toValue: -1,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    swayLoop.start();
    return () => swayLoop.stop();
  }, [swayAnim]);

  useEffect(() => {
    popAnim.setValue(0.86);
    Animated.spring(popAnim, {
      toValue: 1,
      friction: 6,
      tension: 85,
      useNativeDriver: true,
    }).start();
  }, [stage, popAnim]);

  const rotate = swayAnim.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-2.2deg', '2.2deg'],
  });

  const isGolden = stage >= 6;
  const leafMain = isGolden ? '#fbbf24' : '#34d399';
  const leafLight = isGolden ? '#fde68a' : '#6ee7b7';
  const leafDark = isGolden ? '#d97706' : '#059669';
  const trunk = '#92623a';

  return (
    <Animated.View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ scale: popAnim }, { rotate }],
      }}
    >
      <Svg width={size} height={size} viewBox="0 0 120 96">
        <Ellipse cx="60" cy="84" rx={stage <= 0 ? 22 : 30} ry="6" fill={leafDark} opacity={0.45} />
        <Ellipse cx="60" cy="82" rx={stage <= 0 ? 14 : 20} ry="4" fill={leafMain} opacity={0.35} />

        {/* Stage 0: Seed */}
        {stage <= 0 && (
          <G>
            <Ellipse cx="60" cy="76" rx="10" ry="7" fill="#d97706" />
            <Path d="M60 69 C60 63 64 59 68 58 C67 63 64 67 60 69 Z" fill={leafLight} />
          </G>
        )}

        {/* Stage 1: Sprout */}
        {stage === 1 && (
          <G>
            <Path d="M60 82 L60 54" stroke={leafMain} strokeWidth="5" strokeLinecap="round" fill="none" />
            <Path d="M60 64 C50 62 43 55 42 47 C51 47 58 53 60 64 Z" fill={leafDark} />
            <Path d="M60 58 C70 56 77 49 78 41 C69 41 62 47 60 58 Z" fill={leafMain} />
          </G>
        )}

        {/* Stage 2: Seedling */}
        {stage === 2 && (
          <G>
            <Path d="M60 82 L60 40" stroke={leafMain} strokeWidth="5.5" strokeLinecap="round" fill="none" />
            <Path d="M60 68 C48 66 40 59 38 50 C49 50 57 56 60 68 Z" fill={leafDark} />
            <Path d="M60 62 C72 60 80 53 82 44 C71 44 63 50 60 62 Z" fill={leafMain} />
            <Path d="M60 46 C50 42 45 34 45 26 C53 28 59 35 60 46 Z" fill={leafMain} />
            <Path d="M60 42 C69 38 74 31 74 23 C66 25 61 31 60 42 Z" fill={leafLight} />
          </G>
        )}

        {/* Stage 3: Young Tree */}
        {stage === 3 && (
          <G>
            <Path d="M60 82 L60 46" stroke={trunk} strokeWidth="7" strokeLinecap="round" fill="none" />
            <Path d="M60 62 L48 52" stroke={trunk} strokeWidth="4" strokeLinecap="round" fill="none" />
            <Path d="M60 56 L72 47" stroke={trunk} strokeWidth="4" strokeLinecap="round" fill="none" />
            <Circle cx="60" cy="36" r="19" fill={leafDark} />
            <Circle cx="46" cy="44" r="13" fill={leafMain} />
            <Circle cx="74" cy="44" r="13" fill={leafMain} />
            <Circle cx="60" cy="29" r="13" fill={leafLight} />
          </G>
        )}

        {/* Stage 4: Strong Tree */}
        {stage === 4 && (
          <G>
            <Path d="M60 83 L60 42" stroke={trunk} strokeWidth="9" strokeLinecap="round" fill="none" />
            <Path d="M60 60 L42 46" stroke={trunk} strokeWidth="5" strokeLinecap="round" fill="none" />
            <Path d="M60 54 L78 41" stroke={trunk} strokeWidth="5" strokeLinecap="round" fill="none" />
            <Circle cx="60" cy="34" r="24" fill={leafDark} />
            <Circle cx="40" cy="44" r="16" fill={leafMain} />
            <Circle cx="80" cy="44" r="16" fill={leafMain} />
            <Circle cx="52" cy="26" r="15" fill={leafLight} />
            <Circle cx="70" cy="28" r="14" fill={leafMain} />
          </G>
        )}

        {/* Stages 5 & 6: Blossom / Golden Tree */}
        {stage >= 5 && (
          <G>
            <Path d="M60 84 L60 40" stroke={trunk} strokeWidth="10" strokeLinecap="round" fill="none" />
            <Path d="M60 60 L39 46" stroke={trunk} strokeWidth="5" strokeLinecap="round" fill="none" />
            <Path d="M60 54 L81 41" stroke={trunk} strokeWidth="5" strokeLinecap="round" fill="none" />
            <Path d="M60 46 L52 34" stroke={trunk} strokeWidth="4" strokeLinecap="round" fill="none" />
            <Circle cx="60" cy="34" r="26" fill={leafDark} />
            <Circle cx="38" cy="43" r="17" fill={leafMain} />
            <Circle cx="82" cy="43" r="17" fill={leafMain} />
            <Circle cx="50" cy="25" r="16" fill={leafLight} />
            <Circle cx="72" cy="26" r="15" fill={leafMain} />
            <Circle cx="46" cy="34" r="3.5" fill={isGolden ? '#fff7d6' : '#f9a8d4'} />
            <Circle cx="66" cy="22" r="3.5" fill={isGolden ? '#fff7d6' : '#fbcfe8'} />
            <Circle cx="78" cy="38" r="3.2" fill={isGolden ? '#fff7d6' : '#f9a8d4'} />
            <Circle cx="56" cy="41" r="3" fill={isGolden ? '#fde68a' : '#f472b6'} />
            <Circle cx="36" cy="46" r="2.8" fill={isGolden ? '#fff7d6' : '#fbcfe8'} />
          </G>
        )}
      </Svg>
    </Animated.View>
  );
}

const UZ_MONTHS = [
  'Yanvar',
  'Fevral',
  'Mart',
  'Aprel',
  'May',
  'Iyun',
  'Iyul',
  'Avgust',
  'Sentabr',
  'Oktabr',
  'Noyabr',
  'Dekabr',
];

const WEEKDAYS = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];

/**
 * Mutolaa-style "Faollik" modal showing 4 Bento summary cards + active-day monthly calendar.
 */
export function ActivityCalendarModal({
  visible,
  onClose,
  streakDays = 0,
  totalXp = 0,
  activeDays = [],
}: {
  visible: boolean;
  onClose: () => void;
  streakDays: number;
  totalXp: number;
  activeDays: string[];
}) {
  const { theme } = useTheme();
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  // Convert JS Sunday=0 to Monday=0 .. Sunday=6
  const firstDayOffset = (new Date(year, month, 1).getDay() + 6) % 7;

  const activeSet = useMemo(() => new Set(activeDays), [activeDays]);
  const todayKey = getTodayKey(now);

  const cells = useMemo(() => {
    const arr: Array<{ day: number | null; keyStr: string; active: boolean; isToday: boolean }> = [];
    for (let i = 0; i < firstDayOffset; i++) {
      arr.push({ day: null, keyStr: `pad-${i}`, active: false, isToday: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const ds = `${monthPrefix}-${String(d).padStart(2, '0')}`;
      arr.push({
        day: d,
        keyStr: ds,
        active: activeSet.has(ds),
        isToday: ds === todayKey,
      });
    }
    return arr;
  }, [activeSet, daysInMonth, firstDayOffset, monthPrefix, todayKey]);

  const monthActiveCount = cells.filter((c) => c.day !== null && c.active).length;
  const nextMilestone = streakDays < 7 ? '7 kun' : streakDays < 30 ? '1 oy' : streakDays < 60 ? '2 oy' : '3 oy';
  const startedLabel = activeDays.length > 0 ? activeDays[0].split('-').reverse().join('.') : todayKey.split('-').reverse().join('.');

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <Pressable
          style={[styles.modalCard, { backgroundColor: '#121214', borderColor: 'rgba(255,255,255,0.1)' }]}
          onPress={() => {}}
        >
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Faollik</Text>
            <TouchableOpacity onPress={onClose} style={styles.modalCloseBtn}>
              <Feather name="x" size={18} color="#94a3b8" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
            {/* 2x2 Mutolaa Bento Grid */}
            <View style={styles.bentoGrid}>
              <View style={styles.bentoItem}>
                <View style={styles.bentoTextCol}>
                  <Text style={styles.bentoLabel}>Joriy ko'rsatkich</Text>
                  <Text style={styles.bentoValue}>{streakDays} kun</Text>
                </View>
                <View style={[styles.bentoIcon, { backgroundColor: 'rgba(249, 115, 22, 0.16)' }]}>
                  <Ionicons name="calendar" size={20} color="#fb923c" />
                </View>
              </View>

              <View style={styles.bentoItem}>
                <View style={styles.bentoTextCol}>
                  <Text style={styles.bentoLabel}>Keyingi marra</Text>
                  <Text style={styles.bentoValue}>{nextMilestone}</Text>
                </View>
                <View style={[styles.bentoIcon, { backgroundColor: 'rgba(34, 197, 94, 0.16)' }]}>
                  <Ionicons name="leaf" size={20} color="#4ade80" />
                </View>
              </View>

              <View style={styles.bentoItem}>
                <View style={styles.bentoTextCol}>
                  <Text style={styles.bentoLabel}>Boshlangan</Text>
                  <Text style={styles.bentoValue}>{startedLabel}</Text>
                </View>
                <View style={[styles.bentoIcon, { backgroundColor: 'rgba(234, 179, 8, 0.16)' }]}>
                  <Ionicons name="sparkles" size={20} color="#facc15" />
                </View>
              </View>

              <View style={styles.bentoItem}>
                <View style={styles.bentoTextCol}>
                  <Text style={styles.bentoLabel}>Yig'ilgan biliglar</Text>
                  <Text style={styles.bentoValue}>{totalXp.toLocaleString()}</Text>
                </View>
                <View style={[styles.bentoIcon, { backgroundColor: 'rgba(250, 204, 21, 0.18)' }]}>
                  <Ionicons name="flash" size={20} color="#fde047" />
                </View>
              </View>
            </View>

            {/* Month Header */}
            <View style={styles.calHeader}>
              <Text style={styles.calMonthTitle}>
                {UZ_MONTHS[month]} {year}
              </Text>
              <Text style={styles.calMonthFraction}>
                {monthActiveCount}/{daysInMonth}
              </Text>
            </View>

            {/* Calendar Card */}
            <View style={styles.calendarBox}>
              <View style={styles.weekdaysRow}>
                {WEEKDAYS.map((wd) => (
                  <Text key={wd} style={styles.weekdayText}>
                    {wd}
                  </Text>
                ))}
              </View>

              <View style={styles.daysGrid}>
                {cells.map((cell) => {
                  if (cell.day === null) {
                    return <View key={cell.keyStr} style={styles.dayCell} />;
                  }
                  const circleBg = cell.active
                    ? '#65a30d'
                    : cell.isToday
                      ? 'rgba(34, 197, 94, 0.25)'
                      : 'rgba(255, 255, 255, 0.06)';
                  return (
                    <View key={cell.keyStr} style={styles.dayCell}>
                      <View
                        style={[
                          styles.dayCircle,
                          {
                            backgroundColor: circleBg,
                            borderWidth: cell.isToday && !cell.active ? 1.5 : 0,
                            borderColor: theme.primary,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.dayNum,
                            { color: cell.active ? '#ffffff' : cell.isToday ? '#4ade80' : '#71717a' },
                          ]}
                        >
                          {cell.day}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  ringCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCheckBubble: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#22c55e',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringMinutesText: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#22c55e',
  },
  profRingValue: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '900',
    lineHeight: 16,
  },
  profRingLabel: {
    color: '#cbd5e1',
    fontSize: 9,
    fontWeight: '700',
    lineHeight: 11,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalTitle: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '800',
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bentoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  bentoItem: {
    width: '48.4%',
    backgroundColor: '#1c1c1f',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  bentoTextCol: { flex: 1 },
  bentoLabel: { color: '#9ca3af', fontSize: 11, fontWeight: '600' },
  bentoValue: { color: '#ffffff', fontSize: 16, fontWeight: '900', marginTop: 4 },
  bentoIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  calMonthTitle: { color: '#ffffff', fontSize: 16, fontWeight: '800' },
  calMonthFraction: { color: '#9ca3af', fontSize: 13, fontWeight: '700' },
  calendarBox: {
    backgroundColor: '#1c1c1f',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 14,
  },
  weekdaysRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  weekdayText: {
    width: '14.28%',
    textAlign: 'center',
    color: '#9ca3af',
    fontSize: 12,
    fontWeight: '700',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    alignItems: 'center',
    marginVertical: 5,
  },
  dayCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNum: {
    fontSize: 12.5,
    fontWeight: '800',
  },
});
