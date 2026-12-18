import React, { useEffect, useState, useCallback } from 'react';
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
import { getSubmittedAssignments } from '../../services/apiProfile';

export default function SubmittedAssignmentsScreen({ navigation }: any) {
  const { theme } = useTheme();
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadSubmissions = useCallback(async () => {
    try {
      setErrorMsg(null);
      const data = await getSubmittedAssignments();
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.submissions)
          ? data.submissions
          : Array.isArray(data?.results)
            ? data.results
            : [];
      setSubmissions(list);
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

  const renderAssignmentCard = ({ item }: { item: any }) => {
    const hasGrade = item.grade !== null && item.grade !== undefined;
    const maxPts = item.assignment?.max_points || 100;
    const passed = hasGrade && Number(item.grade) >= maxPts * 0.6;
    const gradeColor = hasGrade ? (passed ? '#10b981' : '#ef4444') : '#f59e0b';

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
            title: item.assignment?.title,
            item,
          })
        }
      >
        <View style={[styles.iconContainer, { backgroundColor: `${gradeColor}20` }]}>
          <Ionicons
            name={hasGrade ? 'checkmark-done' : 'time-outline'}
            size={24}
            color={gradeColor}
          />
        </View>

        <View style={styles.cardBody}>
          <View style={styles.cardHeader}>
            <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>
              {item.assignment?.title || 'Vazifa'}
            </Text>
            <View
              style={[
                styles.typeBadge,
                { backgroundColor: item.type === 'video' ? '#8b5cf6' : theme.primary },
              ]}
            >
              <Text style={styles.typeBadgeText}>
                {item.type === 'video' ? 'Dars' : 'Oylik'}
              </Text>
            </View>
          </View>

          {Boolean(item.course_type?.course_title || item.course_title) && (
            <Text style={[styles.courseLabel, { color: theme.secondaryText }]} numberOfLines={1}>
              {item.course_type?.course_title || item.course_title}
            </Text>
          )}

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
        <Text style={[styles.headerTitle, { color: theme.text }]}>Yuborilgan vazifalar</Text>
        <View style={{ width: 40 }} />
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
          data={submissions}
          renderItem={renderAssignmentCard}
          keyExtractor={(item, idx) => String(item.id || idx)}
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
                Kurslardagi topshirilgan vazifalar shu yerda ko'rinadi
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
  cardBody: { flex: 1, gap: 5 },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: { flex: 1, fontSize: 15, fontWeight: '700', lineHeight: 20 },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  typeBadgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  courseLabel: { fontSize: 12.5 },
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
