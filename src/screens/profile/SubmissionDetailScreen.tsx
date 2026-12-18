import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Linking,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTheme } from '../../context/ThemeContext';
import { getSubmissionDetail } from '../../services/apiProfile';
import { BaseUrlReels } from '../../services/apiService';

function resolveMediaUrl(path?: string | null): string | null {
  if (!path) return null;
  const s = String(path);
  if (s.startsWith('http://') || s.startsWith('https://')) return s;
  return `${BaseUrlReels}${s.startsWith('/') ? '' : '/'}${s}`;
}

function isImagePath(url?: string | null): boolean {
  if (!url) return false;
  return /\.(jpe?g|png|gif|webp|bmp)$/i.test(url.split('?')[0]);
}

function formatDate(dateStr?: string | null, withTime = false): string {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    if (withTime) {
      return d.toLocaleString('uz-UZ', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    }
    return d.toLocaleDateString('uz-UZ', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return String(dateStr);
  }
}

export default function SubmissionDetailScreen({ navigation, route }: any) {
  const { theme } = useTheme();
  const { submissionId, item } = route.params || {};

  const [detail, setDetail] = useState<any>(item || null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    if (item?.source === 'classroom') {
      setDetail(item);
      setLoading(false);
      return;
    }
    if (!submissionId) {
      setLoading(false);
      setErrorMsg("Vazifa ID si topilmadi.");
      return;
    }
    try {
      setLoading(true);
      setErrorMsg(null);
      const data = await getSubmissionDetail(submissionId);
      setDetail(data);
    } catch (e: any) {
      console.warn('Error loading submission detail:', e?.message);
      if (!detail) {
        setErrorMsg("Vazifa ma'lumotlarini yuklab bo'lmadi.");
      }
    } finally {
      setLoading(false);
    }
  }, [submissionId, item]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const openUrl = (url?: string | null) => {
    if (!url) return;
    Linking.openURL(url).catch(() => {
      Alert.alert('Xatolik', "Havola yoki faylni ochib bo'lmadi");
    });
  };

  const hasGrade = detail?.grade !== null && detail?.grade !== undefined;
  const maxPts = detail?.assignment?.max_points || 100;
  const passed = hasGrade && Number(detail.grade) >= maxPts * 0.6;
  const attachmentUrl = resolveMediaUrl(detail?.attachment);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
      {/* Top Header */}
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.backBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
        >
          <Feather name="arrow-left" size={20} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]} numberOfLines={1}>
          Vazifa tafsilotlari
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
          {/* Grade / Status Banner */}
          <View
            style={[
              styles.card,
              {
                backgroundColor: hasGrade
                  ? passed
                    ? 'rgba(16, 185, 129, 0.12)'
                    : 'rgba(239, 68, 68, 0.12)'
                  : theme.cardBackground,
                borderColor: hasGrade
                  ? passed
                    ? 'rgba(16, 185, 129, 0.4)'
                    : 'rgba(239, 68, 68, 0.4)'
                  : theme.border,
              },
            ]}
          >
            <View style={styles.gradeHeaderRow}>
              <View
                style={[
                  styles.statusIconWrap,
                  {
                    backgroundColor: hasGrade
                      ? passed
                        ? '#10b981'
                        : '#ef4444'
                      : 'rgba(245, 158, 11, 0.18)',
                  },
                ]}
              >
                <Ionicons
                  name={hasGrade ? (passed ? 'trophy' : 'alert') : 'hourglass-outline'}
                  size={24}
                  color={hasGrade ? '#fff' : '#f59e0b'}
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={[styles.statusHeading, { color: theme.text }]}>
                  {hasGrade ? `${detail.grade} / ${maxPts} ball` : 'Tekshirilmoqda'}
                </Text>
                <Text style={[styles.statusSub, { color: theme.secondaryText }]}>
                  {hasGrade
                    ? passed
                      ? "Vazifa muvaffaqiyatli baholangan"
                      : "O'qituvchi izohini ko'rib chiqing"
                    : "O'qituvchi tomonidan tekshirilishi kutilmoqda"}
                </Text>
              </View>
            </View>

            {Boolean(detail?.feedback) && (
              <View style={[styles.feedbackBox, { backgroundColor: theme.background, borderColor: theme.border }]}>
                <Text style={[styles.subLabel, { color: theme.primary }]}>O'qituvchi izohi:</Text>
                <Text style={[styles.feedbackBody, { color: theme.text }]}>{detail.feedback}</Text>
              </View>
            )}
          </View>

          {/* Assignment Details */}
          <View style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
            <View style={styles.sectionTitleRow}>
              <Ionicons
                name={detail?.source === 'classroom' ? 'school-outline' : 'play-circle-outline'}
                size={18}
                color={detail?.source === 'classroom' ? '#0ea5e9' : theme.primary}
              />
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                {detail?.source === 'classroom' ? 'Sinfxona (Classroom) vazifasi' : 'Video darslik vazifasi'}
              </Text>
            </View>

            <Text style={[styles.assignmentTitle, { color: theme.text }]}>
              {detail?.assignment?.title || detail?.resolvedTitle || 'Vazifa'}
            </Text>

            {Boolean(detail?.assignment?.description) && (
              <Text style={[styles.assignmentDesc, { color: theme.secondaryText }]}>
                {detail.assignment.description}
              </Text>
            )}

            <View style={[styles.metaGrid, { borderTopColor: theme.border }]}>
              {Boolean(detail?.assignment?.due_at) && (
                <View style={styles.metaRow}>
                  <Feather name="calendar" size={15} color={theme.secondaryText} />
                  <Text style={[styles.metaLabel, { color: theme.secondaryText }]}>Muddat:</Text>
                  <Text style={[styles.metaVal, { color: theme.text }]}>
                    {formatDate(detail.assignment.due_at)}
                  </Text>
                </View>
              )}
              <View style={styles.metaRow}>
                <Feather name="award" size={15} color={theme.secondaryText} />
                <Text style={[styles.metaLabel, { color: theme.secondaryText }]}>Maksimal ball:</Text>
                <Text style={[styles.metaVal, { color: theme.primary }]}>{maxPts}</Text>
              </View>
              {Boolean(detail?.course_type) && (
                <View style={styles.metaRow}>
                  <Feather name="book-open" size={15} color={theme.secondaryText} />
                  <Text style={[styles.metaLabel, { color: theme.secondaryText }]}>Kurs / Bo'lim:</Text>
                  <Text style={[styles.metaVal, { color: theme.text }]} numberOfLines={1}>
                    {detail.course_type.course_title} ({detail.course_type.name})
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Submitted Work */}
          <View style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
            <View style={styles.sectionTitleRow}>
              <Feather name="upload-cloud" size={18} color="#38bdf8" />
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Siz yuborgan javob</Text>
            </View>

            <View style={styles.metaRow}>
              <Feather name="clock" size={15} color={theme.secondaryText} />
              <Text style={[styles.metaLabel, { color: theme.secondaryText }]}>Yuborilgan vaqt:</Text>
              <Text style={[styles.metaVal, { color: theme.text }]}>
                {formatDate(detail?.submitted_at, true)}
              </Text>
            </View>

            {Boolean(detail?.text_answer) && (
              <View style={[styles.answerBox, { backgroundColor: theme.background, borderColor: theme.border }]}>
                <Text style={[styles.subLabel, { color: theme.secondaryText }]}>Javob matni:</Text>
                <Text style={[styles.answerText, { color: theme.text }]}>{detail.text_answer}</Text>
              </View>
            )}

            {Boolean(detail?.external_link) && (
              <TouchableOpacity
                onPress={() => openUrl(detail.external_link)}
                style={[styles.linkBtn, { backgroundColor: 'rgba(16, 185, 129, 0.12)', borderColor: theme.primary }]}
              >
                <Feather name="link" size={17} color={theme.primary} />
                <Text style={[styles.linkText, { color: theme.primary }]} numberOfLines={1}>
                  {detail.external_link}
                </Text>
                <Feather name="external-link" size={16} color={theme.primary} />
              </TouchableOpacity>
            )}

            {attachmentUrl && (
              <View style={styles.attachmentWrap}>
                <Text style={[styles.subLabel, { color: theme.secondaryText }]}>Yuklangan fayl:</Text>
                {isImagePath(attachmentUrl) ? (
                  <Image source={{ uri: attachmentUrl }} style={styles.attachmentImg} resizeMode="contain" />
                ) : null}
                <TouchableOpacity
                  onPress={() => openUrl(attachmentUrl)}
                  style={[styles.fileBtn, { backgroundColor: theme.background, borderColor: theme.border }]}
                >
                  <Feather name="file" size={18} color={theme.primary} />
                  <Text style={[styles.fileName, { color: theme.text }]} numberOfLines={1}>
                    {String(detail.attachment).split('/').pop() || 'Faylni ochish'}
                  </Text>
                  <Feather name="download" size={17} color={theme.primary} />
                </TouchableOpacity>
              </View>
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
  gradeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  statusIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusHeading: { fontSize: 18, fontWeight: '900' },
  statusSub: { fontSize: 13, marginTop: 2 },
  feedbackBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
  },
  feedbackBody: { fontSize: 13.5, lineHeight: 19 },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  assignmentTitle: { fontSize: 17, fontWeight: '800', lineHeight: 22 },
  assignmentDesc: { fontSize: 13.5, lineHeight: 20 },
  metaGrid: {
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metaLabel: { fontSize: 13, fontWeight: '600' },
  metaVal: { fontSize: 13, fontWeight: '700', flex: 1 },
  subLabel: { fontSize: 12, fontWeight: '700' },
  answerBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  answerText: { fontSize: 14, lineHeight: 20 },
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  linkText: { flex: 1, fontSize: 13.5, fontWeight: '600' },
  attachmentWrap: { gap: 8 },
  attachmentImg: {
    width: '100%',
    height: 220,
    borderRadius: 12,
    backgroundColor: '#000',
  },
  fileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  fileName: { flex: 1, fontSize: 13.5, fontWeight: '600' },
});
