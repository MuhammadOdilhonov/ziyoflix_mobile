// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useMemo, useRef, useState, useEffect, useCallback, memo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
  Dimensions,
  FlatList,
  StatusBar,
  Platform,
  BackHandler
} from 'react-native';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import Feather from 'react-native-vector-icons/Feather';
import { getCtTestByType, submitCtTest } from '../../services/apiCourseType';
import { useTheme } from '../../context/ThemeContext';

const { width } = Dimensions.get('window');

// Optimized Question Item component to prevent freezing
const QuestionItem = memo(({ question, index, answers, onAnswer, theme, scrollToQuestion, isLast }) => {
  return (
    <View style={[styles.questionPage, { width: width, backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.questionScrollContent} showsVerticalScrollIndicator={false} removeClippedSubviews={true}>
        <View style={[styles.questionCard, { backgroundColor: theme.cardBackground }]}>
          <View style={styles.questionHeader}>
            <View style={styles.qInfoBadge}>
              <Text style={styles.qNumText}>{index + 1}-savol</Text>
            </View>
            <Text style={[styles.pointsText, { color: theme.secondaryText }]}>Oylik test</Text>
          </View>
          <Text style={[styles.questionText, { color: theme.text }]}>
            {question.text}
          </Text>
        </View>

        <View style={styles.optionsContainer}>
          {(question.options || []).map((opt) => {
            const isSelected = answers[question.id] === opt.id;
            return (
              <TouchableOpacity
                key={opt.id}
                style={[
                  styles.optionButton,
                  { backgroundColor: theme.cardBackground, borderColor: theme.border },
                  isSelected && { borderColor: theme.primary, backgroundColor: 'rgba(59, 130, 246, 0.1)' }
                ]}
                onPress={() => onAnswer(question.id, opt.id)}
                activeOpacity={0.8}
              >
                <View style={[
                  styles.radioCircle,
                  { borderColor: theme.secondaryText },
                  isSelected && { borderColor: theme.primary, backgroundColor: theme.primary }
                ]}>
                  {isSelected && <Feather name="check" size={14} color="#fff" />}
                </View>
                <Text style={[styles.optionText, { color: theme.text }]}>{opt.text}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.navButtonsRow}>
          <TouchableOpacity
            style={[styles.navBtn, { backgroundColor: theme.cardBackground, opacity: index === 0 ? 0.5 : 1 }]}
            onPress={() => scrollToQuestion(index - 1)}
            disabled={index === 0}
          >
            <Feather name="chevron-left" size={24} color={theme.text} />
            <Text style={[styles.navBtnText, { color: theme.text }]}>Oldingi</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.navBtn, { backgroundColor: theme.cardBackground, opacity: isLast ? 0.5 : 1 }]}
            onPress={() => scrollToQuestion(index + 1)}
            disabled={isLast}
          >
            <Text style={[styles.navBtnText, { color: theme.text }]}>Keyingi</Text>
            <Feather name="chevron-right" size={24} color={theme.text} />
          </TouchableOpacity>
        </View>
        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
});

export default function MonthlyTestScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation();
  const route = useRoute();
  const { courseTypeId, title: passedTitle } = route.params || {};

  const [stage, setStage] = useState('loading'); // loading | intro | quiz | result
  const [testData, setTestData] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [confirmationVisible, setConfirmationVisible] = useState(false);

  const timerRef = useRef(null);
  const flatListRef = useRef(null);
  const navListRef = useRef(null);

  // Load test data
  useEffect(() => {
    (async () => {
      if (!courseTypeId) return;
      try {
        const data = await getCtTestByType(courseTypeId);
        if (data) {
          setTestData(data);
          setQuestions(data.questions || []);
          setTimeLeft((data.time_limit_minutes || 30) * 60);
          setStage('intro');
        } else {
          Alert.alert('Xato', 'Test topilmadi');
          navigation.goBack();
        }
      } catch (error) {
        console.error('Error loading monthly test:', error);
        Alert.alert('Xato', 'Test yuklanishida xatolik');
        navigation.goBack();
      }
    })();
  }, [courseTypeId]);

  // Block back button during test
  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (stage === 'quiz') {
          setConfirmationVisible(true);
          return true;
        }
        return false;
      };
      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [stage])
  );

  // Timer logic
  useEffect(() => {
    if (stage === 'quiz' && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft((s) => {
          if (s <= 1) {
            clearInterval(timerRef.current);
            handleSubmit();
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [stage]);

  const startQuiz = () => {
    setStage('quiz');
    StatusBar.setHidden(true);
  };

  const handleAnswer = useCallback((questionId, optionId) => {
    setAnswers(prev => ({ ...prev, [questionId]: optionId }));
  }, []);

  const handleSubmit = async () => {
    if (submitting) return;

    setSubmitting(true);
    setConfirmationVisible(false);
    if (timerRef.current) clearInterval(timerRef.current);
    StatusBar.setHidden(false);

    try {
      const answersArray = Object.keys(answers).map(qId => ({
        question_id: parseInt(qId),
        selected_option_id: answers[qId]
      }));

      const res = await submitCtTest({
        test_id: testData.id,
        answers: answersArray
      });

      setResult(res);
      setStage('result');

    } catch (error) {
      console.error('Error submitting monthly test:', error);
      Alert.alert('Xatolik', 'Test topshirishda xatolik yuz berdi');
      setStage('quiz');
    } finally {
      setSubmitting(false);
    }
  };

  const scrollToQuestion = useCallback((index) => {
    if (index < 0 || index >= questions.length) return;
    setCurrentQuestionIndex(index);
    flatListRef.current?.scrollToIndex({ index, animated: true });
    try {
      navListRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0.5 });
    } catch (e) { }
  }, [questions.length]);

  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    if (viewableItems.length > 0) {
      const index = viewableItems[0].index;
      if (index !== null && index !== undefined) {
        setCurrentQuestionIndex(index);
        try {
          navListRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0.5 });
        } catch (e) { }
      }
    }
  }).current;

  const formatTime = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) return `${h}:${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // --- RENDER HELPERS ---

  const renderHeader = () => (
    <View style={[styles.header, { backgroundColor: theme.cardBackground, borderBottomColor: theme.border }]}>
      <TouchableOpacity onPress={() => setConfirmationVisible(true)} style={styles.headerBtn}>
        <Feather name="x" size={24} color={theme.text} />
      </TouchableOpacity>
      <Text style={[styles.headerTitle, { color: theme.text }]} numberOfLines={1}>
        {testData?.title || passedTitle || 'Oylik Test'}
      </Text>
      <View style={[styles.timerBadge, timeLeft < 60 ? styles.timerUrgent : { backgroundColor: 'rgba(59, 130, 246, 0.1)' }]}>
        <Feather name="clock" size={14} color={timeLeft < 60 ? '#fff' : theme.primary} />
        <Text style={[styles.timerText, { color: timeLeft < 60 ? '#fff' : theme.primary }]}>
          {formatTime(timeLeft)}
        </Text>
      </View>
    </View>
  );

  const renderNavStrip = () => (
    <View style={[styles.navStripContainer, { backgroundColor: theme.cardBackground, borderBottomColor: theme.border }]}>
      <FlatList
        ref={navListRef}
        data={questions}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(_, index) => String(index)}
        initialNumToRender={20}
        renderItem={({ item, index }) => {
          const isAnswered = answers[item.id] !== undefined;
          const isCurrent = index === currentQuestionIndex;
          return (
            <TouchableOpacity
              style={[
                styles.navItem,
                { backgroundColor: theme.background, borderColor: theme.border },
                isAnswered && { backgroundColor: 'rgba(34, 197, 94, 0.15)', borderColor: '#22c55e' },
                isCurrent && { borderColor: theme.primary, borderWidth: 2 }
              ]}
              onPress={() => scrollToQuestion(index)}
            >
              <Text style={[
                styles.navItemText,
                { color: theme.secondaryText },
                isAnswered && { color: '#22c55e', fontWeight: '700' },
                isCurrent && { color: theme.primary, fontWeight: '800' }
              ]}>
                {index + 1}
              </Text>
            </TouchableOpacity>
          );
        }}
        contentContainerStyle={styles.navStripContent}
      />
    </View>
  );

  const renderQuestionItem = ({ item, index }) => (
    <QuestionItem
      question={item}
      index={index}
      answers={answers}
      onAnswer={handleAnswer}
      theme={theme}
      scrollToQuestion={scrollToQuestion}
      isLast={index === questions.length - 1}
    />
  );

  const ConfirmationModal = () => {
    if (!confirmationVisible) return null;

    const answeredCount = Object.keys(answers).length;
    const missingCount = questions.length - answeredCount;

    return (
      <View style={styles.modalOverlay}>
        <View style={[styles.modalCard, { backgroundColor: theme.cardBackground, width: '85%' }]}>
          <View style={[styles.iconContainer, { backgroundColor: missingCount > 0 ? 'rgba(239, 68, 68, 0.1)' : 'rgba(34, 197, 94, 0.1)' }]}>
            <Feather name={missingCount > 0 ? "alert-triangle" : "check-circle"} size={48} color={missingCount > 0 ? "#ef4444" : "#22c55e"} />
          </View>
          <Text style={[styles.modalTitle, { color: theme.text }]}>Testni yakunlash</Text>
          <Text style={[styles.modalText, { color: theme.secondaryText }]}>
            {missingCount > 0
              ? `Siz ${missingCount} ta savolni qoldirdingiz. Baribir yakunlaysizmi?`
              : "Barcha savollarga javob berildi. Testni yakunlaysizmi?"}
          </Text>

          <View style={styles.modalActions}>
            <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#22c55e' }]} onPress={handleSubmit}>
              <Text style={styles.actionButtonText}>Ha, Yakunlash</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionButton, { backgroundColor: 'transparent', borderWidth: 1, borderColor: theme.border }]} onPress={() => setConfirmationVisible(false)}>
              <Text style={[styles.actionButtonText, { color: theme.text }]}>Davom etish</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.exitSmallBtn]} onPress={() => { setConfirmationVisible(false); StatusBar.setHidden(false); navigation.goBack(); }}>
              <Text style={[styles.exitSmallText, { color: theme.secondaryText }]}>Testni to'xtatish va chiqish</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  // --- STAGES RENDER ---

  if (stage === 'loading') {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={{ marginTop: 10, color: theme.secondaryText }}>Test yuklanmoqda...</Text>
      </View>
    );
  }

  if (stage === 'intro') {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { backgroundColor: theme.cardBackground, borderBottomColor: theme.border, paddingTop: Platform.OS === 'android' ? 12 : 0, height: Platform.OS === 'android' ? 64 : 54 }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
            <Feather name="arrow-left" size={24} color={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Testni boshlash</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={styles.introScroll} showsVerticalScrollIndicator={false}>
          <View style={[styles.introHeroCard, { backgroundColor: theme.cardBackground }]}>
            <View style={styles.iconContainer}>
              <Feather name="award" size={48} color={theme.primary} />
            </View>
            <Text style={[styles.introTitle, { color: theme.text }]}>{testData?.title}</Text>
            <Text style={[styles.modalText, { color: theme.secondaryText }]}>
              {testData?.description || "Ushbu oylik test darslarni qanchalik yaxshi o'zlashtirganingizni aniqlash uchun mo'ljallangan."}
            </Text>

            <View style={styles.statsGrid}>
              <View style={[styles.statItem, { backgroundColor: theme.background, borderColor: theme.border }]}>
                <Text style={[styles.statLabel, { color: theme.secondaryText }]}>Savollar</Text>
                <Text style={[styles.statValue, { color: theme.text }]}>{questions.length} ta</Text>
              </View>
              <View style={[styles.statItem, { backgroundColor: theme.background, borderColor: theme.border }]}>
                <Text style={[styles.statLabel, { color: theme.secondaryText }]}>Vaqt</Text>
                <Text style={[styles.statValue, { color: theme.text }]}>{testData?.time_limit_minutes || 30} daqiqa</Text>
              </View>
              <View style={[styles.statItem, { backgroundColor: theme.background, borderColor: theme.border }]}>
                <Text style={[styles.statLabel, { color: theme.secondaryText }]}>O'tish</Text>
                <Text style={[styles.statValue, { color: theme.text }]}>{testData?.pass_score || 70}%</Text>
              </View>
            </View>

            <View style={styles.rulesList}>
              <Text style={[styles.rulesHeader, { color: theme.text }]}>Qoidalar:</Text>
              <Text style={[styles.ruleItem, { color: theme.secondaryText }]}>• Har bir savol yakuniy natijaga ta'sir qiladi.</Text>
              <Text style={[styles.ruleItem, { color: theme.secondaryText }]}>• Vaqt tugasa, javoblar avtomatik yuboriladi.</Text>
              <Text style={[styles.ruleItem, { color: theme.secondaryText }]}>• Ruxsat etilgan urinishlar: {testData?.attempts_allowed || 1} marta.</Text>
            </View>

            <TouchableOpacity style={[styles.startButton, { backgroundColor: theme.primary }]} onPress={startQuiz}>
              <Text style={styles.startButtonText}>Testni boshlash</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (stage === 'result' && result) {
    const score = result.score_percent || result.score || 0;
    const isPassed = result.passed;

    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { backgroundColor: theme.cardBackground, borderBottomColor: theme.border, paddingTop: Platform.OS === 'android' ? 12 : 0, height: Platform.OS === 'android' ? 64 : 54 }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
            <Feather name="x" size={24} color={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Natijalar</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={styles.resultScroll} showsVerticalScrollIndicator={false}>
          <View style={[styles.scoreCard, { backgroundColor: theme.cardBackground }]}>
            <View style={[styles.passIcon, { backgroundColor: isPassed ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)' }]}>
              <Feather name={isPassed ? "check-circle" : "alert-circle"} size={48} color={isPassed ? "#22c55e" : "#ef4444"} />
            </View>
            <Text style={[styles.resultSubtitle, { color: theme.secondaryText }]}>Oylik Test Natijasi</Text>
            <View style={styles.scoreRow}>
              <View style={styles.scoreItem}>
                <Text style={[styles.scoreBig, { color: isPassed ? '#22c55e' : '#ef4444' }]}>{Math.round(score)}%</Text>
                <Text style={[styles.scoreLabel, { color: theme.secondaryText }]}>Ko'rsatkich</Text>
              </View>
              <View style={[styles.divider, { backgroundColor: theme.border }]} />
              <View style={styles.scoreItem}>
                <Text style={[styles.scoreBig, { color: theme.text }]}>{result.earned_points || result.correct_count || 0}/{result.total_points || result.total_questions || 0}</Text>
                <Text style={[styles.scoreLabel, { color: theme.secondaryText }]}>Ball</Text>
              </View>
            </View>
            <Text style={[styles.feedbackLabel, { color: isPassed ? '#22c55e' : '#ef4444' }]}>
              {isPassed ? "Tabriklaymiz! Test muvaffaqiyatli yakunlandi." : "Ball yetarli emas. Qayta urinib ko'rishingiz mumkin."}
            </Text>
          </View>

          {/* Detailed breakdown if available */}
          {result.answers && (
            <>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Savollar tahlili</Text>
              {result.answers.map((q, idx) => (
                <View key={idx} style={[styles.resultQuestionCard, { backgroundColor: theme.cardBackground, borderColor: q.is_correct ? '#22c55e' : '#ef4444' }]}>
                  <View style={styles.resultQHeader}>
                    <Text style={[styles.qNumBadgeText, { color: theme.text }]}>{idx + 1}-savol</Text>
                    <Feather name={q.is_correct ? "check" : "x"} size={16} color={q.is_correct ? "#22c55e" : "#ef4444"} />
                  </View>
                  <Text style={[styles.resultQText, { color: theme.text }]}>{q.question_text}</Text>
                  <View style={styles.resultOptionsBox}>
                    {!q.is_correct && (
                      <View style={styles.wrongOptionRow}>
                        <Feather name="x-circle" size={14} color="#ef4444" />
                        <Text style={[styles.optionLabel, { color: '#ef4444' }]}>Siz: {q.selected_option_text || "Belgilanmagan"}</Text>
                      </View>
                    )}
                    <View style={styles.correctOptionRow}>
                      <Feather name="check-circle" size={14} color="#22c55e" />
                      <Text style={[styles.optionLabel, { color: '#22c55e' }]}>To'g'ri: {q.correct_option_text}</Text>
                    </View>
                  </View>
                </View>
              ))}
            </>
          )}

          <TouchableOpacity style={[styles.finishButton, { backgroundColor: theme.primary }]} onPress={() => navigation.goBack()}>
            <Text style={styles.finishButtonText}>Chiqish</Text>
          </TouchableOpacity>
          <View style={{ height: 40 }} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  // --- QUIZ VIEW ---
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <ConfirmationModal />
      {renderHeader()}
      {renderNavStrip()}

      <FlatList
        ref={flatListRef}
        data={questions}
        keyExtractor={(item, index) => String(item.id || index)}
        renderItem={renderQuestionItem}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}
        scrollEnabled={true}
        initialNumToRender={1}
        maxToRenderPerBatch={2}
        windowSize={3}
        removeClippedSubviews={Platform.OS === 'android'}
      />

      <View style={[styles.footer, { backgroundColor: theme.cardBackground, borderTopColor: theme.border }]}>
        <View style={styles.progressInfo}>
          <Text style={[styles.progressText, { color: theme.secondaryText }]}>
            {Object.keys(answers).length} / {questions.length} javob berildi
          </Text>
          <View style={[styles.progressBarBg, { backgroundColor: theme.border }]}>
            <View style={[styles.progressBarFill, { backgroundColor: '#22c55e', width: `${(Object.keys(answers).length / Math.max(questions.length, 1)) * 100}%` }]} />
          </View>
        </View>

        <TouchableOpacity
          style={[styles.mainSubmitBtn, { backgroundColor: '#22c55e' }]}
          onPress={() => setConfirmationVisible(true)}
          disabled={submitting}
        >
          {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.mainSubmitBtnText}>Yakunlash</Text>}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { justifyContent: 'center', alignItems: 'center' },
  introScroll: { paddingHorizontal: 16, paddingBottom: 40 },
  introTitle: { fontSize: 22, fontWeight: '800', textAlign: 'center', marginBottom: 12 },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    zIndex: 10,
    borderBottomWidth: 1,
  },
  headerBtn: { padding: 8 },
  headerTitle: { fontSize: 18, fontWeight: '700', textAlign: 'center', flex: 1 },
  timerBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 16, gap: 6 },
  timerUrgent: { backgroundColor: '#ef4444' },
  timerText: { fontWeight: '700', fontSize: 13 },

  // Nav Strip
  navStripContainer: { height: 54, borderBottomWidth: 1 },
  navStripContent: { alignItems: 'center', paddingHorizontal: 12, gap: 8 },
  navItem: { width: 38, height: 38, borderRadius: 19, justifyContent: 'center', alignItems: 'center', borderWidth: 1, marginVertical: 8 },
  navItemText: { fontSize: 13, fontWeight: '600' },

  // Question Page
  questionPage: { flex: 1 },
  questionScrollContent: { padding: 16, paddingBottom: 120 },
  questionCard: { borderRadius: 16, padding: 20, marginBottom: 20, elevation: 1 },
  questionHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  qInfoBadge: { backgroundColor: 'rgba(59, 130, 246, 0.1)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  qNumText: { color: '#3b82f6', fontWeight: '700', fontSize: 14 },
  pointsText: { fontSize: 12, fontWeight: '600' },
  questionText: { fontSize: 17, fontWeight: '600', lineHeight: 26 },

  optionsContainer: { gap: 12 },
  optionButton: { flexDirection: 'row', alignItems: 'center', padding: 16, borderWidth: 1, borderRadius: 12, gap: 12 },
  radioCircle: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, justifyContent: 'center', alignItems: 'center' },
  optionText: { fontSize: 16, flex: 1, fontWeight: '500' },

  navButtonsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 32 },
  navBtn: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 12, gap: 8, elevation: 1 },
  navBtnText: { fontWeight: '600', fontSize: 15 },

  // Footer
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 85, paddingHorizontal: 16, borderTopWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', elevation: 20, shadowColor: '#000', shadowOffset: { width: 0, height: -3 }, shadowOpacity: 0.1, shadowRadius: 5 },
  progressInfo: { flex: 1, marginRight: 16 },
  progressText: { fontSize: 12, fontWeight: '600', marginBottom: 6 },
  progressBarBg: { height: 6, borderRadius: 3, width: '100%', overflow: 'hidden' },
  progressBarFill: { height: '100%', borderRadius: 3 },
  mainSubmitBtn: { paddingVertical: 12, paddingHorizontal: 24, borderRadius: 12, minWidth: 130, alignItems: 'center', justifyContent: 'center', elevation: 2 },
  mainSubmitBtnText: { color: '#fff', fontWeight: '800', fontSize: 16 },

  // Modal
  modalOverlay: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', zIndex: 1000 },
  modalCard: { padding: 24, borderRadius: 24, alignItems: 'center', elevation: 5 },
  iconContainer: { marginBottom: 20, padding: 20, borderRadius: 40, backgroundColor: 'rgba(59, 130, 246, 0.1)' },
  modalTitle: { fontSize: 22, fontWeight: '800', marginBottom: 12, textAlign: 'center' },
  modalText: { fontSize: 15, lineHeight: 24, textAlign: 'center', marginBottom: 24 },
  modalActions: { width: '100%', gap: 12 },
  actionButton: { width: '100%', paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  actionButtonText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  exitSmallBtn: { marginTop: 8, padding: 10 },
  exitSmallText: { fontSize: 13, fontWeight: '600', textDecorationLine: 'underline' },

  // Intro
  introHeroCard: { width: '100%', padding: 24, borderRadius: 24, alignItems: 'center', elevation: 3, marginTop: 20 },
  statsGrid: { flexDirection: 'row', gap: 10, width: '100%', marginBottom: 20 },
  statItem: { flex: 1, padding: 12, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  statLabel: { fontSize: 11, marginBottom: 4 },
  statValue: { fontSize: 15, fontWeight: '800' },
  rulesList: { width: '100%', marginBottom: 24, padding: 16, backgroundColor: 'rgba(0,0,0,0.03)', borderRadius: 12 },
  rulesHeader: { fontWeight: '800', marginBottom: 8, fontSize: 15 },
  ruleItem: { fontSize: 14, marginBottom: 6 },
  startButton: { paddingVertical: 15, paddingHorizontal: 32, borderRadius: 16, width: '100%', alignItems: 'center', marginTop: 10 },
  startButtonText: { color: '#fff', fontWeight: '800', fontSize: 16 },

  // Result
  resultScroll: { padding: 16 },
  scoreCard: { borderRadius: 24, padding: 24, marginBottom: 24, alignItems: 'center', elevation: 2 },
  passIcon: { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  resultSubtitle: { fontSize: 15, marginBottom: 20, fontWeight: '600' },
  scoreRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', width: '100%', marginBottom: 24 },
  scoreItem: { alignItems: 'center' },
  scoreBig: { fontSize: 32, fontWeight: '800', marginBottom: 4 },
  scoreLabel: { fontSize: 13, fontWeight: '600' },
  divider: { width: 1, height: 50 },
  feedbackLabel: { fontSize: 16, fontWeight: '800', textAlign: 'center', marginTop: 10 },
  sectionTitle: { fontSize: 18, fontWeight: '800', marginBottom: 16, marginLeft: 4 },
  resultQuestionCard: { borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 2 },
  resultQHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  qNumBadgeText: { fontWeight: '800', opacity: 0.6 },
  resultQText: { fontSize: 16, fontWeight: '700', marginBottom: 16, lineHeight: 22 },
  resultOptionsBox: { gap: 10 },
  wrongOptionRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  correctOptionRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 4 },
  optionLabel: { fontSize: 14, fontWeight: '600', flex: 1, lineHeight: 20 },
  finishButton: { width: '100%', padding: 18, borderRadius: 16, alignItems: 'center', marginTop: 20, elevation: 3 },
  finishButtonText: { color: '#fff', fontWeight: '800', fontSize: 17 },
});


