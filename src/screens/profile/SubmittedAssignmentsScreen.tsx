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
import { getSubmittedAssignments } from '../../services/apiProfile';
import apiService from '../../services/apiService';

type SourceFilter = 'all' | 'course' | 'classroom';

export default function SubmittedAssignmentsScreen({ navigation }: any) {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadSubmissions = useCallback(async () => {
    try {
      setErrorMsg(null);
      const [courseRes, classroomsRes] = await Promise.allSettled([
        getSubmittedAssignments(),
        apiService.get('/classrooms/mine/'),
      ]);

      const merged: any[] = [];

      if (courseRes.status === 'fulfilled') {
        const data = courseRes.value;
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.submissions)
            ? data.submissions
            : Array.isArray(data?.results)
              ? data.results
              : [];
        list.forEach((sub: any) => {
          merged.push({
            ...sub,
            source: 'course',
            resolvedTitle: sub.title || sub.assignment?.title || 'Vazifa',
            resolvedMaxPoints: sub.assignment?.max_points || 100,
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

        const subRequests = classrooms.slice(0, 10).map(async (cls: any) => {
          try {
            const res = await apiService.get(`/classrooms/${cls.id}/my-submissions/`);
            const items = Array.isArray(res.data?.results)
              ? res.data.results
              : Array.isArray(res.data)
                ? res.data
                : [];
            return items.map((s: any) => ({
              ...s,
              source: 'classroom',
              classroomName: cls.name || cls.subject || 'Sinfxona',
              topicName: s.assignment?.topic?.title,
              resolvedTitle: s.assignment?.title || s.title || 'Sinfxona vazifasi',
              resolvedMaxPoints: s.assignment?.max_points || 100,
            }));
          } catch {
            return [];
          }
        });

        const settledClsSubs = await Promise.all(subRequests);
        settledClsSubs.forEach((arr) => merged.push(...arr));
      }

      merged.sort((a, b) => {
        const da = a.submitted_at ? new Date(a.submitted_at).getTime() : 0;
        const db = b.submitted_at ? new Date(b.submitted_at).getTime() : 0;
        return db - da;
      });

      setSubmissions(merged);
      if (merged.length === 0 && courseRes.status === 'rejected') {
        setErrorMsg("Vazifalarni yuklab bo'lmadi. Qayta urinib ko'ring.");
      }
    } catch (error: any) {
      console.warn('Error loading submitted assignments:', error?.message);
      setErrorMsg("Vazifalarni yuklab bo'lmadi. Qayta urinib ko'ring.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadSubmissions();
  }, [loadSubmissions]);

  const onRefresh = () => {
    setRefreshing(true);
    loadSubmissions();
  };

  const filteredSubmissions = useMemo(() => {
    if (sourceFilter === 'all') return submissions;
    return submissions.filter((s) => s.source === sourceFilter);
  }, [submissions, sourceFilter]);

  const renderAssignmentCard = ({ item }: { item: any }) => {
    const hasGrade = item.grade !== null && item.grade !== undefined;
    const maxPts = item.resolvedMaxPoints || 100;
    const passed = hasGrade && Number(item.grade) >= maxPts * 0.6;
    const gradeColor = hasGrade ? (passed ? '#10b981' : '#ef4444') : '#f59e0b';
    const isClassroom = item.source === 'classroom';
    const sourceBadgeColor = isClassroom ? '#0ea5e9' : item.type === 'video' ? '#8b5cf6' : '#10b981';
    const sourceBadgeText = isClassroom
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
          navigation.navigate('SubmissionDetail', {
            submissionId: item.id,
            title: item.resolvedTitle,
            item,
          })
        }
      >
        <View style={[styles.iconContainer, { backgroundColor: `${sourceBadgeColor}20` }]}>
          <Ionicons
            name={isClassroom ? 'school' : 'play-circle'}
            size={24}
            color={sourceBadgeColor}
          />
        </View>

        <View style={styles.cardBody}>
          <View style={styles.cardHeader}>
            <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>
              {item.resolvedTitle}
            </Text>
          </View>

          {/* Unmistakable Video Course vs Classroom Source Badge */}
          <View style={styles.sourceRow}>
            <View style={[styles.sourcePill, { backgroundColor: `${sourceBadgeColor}1D`, borderColor: `${sourceBadgeColor}55` }]}>
              <Ionicons
                name={isClassroom ? 'school-outline' : 'videocam-outline'}
                size={12}
                color={sourceBadgeColor}
              />
              <Text style={[styles.sourcePillText, { color: sourceBadgeColor }]}>
                {sourceBadgeText}
              </Text>
            </View>

            {Boolean(item.classroomName || item.topicName || item.course_type?.course_title || item.course_title) && (
              <Text style={[styles.courseLabel, { color: theme.secondaryText }]} numberOfLines={1}>
                {item.classroomName
                  ? `${item.classroomName}${item.topicName ? ` (${item.topicName})` : ''}`
                  : item.course_type?.course_title || item.course_title}
              </Text>
            )}
          </View>

          <View style={styles.footerRow}>
            <View style={styles.gradeChip}>
              <Feather name={hasGrade ? 'award' : 'clock'} size={13} color={gradeColor} />
              <Text style={[styles.gradeText, { color: gradeColor }]}>
                {hasGrade ? `${item.grade} / ${maxPts} ball` : 'Tekshirilmoqda'}
              </Text>
            </View>

            <Feather name="chevron-right" size={18} color={theme.secondaryText} />
          </View>
        </View>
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
        <Text style={[styles.headerTitle, { color: theme.text }]}>{t('tasks.submittedTitle')}</Text>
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
      ) : errorMsg && submissions.length === 0 ? (
        <View style={styles.centerBox}>
          <Feather name="alert-circle" size={40} color="#ef4444" />
          <Text style={[styles.errorText, { color: theme.text }]}>{errorMsg}</Text>
          <TouchableOpacity
            onPress={() => {
              setLoading(true);
              loadSubmissions();
            }}
            style={[styles.retryBtn, { backgroundColor: theme.primary }]}
          >
            <Text style={styles.retryBtnText}>Qayta urinish</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredSubmissions}
          renderItem={renderAssignmentCard}
          keyExtractor={(item, idx) => `${item.source}-${String(item.id || idx)}-${idx}`}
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
                <Feather name="file-text" size={32} color={theme.secondaryText} />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                Yuborilgan vazifalar yo'q
              </Text>
              <Text style={[styles.emptySub, { color: theme.secondaryText }]}>
                Video darslik va Sinfxona vazifalaringiz shu yerda ko'rinadi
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
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  sourcePillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  courseLabel: { fontSize: 12, flexShrink: 1 },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  gradeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  gradeText: { fontSize: 13, fontWeight: '700' },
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
