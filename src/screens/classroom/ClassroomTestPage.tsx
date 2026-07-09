// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useState, useEffect, useRef, useCallback, memo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Alert,
    BackHandler,
    StatusBar,
    AppState,
    Platform,
    ActivityIndicator,
    Dimensions,
    FlatList,
    SafeAreaView
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { useTheme } from '../../context/ThemeContext';
import { classroomAPI } from '../../services/apiClassroom';
import { useFocusEffect } from '@react-navigation/native';

const { width } = Dimensions.get('window');

// Optimized Question Item to prevent freezing
const QuestionItem = memo(({ question, index, answers, onAnswer, theme, scrollToQuestion, isLast }) => {
    return (
        <View style={[styles.questionPage, { width: width, backgroundColor: theme.background }]}>
            <ScrollView contentContainerStyle={styles.questionScrollContent} showsVerticalScrollIndicator={false} removeClippedSubviews={true}>
                <View style={[styles.questionCard, { backgroundColor: theme.cardBackground }]}>
                    <View style={styles.questionHeader}>
                        <View style={styles.qInfoBadge}>
                            <Text style={styles.qNumText}>{index + 1}-savol</Text>
                        </View>
                        <Text style={[styles.pointsText, { color: theme.secondaryText }]}>{question.points || 1} ball</Text>
                    </View>
                    <Text style={[styles.questionText, { color: theme.text }]}>
                        {question.title || question.text || question.question}
                    </Text>
                </View>

                <View style={styles.optionsContainer}>
                    {question.options && question.options.map((option, optIndex) => {
                        const optionText = typeof option === 'string' ? option : (option.text || option.value);
                        const optionId = typeof option === 'object' && option.id ? option.id : optionText;
                        const isSelected = answers[question.id] === optionId;

                        return (
                            <TouchableOpacity
                                key={optIndex}
                                style={[
                                    styles.optionButton,
                                    { backgroundColor: theme.cardBackground, borderColor: theme.border },
                                    isSelected && { borderColor: theme.primary, backgroundColor: 'rgba(59, 130, 246, 0.1)' }
                                ]}
                                onPress={() => onAnswer(question.id, optionId)}
                                activeOpacity={0.8}
                            >
                                <View style={[
                                    styles.radioCircle,
                                    { borderColor: theme.secondaryText },
                                    isSelected && { borderColor: theme.primary, backgroundColor: theme.primary }
                                ]}>
                                    {isSelected && <Feather name="check" size={14} color="#fff" />}
                                </View>
                                <Text style={[styles.optionText, { color: theme.text }]}>{optionText}</Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                {/* Manual Nav for UX */}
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

export default function ClassroomTestPage({ navigation, route }) {
    const { theme } = useTheme();
    const { testId, testTitle } = route.params;

    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [questions, setQuestions] = useState([]);
    const [answers, setAnswers] = useState({});
    const [timeLeft, setTimeLeft] = useState(0);
    const [isActive, setIsActive] = useState(false);
    const [testCompleted, setTestCompleted] = useState(false);
    const [result, setResult] = useState(null);
    const [startModalVisible, setStartModalVisible] = useState(true);
    const [confirmationModalVisible, setConfirmationModalVisible] = useState(false);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);

    const timerRef = useRef(null);
    const appState = useRef(AppState.currentState);
    const flatListRef = useRef(null);
    const navListRef = useRef(null);

    // Block back button
    useFocusEffect(
        useCallback(() => {
            const onBackPress = () => {
                if (isActive && !testCompleted) {
                    handleExitRequest();
                    return true;
                }
                return false; // Default behavior
            };

            const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
            return () => subscription.remove();
        }, [isActive, testCompleted])
    );

    const handleExitRequest = () => {
        Alert.alert(
            "Testni to'xtatish",
            "Test jarayonida chiqib ketib bo'lmaydi. Agar chiqsangiz natijalaringiz saqlanmaydi.",
            [
                { text: "Bekor qilish", style: "cancel" },
                {
                    text: "Chiqish", style: "destructive", onPress: () => {
                        setIsActive(false);
                        if (timerRef.current) clearInterval(timerRef.current);
                        StatusBar.setHidden(false);
                        navigation.goBack();
                    }
                }
            ]
        );
    };

    // Full screen and Resume check
    useEffect(() => {
        StatusBar.setHidden(true);
        const subscription = AppState.addEventListener('change', nextAppState => {
            if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
                if (isActive && !testCompleted) {
                    Alert.alert("Ogohlantirish", "Ilovadan chiqish taqiqlangan!");
                }
            }
            appState.current = nextAppState;
        });

        return () => {
            StatusBar.setHidden(false);
            subscription.remove();
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [isActive, testCompleted]);

    // Timer logic
    useEffect(() => {
        if (isActive && timeLeft > 0 && !testCompleted) {
            timerRef.current = setInterval(() => {
                setTimeLeft((prev) => {
                    if (prev <= 1) {
                        clearInterval(timerRef.current);
                        handleTimeUp();
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        } else if (isActive && timeLeft === 0) {
            handleTimeUp();
        }
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [isActive, timeLeft, testCompleted]);

    const loadQuestions = async () => {
        setLoading(true);
        try {
            const result = await classroomAPI.getTestQuestions(testId);
            if (result.success) {
                setQuestions(result.data);
                const limit = result.fullData?.time_limit_minutes || 60;
                setTimeLeft(limit * 60);
                setIsActive(true); // Only activate timer after time is set
            } else {
                Alert.alert("Xato", "Savollarni yuklab bo'lmadi: " + (result.error || ''));
                navigation.goBack();
            }
        } catch (error) {
            Alert.alert("Xato", "Tizim xatosi");
            navigation.goBack();
        } finally {
            setLoading(false);
        }
    };

    const handleStart = () => {
        setStartModalVisible(false);
        // setIsActive(true); // Removed from here
        loadQuestions();
    };

    const handleAnswer = useCallback((questionId, optionId) => {
        if (testCompleted) return;
        setAnswers(prev => ({ ...prev, [questionId]: optionId }));
    }, [testCompleted]);

    const handleTimeUp = () => {
        if (!testCompleted) {
            setIsActive(false);
            Alert.alert("Vaqt tugadi", "Test vaqti tugadi, javoblar yuborilmoqda...");
            handleSubmit();
        }
    };

    const handleSubmit = async () => {
        if (testCompleted) return;

        setSubmitting(true);
        if (timerRef.current) clearInterval(timerRef.current);
        setIsActive(false);
        setConfirmationModalVisible(false);
        StatusBar.setHidden(false);

        try {
            // 1. Submit Answers
            const submitRes = await classroomAPI.submitTest(testId, answers);

            if (submitRes.success && submitRes.data?.result_id) {
                // 2. Fetch Detailed Feedback
                const resultId = submitRes.data.result_id;
                const feedbackRes = await classroomAPI.getTestResultFeedback(resultId);

                if (feedbackRes.success) {
                    setResult(feedbackRes.data);
                    setTestCompleted(true);
                } else {
                    Alert.alert("Xato", "Natijalarni yuklashda xatolik");
                    setIsActive(true);
                }
            } else {
                Alert.alert("Xato", submitRes.error || "Javobni yuborib bo'lmadi");
                setIsActive(true);
            }
        } catch (error) {
            Alert.alert("Xato", "Internet bilan aloqa yo'q");
            setIsActive(true);
        } finally {
            setSubmitting(false);
        }
    };

    const confirmSubmit = () => {
        setConfirmationModalVisible(true);
    };

    const formatTime = (seconds) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        if (h > 0) return `${h}:${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    // Scroll to specific index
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

    // --- RENDER FUNCTIONS ---

    const renderHeader = () => (
        <View style={[styles.header, { backgroundColor: theme.cardBackground, borderBottomColor: theme.border }]}>
            <TouchableOpacity onPress={handleExitRequest} style={styles.headerBtn}>
                <Feather name="x" size={24} color={theme.text} />
            </TouchableOpacity>

            <Text style={[styles.headerTitle, { color: theme.text }]} numberOfLines={1}>
                {testTitle || 'Test'}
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
                initialNumToRender={15}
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
        if (!confirmationModalVisible) return null;

        const answeredCount = Object.keys(answers).length;
        const totalCount = questions.length;
        const missingQuestions = [];
        questions.forEach((q, idx) => {
            if (answers[q.id] === undefined) missingQuestions.push(idx + 1);
        });

        let title = "Testni yakunlash";
        let message = `Siz ${totalCount} ta savoldan ${answeredCount} tasiga javob berdingiz.`;
        if (missingQuestions.length > 0) {
            title = "Diqqat!";
            message += `\n\nQuyidagi savollar belgilanmadi:\n${missingQuestions.join(', ')}\n\nBaribir yakunlaysizmi?`;
        } else {
            message += "\n\nBarcha savollarga javob berildi. Yakunlaysizmi?";
        }

        return (
            <View style={styles.modalOverlay}>
                <View style={[styles.modalCard, { backgroundColor: theme.cardBackground }]}>
                    <View style={[styles.iconContainer, { backgroundColor: missingQuestions.length > 0 ? 'rgba(239, 68, 68, 0.1)' : 'rgba(34, 197, 94, 0.1)' }]}>
                        <Feather name={missingQuestions.length > 0 ? "alert-triangle" : "check-circle"} size={48} color={missingQuestions.length > 0 ? "#ef4444" : "#22c55e"} />
                    </View>
                    <Text style={[styles.modalTitle, { color: theme.text }]}>{title}</Text>
                    <Text style={[styles.modalText, { color: theme.secondaryText }]}>{message}</Text>

                    <View style={styles.modalActions}>
                        <TouchableOpacity
                            style={[styles.actionButton, { backgroundColor: missingQuestions.length > 0 ? '#ef4444' : '#22c55e' }]}
                            onPress={handleSubmit}
                        >
                            <Text style={styles.actionButtonText}>Ha, Yakunlash</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.actionButton, { backgroundColor: 'transparent', borderWidth: 1, borderColor: theme.border }]}
                            onPress={() => setConfirmationModalVisible(false)}
                        >
                            <Text style={[styles.actionButtonText, { color: theme.text }]}>Qaytish</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        );
    };

    // --- MAIN RENDER ---

    if (loading) {
        return (
            <View style={[styles.container, styles.centered, { backgroundColor: theme.background }]}>
                <ActivityIndicator size="large" color={theme.primary} />
                <Text style={{ marginTop: 10, color: theme.secondaryText }}>Test yuklanmoqda...</Text>
            </View>
        );
    }

    if (startModalVisible) {
        return (
            <View style={[styles.container, styles.centered, { backgroundColor: theme.background }]}>
                <View style={[styles.modalCard, { backgroundColor: theme.cardBackground }]}>
                    <View style={styles.iconContainer}>
                        <Feather name="info" size={48} color={theme.primary} />
                    </View>
                    <Text style={[styles.modalTitle, { color: theme.text }]}>Test Qoidalari</Text>
                    <Text style={[styles.modalText, { color: theme.secondaryText }]}>
                        1. Test vaqti chegaralangan.{"\n"}
                        2. Ilovadan chiqsangiz natija saqlanmasligi mumkin.{"\n"}
                        3. Barcha savollarga e'tiborli bo'ling.
                    </Text>
                    <TouchableOpacity style={[styles.startButton, { backgroundColor: theme.primary }]} onPress={handleStart}>
                        <Text style={styles.startButtonText}>Boshlash</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    if (testCompleted && result) {
        return (
            <View style={[styles.container, { backgroundColor: theme.background }]}>
                <View style={[styles.header, { backgroundColor: theme.cardBackground, borderBottomColor: theme.border }]}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
                        <Feather name="x" size={24} color={theme.text} />
                    </TouchableOpacity>
                    <Text style={[styles.headerTitle, { color: theme.text }]}>Natijalar</Text>
                    <View style={{ width: 40 }} />
                </View>

                <ScrollView contentContainerStyle={styles.resultScroll} showsVerticalScrollIndicator={false}>
                    {/* Score Card */}
                    <View style={[styles.scoreCard, { backgroundColor: theme.cardBackground }]}>
                        <Text style={[styles.resultSubtitle, { color: theme.secondaryText }]}>Umumiy Natija</Text>
                        <View style={styles.scoreRow}>
                            <View style={styles.scoreItem}>
                                <Text style={[styles.scoreBig, { color: theme.primary }]}>{Math.round(result.percentage)}%</Text>
                                <Text style={[styles.scoreLabel, { color: theme.secondaryText }]}>Samaradorlik</Text>
                            </View>
                            <View style={[styles.divider, { backgroundColor: theme.border }]} />
                            <View style={styles.scoreItem}>
                                <Text style={[styles.scoreBig, { color: theme.text }]}>{result.earned_points}/{result.total_points}</Text>
                                <Text style={[styles.scoreLabel, { color: theme.secondaryText }]}>Ball</Text>
                            </View>
                        </View>
                        {result.feedback && (
                            <Text style={[styles.feedbackText, { color: theme.text, backgroundColor: theme.background }]}>
                                {result.feedback}
                            </Text>
                        )}
                    </View>

                    {/* Question Breakdown */}
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>Savollar tahlili</Text>

                    {result.questions && result.questions.map((q, idx) => (
                        <View key={idx} style={[
                            styles.resultQuestionCard,
                            { backgroundColor: theme.cardBackground, borderColor: q.is_correct ? '#22c55e' : '#ef4444' }
                        ]}>
                            <View style={styles.resultQHeader}>
                                <Text style={[styles.qNumBadgeText, { color: theme.text }]}>{idx + 1}-savol</Text>
                                <Text style={{ color: q.is_correct ? '#22c55e' : '#ef4444', fontWeight: 'bold' }}>
                                    {q.is_correct ? `+${q.earned_points} ball` : '0 ball'}
                                </Text>
                            </View>
                            <Text style={[styles.resultQText, { color: theme.text }]}>{q.question_text}</Text>

                            <View style={styles.resultOptionsBox}>
                                {/* Only show relevant info to keep it clean */}
                                {!q.is_correct && (
                                    <View style={styles.wrongOptionRow}>
                                        <Feather name="x-circle" size={16} color="#ef4444" />
                                        <Text style={[styles.optionLabel, { color: '#ef4444' }]}>Sizning javobingiz: {q.selected_option_text || "Belgilanmagan"}</Text>
                                    </View>
                                )}
                                <View style={styles.correctOptionRow}>
                                    <Feather name="check-circle" size={16} color="#22c55e" />
                                    <Text style={[styles.optionLabel, { color: '#22c55e' }]}>To'g'ri javob: {q.correct_option_text}</Text>
                                </View>
                            </View>
                        </View>
                    ))}

                    <TouchableOpacity style={[styles.finishButton, { backgroundColor: theme.primary }]} onPress={() => navigation.goBack()}>
                        <Text style={styles.finishButtonText}>Chiqish</Text>
                    </TouchableOpacity>
                    <View style={{ height: 40 }} />
                </ScrollView>
            </View>
        );
    }

    // --- TEST ACTIVE VIEW ---
    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
            <ConfirmationModal />
            {renderHeader()}
            {renderNavStrip()}

            {/* Questions Pager */}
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

            {/* Footer */}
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
                    onPress={confirmSubmit}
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

    // Header
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingTop: Platform.OS === 'android' ? 12 : 0,
        height: Platform.OS === 'android' ? 60 : 50,
        elevation: 2,
        zIndex: 10,
    },
    headerBtn: { padding: 8 },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        textAlign: 'center',
        flex: 1,
    },
    timerBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 16,
        gap: 4,
    },
    timerUrgent: { backgroundColor: '#ef4444' },
    timerText: { fontWeight: '700', fontSize: 13 },

    // Nav Strip
    navStripContainer: { height: 50, borderBottomWidth: 1 },
    navStripContent: { alignItems: 'center', paddingHorizontal: 12, gap: 8 },
    navItem: {
        width: 36, height: 36, borderRadius: 18,
        justifyContent: 'center', alignItems: 'center',
        borderWidth: 1,
        marginVertical: 7,
    },
    navItemText: { fontSize: 13, fontWeight: '600' },

    // Question
    questionPage: { flex: 1 },
    questionScrollContent: { padding: 16, paddingBottom: 100 },
    questionCard: { borderRadius: 16, padding: 20, marginBottom: 20, elevation: 1 },
    questionHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
    qInfoBadge: { backgroundColor: 'rgba(59, 130, 246, 0.1)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
    qNumText: { color: '#3b82f6', fontWeight: '700', fontSize: 14 },
    pointsText: { fontSize: 13, fontWeight: '600' },
    questionText: { fontSize: 17, fontWeight: '600', lineHeight: 26 },

    optionsContainer: { gap: 12 },
    optionButton: {
        flexDirection: 'row', alignItems: 'center', padding: 16,
        borderWidth: 1, borderRadius: 12, gap: 12,
    },
    radioCircle: {
        width: 22, height: 22, borderRadius: 11, borderWidth: 2,
        justifyContent: 'center', alignItems: 'center',
    },
    optionText: { fontSize: 16, flex: 1 },

    navButtonsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 32 },
    navBtn: {
        flexDirection: 'row', alignItems: 'center', paddingVertical: 12,
        paddingHorizontal: 20, borderRadius: 12, gap: 8,
    },
    navBtnText: { fontWeight: '600', fontSize: 15 },

    // Footer
    footer: {
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: 80, paddingHorizontal: 16, borderTopWidth: 1,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        elevation: 10,
    },
    progressInfo: { flex: 1, marginRight: 16 },
    progressText: { fontSize: 12, fontWeight: '600', marginBottom: 6 },
    progressBarBg: { height: 6, borderRadius: 3, width: '100%', overflow: 'hidden' },
    progressBarFill: { height: '100%', borderRadius: 3 },
    mainSubmitBtn: {
        paddingVertical: 12, paddingHorizontal: 24, borderRadius: 12,
        minWidth: 120, alignItems: 'center', justifyContent: 'center',
    },
    mainSubmitBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },

    // Modal
    modalOverlay: {
        position: 'absolute', top: 0, bottom: 0, left: 0, right: 0,
        backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', zIndex: 100,
    },
    modalCard: { width: '85%', padding: 24, borderRadius: 24, alignItems: 'center', elevation: 5 },
    iconContainer: { marginBottom: 20, padding: 20, borderRadius: 40, backgroundColor: 'rgba(59, 130, 246, 0.1)' },
    modalTitle: { fontSize: 22, fontWeight: '800', marginBottom: 12, textAlign: 'center' },
    modalText: { fontSize: 15, lineHeight: 24, textAlign: 'center', marginBottom: 24 },
    startButton: { paddingVertical: 14, paddingHorizontal: 32, borderRadius: 16, width: '100%', alignItems: 'center' },
    startButtonText: { color: '#fff', fontWeight: '800', fontSize: 16 },
    modalActions: { width: '100%', gap: 12 },
    actionButton: { width: '100%', paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
    actionButtonText: { color: '#fff', fontWeight: '700', fontSize: 16 },

    // Results
    resultScroll: { padding: 20 },
    scoreCard: { borderRadius: 24, padding: 24, marginBottom: 24, alignItems: 'center' },
    resultSubtitle: { fontSize: 16, marginBottom: 16 },
    scoreRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', width: '100%', marginBottom: 16 },
    scoreItem: { alignItems: 'center' },
    scoreBig: { fontSize: 32, fontWeight: '800', marginBottom: 4 },
    scoreLabel: { fontSize: 12, fontWeight: '600' },
    divider: { width: 1, height: 40 },
    feedbackText: { padding: 12, borderRadius: 12, textAlign: 'center', width: '100%', lineHeight: 20 },
    sectionTitle: { fontSize: 18, fontWeight: '700', marginBottom: 16 },
    resultQuestionCard: { borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1 },
    resultQHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
    qNumBadgeText: { fontWeight: '700', opacity: 0.7 },
    resultQText: { fontSize: 16, fontWeight: '600', marginBottom: 12 },
    resultOptionsBox: { gap: 8 },
    wrongOptionRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    correctOptionRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    optionLabel: { fontSize: 14, fontWeight: '500', flex: 1 },
    finishButton: { width: '100%', padding: 16, borderRadius: 16, alignItems: 'center', marginTop: 16 },
    finishButtonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
