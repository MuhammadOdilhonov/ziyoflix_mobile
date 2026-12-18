import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { getTestResults } from '../../services/apiProfile';
import apiService from '../../services/apiService';

type SourceFilter = 'all' | 'course' | 'classroom';

export default function TestResultsScreen({ navigation }: any) {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const [results, setResults] = useState<any[]>([]);
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadResults = useCallback(async () => {
    try {
      setErrorMsg(null);
      const [courseTestsRes, classroomsRes] = await Promise.allSettled([
        getTestResults(),
        apiService.get('/classrooms/mine/'),
      ]);

      const merged: any[] = [];

      if (courseTestsRes.status === 'fulfilled') {
        const data = courseTestsRes.value;
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.results)
            ? data.results
            : [];
        list.forEach((r: any) => {
          merged.push({
            ...r,
            source: 'course',
            resolvedTitle:
              r.test_title ||
              r.title ||
              (r.type === 'video' ? 'Video darslik testi' : 'Oylik imtihon testi'),
            sortTime: r.completed_at || r.started_at,
          });
        });
      }

      if (classroomsRes.status === 'fulfilled') {
        const clsData = classroomsRes.value?.data;
        const classrooms = Array.isArray(clsData)
          ? clsData
          : Array.isArray(clsData?.results)
            ? clsData.results
            : [];

        const dashReqs = classrooms.slice(0, 10).map(async (cls: any) => {
          try {
            const res = await apiService.get(`/classrooms/${cls.id}/dashboard/`);
            const journal = Array.isArray(res.data?.grades_journal)
              ? res.data.grades_journal
              : Array.isArray(res.data?.recent_grades)
                ? res.data.recent_grades
                : [];
            return journal
              .filter((g: any) => g.type === 'test')
              .map((g: any, index: number) => ({
                id: `cls-${cls.id}-${index}`,
                result_id: null,
                source: 'classroom',
                classroomName: cls.name || cls.subject || 'Sinfxona',
                topicName: g.topic,
                test_title: g.title || 'Sinfxona testi',
                resolvedTitle: g.title || 'Sinfxona testi',
                score: Number(g.score ?? 0),
                pass_score: 50,
                is_passed: Number(g.score ?? 0) >= (Number(g.max_score || 100) * 0.5),
                completed_at: g.date,
                sortTime: g.date,
              }));
          } catch {
            return [];
          }
        });

        const settledCls = await Promise.all(dashReqs);
        settledCls.forEach((arr) => merged.push(...arr));
      }

      merged.sort((a, b) => {
        const ta = a.sortTime ? new Date(a.sortTime).getTime() : 0;
        const tb = b.sortTime ? new Date(b.sortTime).getTime() : 0;
        return tb - ta;
      });

      setResults(merged);
      if (merged.length === 0 && courseTestsRes.status === 'rejected') {
        setErrorMsg("Test natijalarini yuklab bo'lmadi. Qayta urinib ko'ring.");
      }
    } catch (error: any) {
      console.warn('Error loading test results:', error?.message);
      setErrorMsg("Test natijalarini yuklab bo'lmadi. Qayta urinib ko'ring.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  const onRefresh = () => {
    setRefreshing(true);
    loadResults();
  };

  const filteredResults = useMemo(() => {
    if (sourceFilter === 'all') return results;
    return results.filter((r) => r.source === sourceFilter);
  }, [results, sourceFilter]);

  const renderResultCard = ({ item }: { item: any }) => {
    const score = Number(item.score ?? 0);
    const passScore = Number(item.pass_score ?? 50);
    const passed = Boolean(item.is_passed ?? score >= passScore);
    const accent = passed ? '#10b981' : '#ef4444';
    const isClassroom = item.source === 'classroom';
    const sourceColor = isClassroom ? '#0ea5e9' : item.type === 'video' ? '#8b5cf6' : '#10b981';
    const sourceLabel = isClassroom
      ? t('tasks.classroom')
      : `${t('tasks.videoCourse')} • ${item.type === 'video' ? 'Dars' : 'Oylik'}`;

    return (
      <TouchableOpacity
        activeOpacity={0.85}
        style={[
          styles.card,
          { backgroundColor: theme.cardBackground, borderColor: theme.border },
        ]}
        onPress={() =>
          navigation.navigate('TestResultDetail', {
            resultId: item.result_id ?? item.id,
            title: item.resolvedTitle,
            item,
          })
        }
      >
        <View style={[styles.scoreCircle, { backgroundColor: `${accent}20`, borderColor: accent }]}>
          <Text style={[styles.scoreText, { color: accent }]}>{score}%</Text>
        </View>

        <View style={styles.cardBody}>
          <View style={styles.cardHeader}>
            <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>
              {item.resolvedTitle}
            </Text>
          </View>

          {/* Distinct Video Course vs Classroom Source Badge */}
          <View style={styles.sourceRow}>
            <View style={[styles.sourcePill, { backgroundColor: `${sourceColor}1D`, borderColor: `${sourceColor}55` }]}>
              <Ionicons
                name={isClassroom ? 'school-outline' : 'play-circle-outline'}
                size={12}
                color={sourceColor}
              />
              <Text style={[styles.sourcePillText, { color: sourceColor }]}>{sourceLabel}</Text>
            </View>
            {Boolean(item.classroomName) && (
              <Text style={[styles.attemptText, { color: theme.secondaryText }]} numberOfLines={1}>
                {item.classroomName}
              </Text>
            )}
          </View>

          <View style={styles.metaRow}>
            <Ionicons
              name={passed ? 'checkmark-circle' : 'close-circle'}
              size={14}
              color={accent}
            />
            <Text style={[styles.statusText, { color: accent }]}>
              {passed ? "O'tgan" : "O'tmagan"} (min {passScore}%)
            </Text>
            {!isClassroom && (
              <Text style={[styles.attemptText, { color: theme.secondaryText }]}>
                • {item.attempt || 1}-urinish
              </Text>
            )}
          </View>
        </View>

        <Feather name="chevron-right" size={18} color={theme.secondaryText} />
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
          onPress={() => navigation.goBack()}
        >
          <Feather name="arrow-left" size={20} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>{t('tasks.testsTitle')}</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Filter Tabs: All / Video Course / Classroom */}
      <View style={[styles.filterBar, { borderBottomColor: theme.border }]}>
        {[
          { key: 'all', label: t('tasks.all'), icon: 'layers' },
          { key: 'course', label: t('tasks.videoCourse'), icon: 'play-circle' },
          { key: 'classroom', label: t('tasks.classroom'), icon: 'school-outline' },
        ].map((tab) => {
          const active = sourceFilter === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setSourceFilter(tab.key as SourceFilter)}
              style={[
                styles.filterTab,
                {
                  backgroundColor: active ? theme.primary : theme.cardBackground,
                  borderColor: active ? theme.primary : theme.border,
                },
              ]}
            >
              <Ionicons
                name={tab.icon as any}
                size={14}
                color={active ? '#fff' : theme.secondaryText}
              />
              <Text style={[styles.filterTabText, { color: active ? '#fff' : theme.secondaryText }]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.secondaryText }]}>Yuklanmoqda...</Text>
        </View>
      ) : errorMsg && results.length === 0 ? (
        <View style={styles.centerBox}>
          <Feather name="alert-circle" size={40} color="#ef4444" />
          <Text style={[styles.errorText, { color: theme.text }]}>{errorMsg}</Text>
          <TouchableOpacity
            onPress={() => {
              setLoading(true);
              loadResults();
            }}
            style={[styles.retryBtn, { backgroundColor: theme.primary }]}
          >
            <Text style={styles.retryBtnText}>Qayta urinish</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredResults}
          renderItem={renderResultCard}
          keyExtractor={(item, idx) => `${item.source}-${String(item.result_id || item.id || idx)}-${idx}`}
          contentContainerStyle={styles.listContainer}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.primary}
              colors={[theme.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <View style={[styles.emptyIconWrap, { backgroundColor: theme.cardBackground }]}>
                <Feather name="check-square" size={32} color={theme.secondaryText} />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                Test natijalari yo'q
              </Text>
              <Text style={[styles.emptySub, { color: theme.secondaryText }]}>
                Video darslik va Sinfxona testlari natijalari shu yerda saqlanadi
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
    paddingVertical: 10,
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
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  filterBar: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  filterTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  filterTabText: {
    fontSize: 12,
    fontWeight: '800',
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  loadingText: { fontSize: 14.5 },
  errorText: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
  retryBtn: { paddingHorizontal: 20, paddingVertical: 11, borderRadius: 12 },
  retryBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  listContainer: { padding: 16, paddingBottom: 32 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
    gap: 12,
  },
  scoreCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreText: { fontSize: 13.5, fontWeight: '900' },
  cardBody: { flex: 1, gap: 6 },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: { flex: 1, fontSize: 15, fontWeight: '800', lineHeight: 20 },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  sourcePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  sourcePillText: { fontSize: 11, fontWeight: '800' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  statusText: { fontSize: 12.5, fontWeight: '700' },
  attemptText: { fontSize: 12 },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 64,
    paddingHorizontal: 24,
  },
  emptyIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: { fontSize: 17, fontWeight: '700', marginBottom: 6 },
  emptySub: { fontSize: 13.5, textAlign: 'center', lineHeight: 20 },
});
