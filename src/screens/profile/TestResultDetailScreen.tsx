import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTheme } from '../../context/ThemeContext';
import { getTestResultDetail } from '../../services/apiProfile';

function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return '-';
  try {
    return new Date(dateStr).toLocaleString('uz-UZ', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(dateStr);
  }
}

export default function TestResultDetailScreen({ navigation, route }: any) {
  const { theme } = useTheme();
  const { resultId, item } = route.params || {};

  const [detail, setDetail] = useState<any>(item || null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    if (item?.source === 'classroom' || !resultId) {
      if (item) {
        setDetail(item);
        setLoading(false);
        return;
      }
      setLoading(false);
      setErrorMsg("Test natijasi ID si topilmadi.");
      return;
    }
    try {
      setLoading(true);
      setErrorMsg(null);
      const data = await getTestResultDetail(resultId);
      setDetail(data);
    } catch (e: any) {
      console.warn('Error loading test result detail:', e?.message);
      if (!detail) {
        setErrorMsg("Test natijalarini yuklab bo'lmadi.");
      }
    } finally {
      setLoading(false);
    }
  }, [resultId, item]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const score = Number(detail?.score ?? 0);
  const passScore = Number(detail?.pass_score ?? 50);
  const passed = Boolean(detail?.is_passed ?? score >= passScore);
  const questions = Array.isArray(detail?.questions) ? detail.questions : [];
  const correctCount = questions.filter((q: any) => q.is_correct).length;
  const wrongCount = Math.max(0, questions.length - correctCount);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
      {/* Top Bar */}
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.backBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
        >
          <Feather name="arrow-left" size={20} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]} numberOfLines={1}>
          Test natijalari
        </Text>
        <View style={{ width: 40 }} />
      </View>

      {loading && !detail ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.secondaryText }]}>Yuklanmoqda...</Text>
        </View>
      ) : errorMsg && !detail ? (
        <View style={styles.centerBox}>
          <Feather name="alert-circle" size={40} color="#ef4444" />
          <Text style={[styles.errorText, { color: theme.text }]}>{errorMsg}</Text>
          <TouchableOpacity
            onPress={loadDetail}
            style={[styles.retryBtn, { backgroundColor: theme.primary }]}
          >
            <Text style={styles.retryBtnText}>Qayta urinish</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Score Hero Card */}
          <View
            style={[
              styles.card,
              {
                backgroundColor: passed
                  ? 'rgba(16, 185, 129, 0.12)'
                  : 'rgba(239, 68, 68, 0.12)',
                borderColor: passed
                  ? 'rgba(16, 185, 129, 0.42)'
                  : 'rgba(239, 68, 68, 0.42)',
              },
            ]}
          >
            <View style={styles.scoreRow}>
              <View
                style={[
                  styles.scoreCircle,
                  { backgroundColor: passed ? '#10b981' : '#ef4444' },
                ]}
              >
                <Text style={styles.scoreNum}>{score}%</Text>
                <Text style={styles.scoreLabel}>ball</Text>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={[styles.statusTitle, { color: theme.text }]}>
                  {passed ? "Testdan o'tdingiz!" : "Qayta urinib ko'ring"}
                </Text>
                <Text style={[styles.statusSub, { color: theme.secondaryText }]}>
                  {detail?.test_title || 'Test'} • {detail?.attempt || 1}-urinish
                </Text>
                <Text style={[styles.statusSub, { color: theme.secondaryText }]}>
                  O'tish bali: {passScore}%
                </Text>
              </View>
            </View>

            <View style={styles.statsStrip}>
              <View style={styles.statBox}>
                <Text style={[styles.statVal, { color: theme.text }]}>{questions.length}</Text>
                <Text style={[styles.statLbl, { color: theme.secondaryText }]}>Jami savol</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={[styles.statVal, { color: '#10b981' }]}>{correctCount}</Text>
                <Text style={[styles.statLbl, { color: theme.secondaryText }]}>To'g'ri</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={[styles.statVal, { color: '#ef4444' }]}>{wrongCount}</Text>
                <Text style={[styles.statLbl, { color: theme.secondaryText }]}>Noto'g'ri</Text>
              </View>
            </View>
          </View>

          {/* Meta Info */}
          <View style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
            <View style={styles.metaRow}>
              <Ionicons
                name={detail?.source === 'classroom' ? 'school-outline' : 'play-circle-outline'}
                size={16}
                color={detail?.source === 'classroom' ? '#0ea5e9' : theme.primary}
              />
              <Text style={[styles.metaLabel, { color: theme.secondaryText }]}>Manba:</Text>
              <Text style={[styles.metaVal, { color: detail?.source === 'classroom' ? '#0ea5e9' : theme.primary }]}>
                {detail?.source === 'classroom' ? 'Sinfxona (Classroom)' : 'Video darslik'}
              </Text>
            </View>
            {Boolean(detail?.course_video?.title) && (
              <View style={styles.metaRow}>
                <Feather name="play-circle" size={16} color={theme.primary} />
                <Text style={[styles.metaLabel, { color: theme.secondaryText }]}>Dars:</Text>
                <Text style={[styles.metaVal, { color: theme.text }]} numberOfLines={1}>
                  {detail.course_video.title}
                </Text>
              </View>
            )}
            <View style={styles.metaRow}>
              <Feather name="clock" size={15} color={theme.secondaryText} />
              <Text style={[styles.metaLabel, { color: theme.secondaryText }]}>Boshlangan:</Text>
              <Text style={[styles.metaVal, { color: theme.text }]}>
                {formatDateTime(detail?.started_at)}
              </Text>
            </View>
            <View style={styles.metaRow}>
              <Feather name="check-circle" size={15} color={theme.secondaryText} />
              <Text style={[styles.metaLabel, { color: theme.secondaryText }]}>Tugatilgan:</Text>
              <Text style={[styles.metaVal, { color: theme.text }]}>
                {formatDateTime(detail?.completed_at)}
              </Text>
            </View>
          </View>

          {/* Questions Review */}
          <View style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
            <View style={styles.sectionTitleRow}>
              <Feather name="list" size={18} color={theme.primary} />
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                Savollar va javoblar ({questions.length})
              </Text>
            </View>

            {questions.length === 0 && loading ? (
              <ActivityIndicator size="small" color={theme.primary} style={{ marginVertical: 16 }} />
            ) : questions.length === 0 ? (
              <Text style={[styles.emptyQuestions, { color: theme.secondaryText }]}>
                Savollar tafsiloti mavjud emas.
              </Text>
            ) : (
              questions.map((question: any, idx: number) => (
                <View
                  key={question.question_id || idx}
                  style={[
                    styles.questionCard,
                    {
                      backgroundColor: theme.background,
                      borderColor: question.is_correct ? '#10b981' : '#ef4444',
                    },
                  ]}
                >
                  <View style={styles.questionHead}>
                    <View style={[styles.qBadge, { backgroundColor: theme.cardBackground }]}>
                      <Text style={[styles.qBadgeText, { color: theme.text }]}>
                        {question.order || idx + 1}-savol
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.qStatusBadge,
                        { backgroundColor: question.is_correct ? '#10b981' : '#ef4444' },
                      ]}
                    >
                      <Ionicons
                        name={question.is_correct ? 'checkmark' : 'close'}
                        size={14}
                        color="#fff"
                      />
                      <Text style={styles.qStatusText}>
                        {question.is_correct ? "To'g'ri" : 'Xato'}
                      </Text>
                    </View>
                  </View>

                  <Text style={[styles.questionText, { color: theme.text }]}>{question.text}</Text>

                  <View style={{ gap: 7 }}>
                    {question.options?.map((opt: any) => {
                      const isSel = Boolean(opt.is_selected);
                      const isCor = Boolean(opt.is_correct);
                      let bg = theme.cardBackground;
                      let border = theme.border;
                      let icon: any = 'ellipse-outline';
                      let iconCol = theme.secondaryText;

                      if (isSel && isCor) {
                        bg = 'rgba(16, 185, 129, 0.16)';
                        border = '#10b981';
                        icon = 'checkmark-circle';
                        iconCol = '#10b981';
                      } else if (isSel && !isCor) {
                        bg = 'rgba(239, 68, 68, 0.16)';
                        border = '#ef4444';
                        icon = 'close-circle';
                        iconCol = '#ef4444';
                      } else if (!isSel && isCor) {
                        bg = 'rgba(16, 185, 129, 0.08)';
                        border = '#10b981';
                        icon = 'checkmark-circle-outline';
                        iconCol = '#10b981';
                      }

                      return (
                        <View
                          key={opt.id}
                          style={[styles.optionRow, { backgroundColor: bg, borderColor: border }]}
                        >
                          <Ionicons name={icon} size={18} color={iconCol} />
                          <Text style={[styles.optionText, { color: theme.text }]}>{opt.text}</Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              ))
            )}
          </View>
        </ScrollView>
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
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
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
  retryBtn: {
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 12,
    marginTop: 4,
  },
  retryBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  scrollContent: {
    padding: 16,
    paddingBottom: 36,
    gap: 14,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  scoreCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreNum: { color: '#fff', fontSize: 19, fontWeight: '900' },
  scoreLabel: { color: '#f8fafc', fontSize: 11, fontWeight: '600' },
  statusTitle: { fontSize: 17, fontWeight: '800' },
  statusSub: { fontSize: 13, marginTop: 2 },
  statsStrip: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(148, 163, 184, 0.25)',
  },
  statBox: { alignItems: 'center' },
  statVal: { fontSize: 18, fontWeight: '900' },
  statLbl: { fontSize: 12, marginTop: 2 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metaLabel: { fontSize: 13, fontWeight: '600' },
  metaVal: { fontSize: 13, fontWeight: '700', flex: 1 },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  emptyQuestions: { fontSize: 13.5, textAlign: 'center', paddingVertical: 14 },
  questionCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
    gap: 10,
  },
  questionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  qBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  qBadgeText: { fontSize: 12, fontWeight: '700' },
  qStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  qStatusText: { color: '#fff', fontSize: 11.5, fontWeight: '700' },
  questionText: { fontSize: 14.5, fontWeight: '700', lineHeight: 20 },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  optionText: { flex: 1, fontSize: 13.5, lineHeight: 18 },
});
