import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Image,
  Alert,
} from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  CourseCommentItem,
  getCourseComments,
  getVideoComments,
  postCourseComment,
  postVideoComment,
  rateCourse,
} from '../../services/apiCourseFeedback';
import { BaseUrlReels } from '../../services/apiService';
import { checkLogin } from '../../utils/authUtils';

function resolveAvatar(avatar?: string | null): string | null {
  if (!avatar) return null;
  if (avatar.startsWith('http://') || avatar.startsWith('https://')) return avatar;
  return `${BaseUrlReels}${avatar.startsWith('/') ? '' : '/'}${avatar}`;
}

function formatShortDate(dateStr?: string): string {
  if (!dateStr) return '';
  try {
    return new Date(dateStr).toLocaleDateString('uz-UZ');
  } catch {
    return '';
  }
}

export default function CourseFeedbackSection({
  mode = 'course',
  courseId,
  videoId,
  initialRating,
  navigation,
  onCountChange,
  compactHeader = false,
}: {
  mode?: 'course' | 'video';
  courseId?: number;
  videoId?: number;
  initialRating?: number;
  navigation: any;
  onCountChange?: (count: number) => void;
  compactHeader?: boolean;
}) {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const targetId = mode === 'video' ? videoId : courseId;

  const [comments, setComments] = useState<CourseCommentItem[]>([]);
  const [count, setCount] = useState(0);
  const [nextUrl, setNextUrl] = useState<string | null>(null);
  const [avgRating, setAvgRating] = useState<number>(Number(initialRating || 0));
  const [selectedStars, setSelectedStars] = useState<number>(5);
  const [userRated, setUserRated] = useState<number | null>(null);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<CourseCommentItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [ratingBusy, setRatingBusy] = useState(false);
  const onCountChangeRef = useRef(onCountChange);
  onCountChangeRef.current = onCountChange;

  const loadComments = useCallback(async () => {
    if (!targetId) return;
    setLoading(true);
    try {
      const res =
        mode === 'video'
          ? await getVideoComments(targetId)
          : await getCourseComments(targetId);
      setComments(res.results);
      setCount(res.count);
      setNextUrl(res.next);
      if (typeof res.average_rating === 'number') {
        setAvgRating(res.average_rating);
      }
      if (typeof res.user_rating === 'number') {
        setUserRated(res.user_rating);
        setSelectedStars(res.user_rating);
      }
      onCountChangeRef.current?.(res.count);
    } catch (e) {
      console.warn('Comments load failed:', e);
    } finally {
      setLoading(false);
    }
  }, [mode, targetId]);

  useEffect(() => {
    loadComments();
  }, [loadComments]);

  const handleRate = async (stars: number) => {
    if (mode !== 'course' || !courseId || ratingBusy) return;
    const isLogged = await checkLogin(navigation);
    if (!isLogged) return;

    setSelectedStars(stars);
    setRatingBusy(true);
    const res = await rateCourse(courseId, stars);
    setRatingBusy(false);

    if (res.success) {
      setUserRated(stars);
      if (typeof res.average_rating === 'number') {
        setAvgRating(res.average_rating);
      }
      Alert.alert('Rahmat!', `${stars} yulduzli bahoingiz saqlandi.`);
    } else if (res.error) {
      Alert.alert('Xatolik', res.error);
    }
  };

  const handleSendComment = async () => {
    if (!targetId || !text.trim() || submitting) return;
    const isLogged = await checkLogin(navigation);
    if (!isLogged) return;

    setSubmitting(true);
    const payload = {
      text: text.trim(),
      rating: replyTo ? undefined : selectedStars,
      parent_id: replyTo?.id,
    };
    const res =
      mode === 'video'
        ? await postVideoComment(targetId, payload)
        : await postCourseComment(targetId, payload);
    setSubmitting(false);

    if (res.success) {
      setText('');
      setReplyTo(null);
      await loadComments();
    } else {
      Alert.alert('Xatolik', res.error || "Sharh yuborilmadi");
    }
  };

  const handleLoadMore = async () => {
    if (mode !== 'course' || !courseId || !nextUrl) return;
    const res = await getCourseComments(courseId, nextUrl);
    setComments((prev) => [...prev, ...res.results]);
    setNextUrl(res.next);
  };

  if (!targetId) return null;

  return (
    <View style={[styles.section, compactHeader && { borderTopWidth: 0, marginTop: 0, paddingTop: 8 }]}>
      {!compactHeader && (
        <View style={styles.sectionHeader}>
          <View style={styles.titleRow}>
            <Feather name="message-square" size={18} color={theme.primary} />
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {mode === 'video'
                ? t('feedback.videoTitle', 'Video darslik sharhlari')
                : t('feedback.courseTitle', 'Kurs sharhlari va baholash')}
            </Text>
          </View>
          <View style={[styles.countPill, { backgroundColor: 'rgba(16, 185, 129, 0.14)' }]}>
            <Text style={[styles.countText, { color: theme.primary }]}>
              {count}{t('feedback.countSuffix', ' ta') ? ` ${t('feedback.countSuffix', 'ta')}` : ''}
            </Text>
          </View>
        </View>
      )}

      {mode === 'course' && (
        <View style={[styles.ratingCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
          <View style={styles.ratingLeft}>
            <Text style={[styles.ratingBig, { color: theme.text }]}>
              {avgRating > 0 ? avgRating.toFixed(1) : '5.0'}
            </Text>
            <Text style={[styles.ratingSub, { color: theme.secondaryText }]}>
              {t('feedback.avgRating', "O'rtacha baho")}
            </Text>
          </View>

          <View style={styles.ratingRight}>
            <Text style={[styles.ratePrompt, { color: theme.secondaryText }]}>
              {userRated
                ? `${t('feedback.yourRating', 'Sizning bahoingiz:')} ${userRated}/5`
                : t('feedback.rateCourse', 'Kursni baholang:')}
            </Text>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= selectedStars;
                return (
                  <TouchableOpacity
                    key={star}
                    onPress={() => handleRate(star)}
                    disabled={ratingBusy}
                    style={styles.starBtn}
                  >
                    <Ionicons
                      name={active ? 'star' : 'star-outline'}
                      size={24}
                      color={active ? '#facc15' : theme.secondaryText}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      )}

      {/* Composer */}
      <View style={[styles.composerCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
        {replyTo && (
          <View style={styles.replyBanner}>
            <Text style={[styles.replyText, { color: theme.primary }]} numberOfLines={1}>
              @{replyTo.user?.username || 'User'} — {t('feedback.replyingTo', 'javob yozilmoqda')}
            </Text>
            <TouchableOpacity onPress={() => setReplyTo(null)}>
              <Feather name="x" size={16} color={theme.secondaryText} />
            </TouchableOpacity>
          </View>
        )}
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={
            mode === 'video'
              ? t('feedback.videoPlaceholder', 'Ushbu video darslik haqida savol yoki sharhingizni yozing...')
              : t('feedback.coursePlaceholder', 'Kurs haqida fikr va sharhingizni yozing...')
          }
          placeholderTextColor={theme.placeholderText}
          multiline
          maxLength={600}
          style={[
            styles.input,
            {
              backgroundColor: theme.inputBackground,
              borderColor: theme.border,
              color: theme.inputText,
            },
          ]}
        />
        <TouchableOpacity
          onPress={handleSendComment}
          disabled={!text.trim() || submitting}
          style={[
            styles.submitBtn,
            {
              backgroundColor: text.trim() && !submitting ? theme.primary : theme.border,
            },
          ]}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Feather name="send" size={15} color="#fff" />
              <Text style={styles.submitBtnText}>{t('feedback.submit', 'Sharh qoldirish')}</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Comments List */}
      {loading ? (
        <ActivityIndicator size="small" color={theme.primary} style={{ marginVertical: 16 }} />
      ) : comments.length === 0 ? (
        <View style={[styles.emptyBox, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
          <Feather name="message-circle" size={26} color={theme.secondaryText} />
          <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
            {t('feedback.empty', "Hali sharhlar yo'q. Birinchi bo'lib fikr bildiring!")}
          </Text>
        </View>
      ) : (
        <View style={styles.commentsList}>
          {comments.map((item) => {
            const avatar = resolveAvatar(item.user?.avatar);
            const authorName =
              [item.user?.first_name, item.user?.last_name].filter(Boolean).join(' ') ||
              item.user?.username ||
              'Foydalanuvchi';

            return (
              <View
                key={item.id}
                style={[
                  styles.commentCard,
                  { backgroundColor: theme.cardBackground, borderColor: theme.border },
                ]}
              >
                <View style={styles.commentHead}>
                  {avatar ? (
                    <Image source={{ uri: avatar }} style={styles.avatar} />
                  ) : (
                    <View style={[styles.avatar, { backgroundColor: theme.primary }]}>
                      <Text style={styles.avatarInitial}>
                        {authorName.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                  )}

                  <View style={{ flex: 1 }}>
                    <Text style={[styles.authorName, { color: theme.text }]} numberOfLines={1}>
                      {authorName}
                    </Text>
                    <Text style={[styles.dateText, { color: theme.placeholderText }]}>
                      {formatShortDate(item.created_at)}
                    </Text>
                  </View>

                  {typeof item.rating === 'number' && item.rating > 0 && (
                    <View style={styles.ratingBadge}>
                      <Ionicons name="star" size={12} color="#facc15" />
                      <Text style={styles.ratingBadgeText}>{item.rating}</Text>
                    </View>
                  )}
                </View>

                <Text style={[styles.commentBody, { color: theme.secondaryText }]}>
                  {item.text}
                </Text>

                <TouchableOpacity onPress={() => setReplyTo(item)} style={styles.replyBtn}>
                  <Feather name="corner-up-left" size={13} color={theme.primary} />
                  <Text style={[styles.replyBtnText, { color: theme.primary }]}>{t('feedback.reply', 'Javob berish')}</Text>
                </TouchableOpacity>

                {Array.isArray(item.replies) && item.replies.length > 0 && (
                  <View style={[styles.repliesWrap, { borderLeftColor: theme.border }]}>
                    {item.replies.map((rep) => (
                      <View key={rep.id} style={styles.replyCard}>
                        <Text style={[styles.replyAuthor, { color: theme.text }]}>
                          {rep.user?.username || 'Foydalanuvchi'}
                        </Text>
                        <Text style={[styles.replyBody, { color: theme.secondaryText }]}>
                          {rep.text}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            );
          })}

          {nextUrl && (
            <TouchableOpacity
              onPress={handleLoadMore}
              style={[styles.loadMoreBtn, { borderColor: theme.border }]}
            >
              <Text style={[styles.loadMoreText, { color: theme.primary }]}>
                Yana sharhlarni ko'rish
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 20,
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: 'rgba(148, 163, 184, 0.2)',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: { fontSize: 17, fontWeight: '800' },
  countPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  countText: { fontSize: 12, fontWeight: '800' },
  ratingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 16,
    marginBottom: 12,
  },
  ratingLeft: {
    alignItems: 'center',
    paddingRight: 16,
    borderRightWidth: 1,
    borderRightColor: 'rgba(148, 163, 184, 0.2)',
  },
  ratingBig: { fontSize: 28, fontWeight: '900' },
  ratingSub: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  ratingRight: { flex: 1 },
  ratePrompt: { fontSize: 12.5, fontWeight: '600', marginBottom: 6 },
  starsRow: { flexDirection: 'row', gap: 6 },
  starBtn: { padding: 2 },
  composerCard: { padding: 14, borderRadius: 16, borderWidth: 1, marginBottom: 14 },
  replyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  replyText: { fontSize: 12, fontWeight: '700', flex: 1 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 74,
    textAlignVertical: 'top',
    fontSize: 14,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 10,
    paddingVertical: 11,
    borderRadius: 12,
  },
  submitBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  emptyBox: {
    alignItems: 'center',
    padding: 22,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
  },
  emptyText: { fontSize: 13.5, textAlign: 'center' },
  commentsList: { gap: 10 },
  commentCard: { padding: 14, borderRadius: 16, borderWidth: 1 },
  commentHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: { color: '#fff', fontWeight: '800', fontSize: 14 },
  authorName: { fontSize: 14, fontWeight: '700' },
  dateText: { fontSize: 11, marginTop: 1 },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(250, 204, 21, 0.14)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  ratingBadgeText: { color: '#facc15', fontSize: 12, fontWeight: '800' },
  commentBody: { fontSize: 13.5, lineHeight: 19 },
  replyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  replyBtnText: { fontSize: 12, fontWeight: '700' },
  repliesWrap: { marginTop: 10, paddingLeft: 12, borderLeftWidth: 2, gap: 8 },
  replyCard: { paddingVertical: 4 },
  replyAuthor: { fontSize: 12.5, fontWeight: '700' },
  replyBody: { fontSize: 13, lineHeight: 18, marginTop: 2 },
  loadMoreBtn: {
    alignItems: 'center',
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 6,
  },
  loadMoreText: { fontSize: 13, fontWeight: '700' },
});
