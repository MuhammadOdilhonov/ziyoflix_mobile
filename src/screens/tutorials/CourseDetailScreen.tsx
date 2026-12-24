// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, ScrollView, Alert, Modal, Animated, RefreshControl, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image as ExpoImage } from 'expo-image';
import { useNavigation, useRoute } from '@react-navigation/native';
import Feather from '@expo/vector-icons/Feather';
import { LinearGradient } from 'expo-linear-gradient';
import { getCourseDetail, getCourseTypes, getCourseVideos } from '../../services/apiCourses';
import { BaseUrlReels } from '../../services/apiService';
import CourseFeedbackSection from '../../components/tutorials/CourseFeedbackSection';
import SmartMediaImage, { resolveSafeMediaUrl } from '../../components/common/SmartMediaImage';
import { useLanguage } from '../../context/LanguageContext';

function resolveCourseImg(url) {
    return resolveSafeMediaUrl(url);
}
import { getCourseProgress, getVideoProgress, updateVideoProgress, saveVideoProgress } from '../../services/apiProgress';
import { walletPurchaseAPI } from '../../services/apiWalletPurchase';
import { getTestByVideoId, getTestResultByVideoId } from '../../services/apiTests';
import { getAssignmentsByVideo } from '../../services/apiAssignments';
import { getCtTestByType, getCtAssignmentByType } from '../../services/apiCourseType';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { checkLogin } from '../../utils/authUtils';

export default function CourseDetailScreen() {
    const { theme } = useTheme();
    const { t, language } = useLanguage();
    const { isAuthenticated } = useAuth();
    const { width } = useWindowDimensions();
    const heroWidth = Math.max(260, width - 34);
    const navigation = useNavigation();
    const route = useRoute();
    const { courseSlug } = route.params || {};

    const [courseData, setCourseData] = useState(null);
    const [courseTypes, setCourseTypes] = useState([]);
    const [activeTypeIdx, setActiveTypeIdx] = useState(0);
    const [videos, setVideos] = useState([]);
    const [progress, setProgress] = useState({});
    const [videoProgress, setVideoProgress] = useState({});
    const [loading, setLoading] = useState(true);
    const [walletBalance, setWalletBalance] = useState(0);
    const [purchaseModal, setPurchaseModal] = useState({ visible: false, type: null, item: null });
    const [monthlyTests, setMonthlyTests] = useState({});
    const [monthlyAssignments, setMonthlyAssignments] = useState({});
    const [testResultModal, setTestResultModal] = useState({ visible: false, result: null });
    const [assignmentResultModal, setAssignmentResultModal] = useState({ visible: false, video: null });
    const [courseCommentsOpen, setCourseCommentsOpen] = useState(false);
    const [courseCommentsCount, setCourseCommentsCount] = useState(0);
    const [videoCommentsTarget, setVideoCommentsTarget] = useState(null);
    const [scrollY] = useState(new Animated.Value(0));

    useEffect(() => {
        if (courseData?.comments_count !== undefined) {
            setCourseCommentsCount(Number(courseData.comments_count) || 0);
        }
    }, [courseData?.comments_count]);

    useEffect(() => {
        loadInitialData();
    }, [courseSlug, language, isAuthenticated]);

    const activeType = useMemo(() => courseTypes[activeTypeIdx] || null, [courseTypes, activeTypeIdx]);

    const videoIdForComments = videoCommentsTarget?.id;
    const handleVideoCommentsCountChange = useCallback(
        (cnt) => {
            if (!videoIdForComments) return;
            setVideos((prev) => {
                let changed = false;
                const next = prev.map((v) => {
                    if (v.id === videoIdForComments && (v.comments_count ?? 0) !== cnt) {
                        changed = true;
                        return { ...v, comments_count: cnt };
                    }
                    return v;
                });
                return changed ? next : prev;
            });
        },
        [videoIdForComments],
    );

    // Animated header opacity
    const headerOpacity = scrollY.interpolate({
        inputRange: [0, 100],
        outputRange: [0, 1],
        extrapolate: 'clamp',
    });

    const loadInitialData = async () => {
        if (!courseSlug) return;
        try {
            setLoading(true);
            const accessToken = await AsyncStorage.getItem('access');
            const [courseDetail, courseTypesData, progressData, balanceData] = await Promise.all([
                getCourseDetail(courseSlug),
                getCourseTypes(courseSlug),
                accessToken ? getCourseProgress(courseSlug) : Promise.resolve({ percent: 0, completed_videos: 0, total_videos: 0, types: [] }),
                accessToken ? walletPurchaseAPI.getBalance() : Promise.resolve({ balance: 0 })
            ]);

            setCourseData(courseDetail);
            setCourseTypes(courseTypesData.results || []);
            setProgress(progressData || {});
            setWalletBalance(balanceData?.balance || 0);

            if (courseTypesData.results && courseTypesData.results.length > 0) {
                const firstMonthIndex = courseTypesData.results.findIndex(type => type.id === 1);
                const selectedIndex = firstMonthIndex !== -1 ? firstMonthIndex : 0;
                setActiveTypeIdx(selectedIndex);

                const firstType = courseTypesData.results[selectedIndex];
                await loadVideosForType(firstType, 0);
                if (accessToken) {
                    await loadMonthlyTestsAndAssignments(firstType.id);
                }
            }
        } catch (error) {
            console.warn('Error loading course data:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadVideosForType = async (courseType) => {
        try {
            const accessToken = await AsyncStorage.getItem('access');
            const videosData = await getCourseVideos({
                courseSlug,
                courseTypeSlug: courseType.slug
            });

            setVideos(videosData.results || []);

            if (!accessToken) {
                setVideoProgress({});
                return;
            }

            const videoProgressPromises = (videosData.results || []).map(async (video) => {
                const vp = await getVideoProgress(video.id);
                return { videoId: video.id, progress: vp };
            });

            const videoProgressResults = await Promise.all(videoProgressPromises);
            const videoProgressObj = {};
            videoProgressResults.forEach(({ videoId, progress }) => {
                videoProgressObj[videoId] = progress;
            });
            setVideoProgress(videoProgressObj);
        } catch (error) {
            console.warn('Error loading videos:', error);
        }
    };

    const loadMonthlyTestsAndAssignments = async (courseTypeId) => {
        try {
            const accessToken = await AsyncStorage.getItem('access');
            if (!accessToken) return;
            const [test, assignment] = await Promise.all([
                getCtTestByType(courseTypeId),
                getCtAssignmentByType(courseTypeId)
            ]);

            setMonthlyTests(prev => ({ ...prev, [courseTypeId]: test }));
            setMonthlyAssignments(prev => ({ ...prev, [courseTypeId]: assignment }));
        } catch (error) {
            console.warn('Error loading monthly tests/assignments:', error);
        }
    };

    const handleTypeSelection = async (idx, type) => {
        if (type.is_locked) {
            return;
        }

        setActiveTypeIdx(idx);

        await loadVideosForType(type);
        await loadMonthlyTestsAndAssignments(type.id);
    };

    const handleMonthlyTest = async () => {
        if (!activeType) return;

        const success = await checkAuthAndNavigate('MonthlyTest', {
            courseTypeId: activeType.id,
            courseSlug
        });
    };

    const handleMonthlyAssignment = async () => {
        if (!activeType) return;

        const success = await checkAuthAndNavigate('MonthlyAssignment', {
            courseTypeId: activeType.id,
            courseSlug
        });
    };

    const markVideoDone = async (videoId) => {
        try {
            await saveVideoProgress(videoId, { completed: true });

            const updatedProgress = await getVideoProgress(videoId);
            if (updatedProgress) {
                setVideoProgress(prev => ({
                    ...prev,
                    [videoId]: updatedProgress
                }));
            }

            await refreshVideos();
        } catch (error) {
            console.warn('Error updating video progress:', error);
        }
    };

    const markTaskUploaded = async (videoId) => {
        setVideoProgress(prev => ({ ...prev, [videoId]: { ...prev[videoId], task: true } }));
        await refreshVideos();
    };

    const markTestPassed = async (videoId, isPass = true) => {
        if (isPass) {
            setVideoProgress(prev => ({ ...prev, [videoId]: { ...prev[videoId], test: true } }));
            await refreshVideos();
        }
    };

    const isVideoCompleted = (video, vp) => {
        const videoWatched = !!vp?.completed;

        if (!videoWatched) return false;

        const testNeeded = video.has_test;
        const testCompleted = testNeeded ? !!vp?.test : true;

        const assignmentNeeded = video.has_assignment;
        const assignmentCompleted = assignmentNeeded ? !!vp?.task : true;

        return videoWatched && testCompleted && assignmentCompleted;
    };

    const refreshVideos = async () => {
        if (!courseSlug || !activeType) return;
        try {
            await loadVideosForType(activeType);
        } catch (error) {
            console.warn('Error refreshing videos:', error);
        }
    };

    const isUnlocked = (idx) => {
        if (!videos.length) return false;
        const video = videos[idx];
        return !video.is_locked;
    };

    useEffect(() => {
        if (!courseSlug || !activeType) return;

        const loadTypeData = async () => {
            await loadVideosForType(activeType);
            await loadMonthlyTestsAndAssignments(activeType.id);
        };

        loadTypeData();
    }, [activeType]);

    const showPurchaseModal = async (type, item) => {
        try {
            const balanceData = await walletPurchaseAPI.getBalance();
            setWalletBalance(balanceData.balance || 0);
        } catch (error) {
            console.warn('Error refreshing balance before purchase:', error);
        }
        setPurchaseModal({ visible: true, type, item });
    };

    const hidePurchaseModal = () => {
        setPurchaseModal({ visible: false, type: null, item: null });
    };

    const handlePurchase = async () => {
        const isLogged = await checkLogin(navigation);
        if (!isLogged) return;
        showPurchaseModal('course', courseData);
    };

    const confirmPurchase = async () => {
        const { type, item } = purchaseModal;

        try {
            if (type === 'course') {
                await walletPurchaseAPI.purchaseCourse(item.id);
            } else if (type === 'course_type') {
                await walletPurchaseAPI.purchaseCourseType(item.id);
            }

            const [updatedCourse, updatedProgress, updatedTypes] = await Promise.all([
                getCourseDetail(courseSlug),
                getCourseProgress(courseSlug),
                getCourseTypes(courseSlug)
            ]);
            setCourseData(updatedCourse);
            setProgress(updatedProgress);
            setCourseTypes(updatedTypes.results || []);

            const balanceData = await walletPurchaseAPI.getBalance();
            setWalletBalance(balanceData.balance || 0);

            hidePurchaseModal();

            Alert.alert(
                'Muvaffaqiyat!',
                type === 'course' ? 'Kurs muvaffaqiyatli sotib olindi!' : 'Oylik kurs muvaffaqiyatli sotib olindi!',
                [{ text: 'OK' }]
            );
        } catch (error) {
            console.warn('Purchase error:', error);
            hidePurchaseModal();

            if (error.response?.status === 400) {
                const errorMessage = error.response?.data?.error || 'Sotib olishda xatolik';
                Alert.alert(
                    'Sotib olish xatoligi',
                    errorMessage,
                    [
                        { text: 'Yopish', style: 'cancel' },
                        {
                            text: 'Balansni to\'ldirish',
                            onPress: () => navigation.navigate('Wallet'),
                        }
                    ]
                );
            } else {
                Alert.alert(
                    'Xatolik',
                    'Sotib olishda xatolik yuz berdi. Iltimos, qayta urinib ko\'ring.',
                    [{ text: 'OK' }]
                );
            }
        }
    };

    const handleMonthPurchase = async (courseTypeId) => {
        const isLogged = await checkLogin(navigation);
        if (!isLogged) return;
        const courseType = courseTypes.find(type => type.id === courseTypeId);
        showPurchaseModal('course_type', courseType);
    };

    const checkAuthAndNavigate = async (screenName, params = {}) => {
        try {
            navigation.navigate(screenName, params);
            return true;
        } catch (error) {
            console.warn('Auth check error:', error);
            return false;
        }
    };

    const showTestResult = async (videoId) => {
        try {
            const result = await getTestResultByVideoId(videoId);
            if (result) {
                setTestResultModal({ visible: true, result });
            } else {
                Alert.alert('Ma\'lumot topilmadi', 'Test natijasi topilmadi');
            }
        } catch (error) {
            console.warn('Error fetching test result:', error);
            Alert.alert('Xato', 'Test natijasini yuklashda xatolik');
        }
    };

    const showAssignmentResult = (video) => {
        setAssignmentResultModal({ visible: true, video });
    };

    if (loading || !courseData) {
        return (
            <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
                <View style={styles.loadingContainer}>
                    <ExpoImage source={require('../../../assets/loading.gif')} style={styles.loadingGif} contentFit="contain" autoplay />
                    <Text style={[styles.loadingText, { color: theme.secondaryText }]}>Kurs ma'lumotlari yuklanmoqda...</Text>
                </View>
            </SafeAreaView>
        );
    }

    const coverImageUri = courseData.cover || null;
    const levelLabel =
        courseData.level === 'beginner'
            ? t('course.beginner')
            : courseData.level === 'intermediate'
              ? t('course.intermediate')
              : t('course.advanced');
    const levelColor =
        courseData.level === 'beginner'
            ? '#10b981'
            : courseData.level === 'intermediate'
              ? '#f59e0b'
              : '#ef4444';

    return (
        <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
            {/* Clean Top Bar above Banner */}
            <View style={[styles.fixedTopHeader, { backgroundColor: theme.background, borderBottomColor: theme.border }]}>
                <TouchableOpacity
                    style={[styles.topIconBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
                    onPress={() => navigation.goBack()}
                >
                    <Feather name="arrow-left" size={20} color={theme.text} />
                </TouchableOpacity>

                <Text style={[styles.fixedHeaderTitle, { color: theme.text }]} numberOfLines={1}>
                    {courseData?.title || 'Kurs'}
                </Text>

                <TouchableOpacity
                    style={[styles.topCommentBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
                    onPress={() => setCourseCommentsOpen(true)}
                >
                    <Feather name="message-circle" size={17} color={theme.primary} />
                    <Text style={[styles.topCommentCount, { color: theme.text }]}>
                        {courseCommentsCount}
                    </Text>
                </TouchableOpacity>
            </View>

            <Animated.FlatList
                refreshControl={
                    <RefreshControl
                        refreshing={loading && !!courseData}
                        onRefresh={loadInitialData}
                        tintColor={theme.primary}
                        colors={[theme.primary]}
                    />
                }
                onScroll={Animated.event(
                    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                    { useNativeDriver: false }
                )}
                scrollEventThrottle={16}
                ListHeaderComponent={(
                    <>
                        {/* Hero Banner: Course Cover Banner ONLY (no small card image), Icon-Only Stats */}
                        <View style={[styles.webHeroCard, { height: 220, borderColor: theme.border }]}>
                            {coverImageUri ? (
                                <SmartMediaImage
                                    uri={coverImageUri}
                                    width={heroWidth}
                                    height={220}
                                    borderRadius={19}
                                    contentFit="cover"
                                />
                            ) : (
                                <LinearGradient colors={['#064e3b', '#0f172a']} style={StyleSheet.absoluteFillObject} />
                            )}
                            <LinearGradient
                                colors={['rgba(2, 6, 23, 0.08)', 'rgba(2, 6, 23, 0.44)', 'rgba(2, 6, 23, 0.84)']}
                                style={[styles.webHeroScrim, { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, justifyContent: 'space-between' }]}
                            >
                                {/* Top Badges inside Banner */}
                                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                                    {courseData.is_purchased ? (
                                        <View style={styles.mediumStatusPillCompact}>
                                            <Feather name="check-circle" size={11} color="#34d399" />
                                            <Text style={styles.mediumStatusText}>{t('course.purchased')}</Text>
                                        </View>
                                    ) : <View />}

                                    <View style={[styles.heroMiniBadge, { backgroundColor: `${levelColor}33`, borderColor: `${levelColor}88` }]}>
                                        <Text style={[styles.heroMiniBadgeText, { color: '#f8fafc' }]}>{levelLabel}</Text>
                                    </View>
                                </View>

                                {/* Bottom Metadata & Icon-Only Stats inside Banner */}
                                <View style={{ gap: 6 }}>
                                    <Text style={styles.heroCrumbText} numberOfLines={1}>
                                        Kurslar › {courseData.categories?.[0] || 'Video darslik'}
                                    </Text>

                                    <Text style={styles.webHeroTitle} numberOfLines={2}>
                                        {courseData.display_title || courseData.title}
                                    </Text>

                                    <View style={styles.heroStatsWrap}>
                                        <View style={styles.heroMiniStat}>
                                            <Feather name="star" size={12} color="#facc15" />
                                            <Text style={styles.heroMiniStatText}>
                                                {courseData.rating_avg || '0.0'}
                                            </Text>
                                        </View>

                                        <View style={styles.heroMiniStat}>
                                            <Feather name="book-open" size={12} color="#38bdf8" />
                                            <Text style={styles.heroMiniStatText}>
                                                {courseData.videos_count || courseData.lessons_count || progress?.total_videos || videos.length || 0}
                                            </Text>
                                        </View>

                                        <View style={styles.heroMiniStat}>
                                            <Feather name="users" size={12} color="#10b981" />
                                            <Text style={styles.heroMiniStatText}>
                                                {courseData.students_count || 0}
                                            </Text>
                                        </View>

                                        <TouchableOpacity
                                            onPress={() => setCourseCommentsOpen(true)}
                                            style={[styles.heroMiniStat, { borderColor: 'rgba(16,185,129,0.45)' }]}
                                        >
                                            <Feather name="message-circle" size={12} color="#34d399" />
                                            <Text style={[styles.heroMiniStatText, { color: '#6ee7b7' }]}>
                                                {courseCommentsCount}
                                            </Text>
                                        </TouchableOpacity>

                                        {courseData.certificate_available && (
                                            <View style={styles.heroMiniStat}>
                                                <Feather name="award" size={13} color="#facc15" />
                                            </View>
                                        )}
                                    </View>
                                </View>
                            </LinearGradient>
                        </View>

                        {/* Below Hero: Gray-Track / Green-Fill Progress Bar + Purchase CTA + Channel Card */}
                        <View style={styles.courseInfoSection}>
                            {courseData.is_purchased || courseData.is_free ? (
                                <View style={[styles.slimProgressCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
                                    <View style={styles.slimProgressHeader}>
                                        <Text style={[styles.slimProgressTitle, { color: theme.text }]}>
                                            {progress?.percent || 0}% {t('course.completedText')} ({progress?.completed_videos || 0}/{progress?.total_videos || 0} {t('common.lessons')})
                                        </Text>
                                        <Text style={[styles.slimProgressHint, { color: '#10b981' }]}>{t('course.active')}</Text>
                                    </View>
                                    <View style={styles.grayProgressTrack}>
                                        <View style={[styles.greenProgressFill, { width: `${Math.min(100, progress?.percent || 0)}%` }]} />
                                    </View>
                                </View>
                            ) : (
                                <View style={[styles.cleanPurchaseBox, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
                                    <View style={styles.purchaseHeaderRow}>
                                        <Text style={[styles.cleanCardTitle, { color: theme.text }]}>{t('course.accessTitle')}</Text>
                                        <Text style={[styles.priceHighlight, { color: '#10b981' }]}>
                                            {courseData.price && courseData.price !== '0' ? `${Number(courseData.price).toLocaleString()} FixCoin` : t('common.free')}
                                        </Text>
                                    </View>
                                    {courseData.purchase_scope === 'course' ? (
                                        <TouchableOpacity style={styles.purchaseBtn} onPress={handlePurchase}>
                                            <Text style={styles.purchaseBtnText}>
                                                {courseData.price && courseData.price !== '0'
                                                    ? `${t('course.buyFullBtn')} - ${Number(courseData.price).toLocaleString()} FixCoin`
                                                    : t('course.freeStart')}
                                            </Text>
                                        </TouchableOpacity>
                                    ) : (
                                        <Text style={[styles.cleanCardSub, { color: theme.secondaryText }]}>
                                            {t('course.selectMonth')}
                                        </Text>
                                    )}
                                </View>
                            )}

                            {/* Teacher Channel Card Placed Cleanly Below Hero */}
                            <TouchableOpacity
                                activeOpacity={0.85}
                                style={[styles.cleanCardBox, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
                                onPress={() => courseData.channel_info && navigation.navigate('ChannelProfile', { channel: courseData.channel_info })}
                            >
                                <ExpoImage
                                    source={{ uri: resolveCourseImg(courseData.channel_info?.avatar) }}
                                    style={styles.teacherAvatar}
                                    contentFit="cover"
                                />
                                <View style={{ flex: 1 }}>
                                    <Text style={[styles.cleanCardTitle, { color: theme.text }]}>{courseData.channel_info?.title || ''}</Text>
                                    <Text style={[styles.cleanCardSub, { color: theme.secondaryText }]} numberOfLines={1}>
                                        {courseData.channel_info?.badge || courseData.channel_info?.description || t('course.authorChannel')}
                                    </Text>
                                </View>
                                <View style={styles.toChannelBtn}>
                                    <Text style={styles.toChannelText}>{t('course.channel')}</Text>
                                    <Feather name="chevron-right" size={15} color="#38bdf8" />
                                </View>
                            </TouchableOpacity>
                        </View>

                        {!!courseData.description && (
                            <View style={styles.descSection}>
                                <Text style={[styles.descTitle, { color: theme.text }]}>{t('course.about')}</Text>
                                <Text style={[styles.descText, { color: theme.secondaryText }]}>{courseData.description}</Text>
                                {courseData.comments_count > 0 && (
                                    <View style={styles.descMetaRow}>
                                        <Feather name="message-circle" size={13} color={theme.secondaryText} />
                                        <Text style={[styles.descMetaText, { color: theme.secondaryText }]}>{courseData.comments_count} {t('course.comments')}</Text>
                                    </View>
                                )}
                            </View>
                        )}

                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
                            {courseTypes.map((type, idx) => {
                                const locked = type.is_locked;
                                const active = idx === activeTypeIdx;
                                const typeProgress = progress.types?.find(t => t.id === type.id);
                                const isPurchased = type.is_purchased || courseData.is_purchased || courseData.is_free;
                                return (
                                    <TouchableOpacity
                                        key={type.id}
                                        activeOpacity={0.9}
                                        onPress={() => handleTypeSelection(idx, type)}
                                    >
                                        <View style={[
                                            styles.monthCard,
                                            { backgroundColor: theme.cardBackground, borderColor: theme.border },
                                            active && styles.monthCardActive,
                                            locked && styles.monthCardLocked
                                        ]}>
                                            <Text style={[styles.monthTitle, { color: theme.text }]}>{type.name}</Text>
                                            {!!type.description && <Text style={[styles.monthSubtitle, { color: theme.secondaryText }]}>{type.description}</Text>}
                                            <Text style={[styles.monthLink, { color: theme.primary }]}>{type.total_course_videos || 0} dars</Text>

                                            {isPurchased ? (
                                                <>
                                                    <View style={styles.monthProgressRow}>
                                                        <View style={[styles.progressBarBgSm, { backgroundColor: theme.border }]}><View style={[styles.progressBarFillSm, { width: `${typeProgress?.percent || 0}%` }]} /></View>
                                                        <Text style={[styles.monthPercent, { color: theme.secondaryText }]}>{typeProgress?.percent || 0}%</Text>
                                                    </View>
                                                </>
                                            ) : (
                                                <>
                                                    {type.price && type.price !== '0' && (
                                                        <Text style={[styles.monthPrice, { color: theme.text }]}>{type.price} FixCoin</Text>
                                                    )}
                                                    <TouchableOpacity
                                                        style={[styles.monthPurchaseBtn, { backgroundColor: (courseData.purchase_scope === 'course' || (type.price && type.price !== '0')) ? '#3b82f6' : '#22c55e' }]}
                                                        onPress={() => courseData.purchase_scope === 'course' ? handlePurchase() : handleMonthPurchase(type.id)}
                                                        disabled={locked}
                                                    >
                                                        <Text style={styles.monthPurchaseBtnText}>
                                                            {courseData.purchase_scope === 'course' ? 'Butun kursni sotib olish' : (type.price && type.price !== '0' ? 'Sotib olish' : 'Bepul boshlash')}
                                                        </Text>
                                                    </TouchableOpacity>
                                                </>
                                            )}

                                            {locked && (
                                                <View style={styles.lockCorner}><Feather name="lock" color={theme.placeholderText} size={14} /></View>
                                            )}
                                        </View>
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>

                        <Text style={[styles.sectionTitle, { color: theme.text }]}>{activeType?.name}</Text>
                        {!!activeType?.description && (
                            <Text style={[styles.sectionSubtitle, { color: theme.secondaryText }]}>{activeType?.description}</Text>
                        )}
                    </>
                )}
                data={videos}
                keyExtractor={(i) => String(i.id)}
                contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, gap: 12 }}
                renderItem={({ item, index }) => {
                    const vp = videoProgress[item.id] || {};
                    const isPurchased = Boolean(courseData.is_purchased || courseData.is_free || activeType?.is_purchased);
                    const hasStreamOrUnlocked = !item.is_locked || Boolean(item.hls_playlist_url || item.file_url || item.hls_url);
                    const isFirstFree = activeTypeIdx === 0 && index === 0 && hasStreamOrUnlocked;
                    const isVideoAccessible = isPurchased || isFirstFree;

                    const unlocked = isUnlocked(index);
                    const locked = !unlocked || !isVideoAccessible;
                    const needsAuthForPreview = isFirstFree && !isAuthenticated;
                    const canVideo = !locked && (needsAuthForPreview || hasStreamOrUnlocked);
                    const canTest = canVideo && isAuthenticated && item.has_test && !!vp.completed;
                    const canTask = canVideo && isAuthenticated && item.has_assignment && !!vp.completed;
                    const done = isVideoCompleted(item, vp);

                    if (!isVideoAccessible) {
                        const targetScopeIsCourse = courseData.purchase_scope === 'course' || !activeType;
                        const buyPrice = targetScopeIsCourse ? courseData.price : activeType?.price;
                        const buyAction = () =>
                            targetScopeIsCourse ? handlePurchase() : handleMonthPurchase(activeType.id);
                        return (
                            <View style={[
                                styles.lessonCard,
                                { backgroundColor: theme.cardBackground, borderColor: theme.border },
                                styles.lessonLocked
                            ]}>
                                <View style={styles.lessonHead}>
                                    <View style={[styles.indexCircle, { backgroundColor: theme.placeholderText }]}><Text style={styles.indexText}>{index + 1}</Text></View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={[styles.lessonTitle, { color: theme.placeholderText }]}>{item.title}</Text>
                                        <Text style={[styles.lessonMeta, { color: theme.placeholderText }]}>
                                            {t('course.purchaseRequired', 'Sotib olish kerak')}
                                        </Text>
                                    </View>
                                    <TouchableOpacity
                                        onPress={() => setVideoCommentsTarget(item)}
                                        style={[styles.lessonCommentCornerBtn, { backgroundColor: theme.background, borderColor: theme.border }]}
                                    >
                                        <Feather name="message-circle" size={13} color={theme.primary} />
                                        <Text style={[styles.lessonCommentCornerText, { color: theme.text }]}>
                                            {item.comments_count ?? 0}
                                        </Text>
                                    </TouchableOpacity>
                                    <Feather name="lock" color={theme.placeholderText} size={18} />
                                </View>
                                <View style={styles.lockedMessage}>
                                    <Feather name="lock" color="#f59e0b" size={14} />
                                    <Text style={[styles.lockedMessageText, { color: theme.secondaryText }]}>
                                        {t('course.buyToUnlockLesson', "Bu darsni ochish uchun kursni sotib oling (1-dars bepul)")}
                                    </Text>
                                </View>
                                <TouchableOpacity
                                    style={[styles.purchaseBtn, { marginTop: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }]}
                                    activeOpacity={0.85}
                                    onPress={buyAction}
                                >
                                    <Feather name="shopping-bag" size={14} color="#fff" />
                                    <Text style={styles.purchaseBtnText}>
                                        {buyPrice && buyPrice !== '0'
                                            ? `${t('course.buyCourseBtn', 'Sotib olish')} · ${Number(buyPrice).toLocaleString()} FixCoin`
                                            : t('course.buyCourseBtn', 'Sotib olish')}
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        );
                    }
                    return (
                        <View style={[
                            styles.lessonCard,
                            { backgroundColor: theme.cardBackground, borderColor: theme.border },
                            done && styles.lessonCompleted,
                            locked && styles.lessonLocked
                        ]}>
                            <View style={styles.lessonHead}>
                                <View style={[styles.indexCircle, { backgroundColor: theme.primary }]}><Text style={styles.indexText}>{index + 1}</Text></View>
                                <View style={{ flex: 1 }}>
                                    <Text style={[styles.lessonTitle, { color: theme.text }]}>{item.title}</Text>
                                    <Text style={[styles.lessonMeta, { color: theme.secondaryText }]}>{item.duration || 'N/A'} min • {item.has_test ? 'TEST' : ''}{item.has_test && item.has_assignment ? ' • ' : ''}{item.has_assignment ? 'VAZIFA' : ''}</Text>
                                </View>
                                <TouchableOpacity
                                    onPress={() => setVideoCommentsTarget(item)}
                                    style={[styles.lessonCommentCornerBtn, { backgroundColor: theme.background, borderColor: theme.border }]}
                                >
                                    <Feather name="message-circle" size={13} color={theme.primary} />
                                    <Text style={[styles.lessonCommentCornerText, { color: theme.text }]}>
                                        {item.comments_count ?? 0}
                                    </Text>
                                </TouchableOpacity>
                                {done || item.has_passed_test || (item.assignment_checked && item.assignment_grade !== null) ? (
                                    <Feather name="check-circle" color="#22c55e" size={20} />
                                ) : locked || needsAuthForPreview ? (
                                    <Feather name="lock" color={needsAuthForPreview ? theme.primary : theme.placeholderText} size={18} />
                                ) : (
                                    <Feather name="unlock" color={theme.primary} size={18} />
                                )}
                            </View>

                            {needsAuthForPreview && (
                                <View style={styles.lockedMessage}>
                                    <Feather name="lock" color={theme.primary} size={14} />
                                    <Text style={[styles.lockedMessageText, { color: theme.secondaryText }]}>
                                        {t('course.registerBeforeWatch', "1-dars bepul — ko'rishdan oldin ro'yxatdan o'ting yoki kiring")}
                                    </Text>
                                </View>
                            )}

                            <View style={styles.statusChipsRow}>
                                {item.has_passed_test && (
                                    <TouchableOpacity onPress={() => showTestResult(item.id)}>
                                        <View style={styles.statusChipGreen}>
                                            <Feather name="check-circle" size={10} color="#22c55e" />
                                            <Text style={styles.statusChipText}>Test topshirildi</Text>
                                        </View>
                                    </TouchableOpacity>
                                )}
                                {item.assignment_checked && item.assignment_grade !== null && (
                                    <TouchableOpacity onPress={() => showAssignmentResult(item)}>
                                        <View style={styles.statusChipBlue}>
                                            <Feather name="check-circle" size={10} color="#3b82f6" />
                                            <Text style={styles.statusChipText}>Vazifa: {item.assignment_grade} ball</Text>
                                        </View>
                                    </TouchableOpacity>
                                )}
                            </View>

                            {locked && !done && (
                                <View style={styles.lockedMessage}>
                                    <Feather name="info" color={theme.placeholderText} size={14} />
                                    <Text style={[styles.lockedMessageText, { color: theme.secondaryText }]}>
                                        Oldingi darsni tugallang va test/vazifalarni topshiring
                                    </Text>
                                </View>
                            )}

                            <View style={styles.actionsRow}>
                                <TouchableOpacity
                                    disabled={!canVideo}
                                    onPress={async () => {
                                        if (needsAuthForPreview || !(await AsyncStorage.getItem('access'))) {
                                            navigation.navigate('Register');
                                            return;
                                        }
                                        navigation.navigate('VideoPlayer', { video: item, courseSlug, onDone: (id) => markVideoDone(id) });
                                    }}
                                    style={[
                                        styles.primaryBtn,
                                        { backgroundColor: canVideo ? theme.primary : theme.placeholderText },
                                        !canVideo && styles.btnDisabled
                                    ]}
                                >
                                    <Feather name={needsAuthForPreview ? 'lock' : 'play'} size={14} color="#fff" />
                                    <Text style={styles.primaryBtnText}>{t('course.watchVideo')}</Text>
                                </TouchableOpacity>
                                {item.has_test && (
                                    <TouchableOpacity
                                        disabled={!canTest && !item.has_passed_test}
                                        onPress={() => {
                                            if (item.has_passed_test) {
                                                showTestResult(item.id);
                                            } else {
                                                navigation.navigate('LessonTest', { videoId: item.id, onPass: (id, isPass) => markTestPassed(id, isPass) });
                                            }
                                        }}
                                        style={[
                                            styles.secondaryBtn,
                                            { borderColor: (canTest || item.has_passed_test) ? theme.primary : theme.placeholderText },
                                            !canTest && !item.has_passed_test && styles.secondaryDisabled
                                        ]}
                                    >
                                        {item.has_passed_test && <Feather name="check" size={14} color={theme.primary} />}
                                        <Text style={[styles.secondaryBtnText, { color: (canTest || item.has_passed_test) ? theme.primary : theme.placeholderText }]}>
                                            {item.has_passed_test ? 'Natija' : 'Test'}
                                        </Text>
                                    </TouchableOpacity>
                                )}
                                {item.has_assignment && (
                                    <TouchableOpacity
                                        disabled={!canTask && !item.assignment_checked}
                                        onPress={() => {
                                            if (item.assignment_checked && item.assignment_grade !== null) {
                                                showAssignmentResult(item);
                                            } else {
                                                navigation.navigate('TaskUpload', { videoId: item.id, onSubmit: (id) => markTaskUploaded(id) });
                                            }
                                        }}
                                        style={[
                                            styles.tertiaryBtn,
                                            { borderColor: (canTask || item.assignment_checked) ? '#22c55e' : theme.placeholderText },
                                            !canTask && !item.assignment_checked && styles.secondaryDisabled
                                        ]}
                                    >
                                        {item.assignment_checked && item.assignment_grade !== null && <Feather name="check" size={14} color="#22c55e" />}
                                        <Text style={[styles.tertiaryBtnText, { color: (canTask || item.assignment_checked) ? '#22c55e' : theme.placeholderText }]}>
                                            {item.assignment_checked && item.assignment_grade !== null ? 'Natija' : 'Vazifa'}
                                        </Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        </View>
                    );
                }}
                ListEmptyComponent={() => (
                    <View style={{ marginHorizontal: 16, marginTop: 8, padding: 18, borderRadius: 16, backgroundColor: theme.cardBackground, borderWidth: 1, borderColor: theme.border, alignItems: 'center', gap: 8 }}>
                        <Feather name="video" size={26} color={theme.secondaryText} />
                        <Text style={{ color: theme.text, fontSize: 14, fontWeight: '700' }}>
                            {loading ? t('course.loading') : t('course.noLessons')}
                        </Text>
                        {!loading && !courseData?.is_purchased && !courseData?.is_free && (
                            <Text style={{ color: theme.secondaryText, fontSize: 12.5, textAlign: 'center' }}>
                                {t('course.buyHint')}
                            </Text>
                        )}
                    </View>
                )}
                ListFooterComponent={() => {
                    const hasMonthly = Boolean(activeType && (monthlyTests[activeType.id] || monthlyAssignments[activeType.id]));
                    if (!hasMonthly) {
                        return (
                            <CourseFeedbackSection
                                courseId={courseData?.id}
                                initialRating={courseData?.rating_avg}
                                navigation={navigation}
                            />
                        );
                    }

                    const typeProgress = progress.types?.find(t => t.id === activeType.id);

                    const lastVideo = videos[videos.length - 1];
                    const lastVideoCompleted = lastVideo ? (
                        (!lastVideo.has_test || lastVideo.has_passed_test) &&
                        (!lastVideo.has_assignment || (lastVideo.assignment_checked && lastVideo.assignment_grade !== null))
                    ) : false;

                    const canAccessMonthly = typeProgress?.percent >= 100 ||
                        typeProgress?.completed_videos >= 12 ||
                        lastVideoCompleted;

                    return (
                        <View style={styles.monthlyFooterContainer}>
                            <Text style={[styles.monthlyFooterTitle, { color: theme.text }]}>Oylik Imtihonlar</Text>
                            <Text style={[styles.monthlyFooterDesc, { color: theme.secondaryText }]}>
                                {canAccessMonthly
                                    ? 'Barcha darslarni tugalladingiz. Endi oylik test va vazifalarni topshiring!'
                                    : lastVideo?.has_test || lastVideo?.has_assignment
                                        ? `Oxirgi darsning ${lastVideo?.has_test && !lastVideo?.has_passed_test ? 'testini topshiring' : ''}${lastVideo?.has_test && !lastVideo?.has_passed_test && lastVideo?.has_assignment && !lastVideo?.assignment_checked ? ' va ' : ''}${lastVideo?.has_assignment && !lastVideo?.assignment_checked ? 'vazifasini topshiring' : ''}`
                                        : `${typeProgress?.completed_videos || 0}/${videos.length} dars tugallandi. Oxirgi darsni tugallang.`}
                            </Text>

                            <View style={styles.monthlyActionsRow}>
                                {monthlyTests[activeType.id] && (
                                    <TouchableOpacity
                                        style={[
                                            styles.monthlyActionBtn,
                                            styles.monthlyTestBtn,
                                            !canAccessMonthly && styles.monthlyActionBtnDisabled
                                        ]}
                                        disabled={!canAccessMonthly}
                                        onPress={handleMonthlyTest}
                                    >
                                        <Feather name="file-text" color={canAccessMonthly ? "#fff" : theme.placeholderText} size={14} />
                                        <Text style={[styles.monthlyActionBtnText, !canAccessMonthly && { color: theme.placeholderText }]}>Oylik Test</Text>
                                    </TouchableOpacity>
                                )}
                                {monthlyAssignments[activeType.id] && (
                                    <TouchableOpacity
                                        style={[
                                            styles.monthlyActionBtn,
                                            styles.monthlyAssignmentBtn,
                                            !canAccessMonthly && styles.monthlyActionBtnDisabled
                                        ]}
                                        disabled={!canAccessMonthly}
                                        onPress={handleMonthlyAssignment}
                                    >
                                        <Feather name="upload" color={canAccessMonthly ? "#fff" : theme.placeholderText} size={14} />
                                        <Text style={[styles.monthlyActionBtnText, !canAccessMonthly && { color: theme.placeholderText }]}>Oylik Vazifa</Text>
                                    </TouchableOpacity>
                                )}
                            </View>

                            {!canAccessMonthly && (
                                <View style={[styles.monthlyLockInfo, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
                                    <Feather name="lock" size={14} color={theme.placeholderText} />
                                    <Text style={[styles.monthlyLockText, { color: theme.secondaryText }]}>
                                        {lastVideo?.has_test && !lastVideo?.has_passed_test
                                            ? `Oxirgi darsning testini topshiring`
                                            : lastVideo?.has_assignment && !lastVideo?.assignment_checked
                                                ? `Oxirgi darsning vazifasini topshiring`
                                                : `${typeProgress?.completed_videos || 0}/${videos.length} dars tugallandi`}
                                    </Text>
                                </View>
                            )}

                            <CourseFeedbackSection
                                courseId={courseData?.id}
                                initialRating={courseData?.rating_avg}
                                navigation={navigation}
                            />
                        </View>
                    );
                }}
            />

            <Modal
                animationType="fade"
                transparent={true}
                visible={purchaseModal.visible}
                onRequestClose={hidePurchaseModal}
            >
                <View style={styles.modalBackdrop}>
                    <View style={[styles.modalCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
                        <View style={styles.modalHeader}>
                            <Feather name="credit-card" color={theme.primary} size={24} />
                            <Text style={[styles.modalTitle, { color: theme.text }]}>Sotib olishni tasdiqlang</Text>
                        </View>

                        <View style={styles.modalContent}>
                            <Text style={[styles.modalItemTitle, { color: theme.text }]}>
                                {purchaseModal.type === 'course' ? courseData?.title : purchaseModal.item?.name}
                            </Text>

                            <View style={styles.modalPriceRow}>
                                <Text style={[styles.modalPriceLabel, { color: theme.secondaryText }]}>Narx:</Text>
                                <Text style={[styles.modalPrice, { color: theme.primary }]}>
                                    {purchaseModal.type === 'course'
                                        ? (courseData?.price && courseData?.price !== '0' ? `${courseData.price} FixCoin` : 'Bepul')
                                        : (purchaseModal.item?.price && purchaseModal.item?.price !== '0' ? `${purchaseModal.item?.price} FixCoin` : 'Bepul')
                                    }
                                </Text>
                            </View>

                            <View style={styles.modalBalanceRow}>
                                <Text style={[styles.modalBalanceLabel, { color: theme.secondaryText }]}>Sizning balansingiz:</Text>
                                <Text style={[styles.modalBalance, { color: walletBalance >= (purchaseModal.type === 'course' ? (courseData?.price || 0) : (purchaseModal.item?.price || 0)) ? '#22c55e' : '#ef4444' }]}>
                                    {walletBalance} FixCoin
                                </Text>
                            </View>

                            {walletBalance < (purchaseModal.type === 'course' ? (courseData?.price || 0) : (purchaseModal.item?.price || 0)) && (
                                <View style={styles.warningBox}>
                                    <Feather name="alert-triangle" color="#f59e0b" size={16} />
                                    <Text style={[styles.warningText, { color: '#f59e0b' }]}>Balans yetarli emas!</Text>
                                </View>
                            )}
                        </View>

                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={[styles.modalButton, styles.cancelButton, { borderColor: theme.border }]}
                                onPress={hidePurchaseModal}
                            >
                                <Text style={[styles.cancelButtonText, { color: theme.secondaryText }]}>Bekor qilish</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.modalButton, styles.confirmButton, {
                                    backgroundColor: walletBalance >= (purchaseModal.type === 'course' ? (courseData?.price || 0) : (purchaseModal.item?.price || 0)) ? '#22c55e' : '#6b7280'
                                }]}
                                onPress={confirmPurchase}
                                disabled={walletBalance < (purchaseModal.type === 'course' ? (courseData?.price || 0) : (purchaseModal.item?.price || 0))}
                            >
                                <Text style={styles.confirmButtonText}>Ha, sotib olaman</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            <Modal
                animationType="fade"
                transparent={true}
                visible={testResultModal.visible}
                onRequestClose={() => setTestResultModal({ visible: false, result: null })}
            >
                <View style={styles.modalBackdrop}>
                    <View style={[styles.modalCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
                        <View style={styles.modalHeader}>
                            <Feather name="award" color="#22c55e" size={24} />
                            <Text style={[styles.modalTitle, { color: theme.text }]}>Test Natijasi</Text>
                        </View>

                        {testResultModal.result && (
                            <View style={styles.modalContent}>
                                <View style={[styles.resultScoreCircle, { borderColor: testResultModal.result.score >= 70 ? '#22c55e' : '#ef4444' }]}>
                                    <Text style={[styles.resultScoreText, { color: testResultModal.result.score >= 70 ? '#22c55e' : '#ef4444' }]}>
                                        {testResultModal.result.score}%
                                    </Text>
                                </View>

                                <View style={styles.resultInfoBox}>
                                    <View style={styles.resultInfoRow}>
                                        <Text style={[styles.resultInfoLabel, { color: theme.secondaryText }]}>Urinish:</Text>
                                        <Text style={[styles.resultInfoValue, { color: theme.text }]}>{testResultModal.result.attempt}</Text>
                                    </View>
                                    <View style={styles.resultInfoRow}>
                                        <Text style={[styles.resultInfoLabel, { color: theme.secondaryText }]}>Boshlanish:</Text>
                                        <Text style={[styles.resultInfoValue, { color: theme.text }]}>
                                            {new Date(testResultModal.result.started_at).toLocaleString('uz-UZ')}
                                        </Text>
                                    </View>
                                    <View style={styles.resultInfoRow}>
                                        <Text style={[styles.resultInfoLabel, { color: theme.secondaryText }]}>Tugatilish:</Text>
                                        <Text style={[styles.resultInfoValue, { color: theme.text }]}>
                                            {new Date(testResultModal.result.completed_at).toLocaleString('uz-UZ')}
                                        </Text>
                                    </View>
                                </View>

                                <TouchableOpacity
                                    style={[styles.modalButton, styles.confirmButton, { backgroundColor: theme.primary }]}
                                    onPress={() => setTestResultModal({ visible: false, result: null })}
                                >
                                    <Text style={styles.confirmButtonText}>Yopish</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>
                </View>
            </Modal>

            <Modal
                animationType="fade"
                transparent={true}
                visible={assignmentResultModal.visible}
                onRequestClose={() => setAssignmentResultModal({ visible: false, video: null })}
            >
                <View style={styles.modalBackdrop}>
                    <View style={[styles.modalCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
                        <View style={styles.modalHeader}>
                            <Feather name="file-text" color="#22c55e" size={24} />
                            <Text style={[styles.modalTitle, { color: theme.text }]}>Vazifa Natijasi</Text>
                        </View>

                        {assignmentResultModal.video && (
                            <View style={styles.modalContent}>
                                <View style={[styles.resultScoreCircle, { borderColor: '#22c55e' }]}>
                                    <Text style={[styles.resultScoreText, { color: '#22c55e' }]}>
                                        {assignmentResultModal.video.assignment_grade}
                                    </Text>
                                    <Text style={[styles.resultScoreLabel, { color: theme.secondaryText }]}>ball</Text>
                                </View>

                                {assignmentResultModal.video.assignment_feedback && (
                                    <View style={[styles.feedbackBox, { backgroundColor: theme.background, borderColor: theme.border }]}>
                                        <Text style={[styles.feedbackLabel, { color: theme.secondaryText }]}>Ustoz izohi:</Text>
                                        <Text style={[styles.feedbackText, { color: theme.text }]}>
                                            {assignmentResultModal.video.assignment_feedback}
                                        </Text>
                                    </View>
                                )}

                                <TouchableOpacity
                                    style={[styles.modalButton, styles.confirmButton, { backgroundColor: theme.primary }]}
                                    onPress={() => setAssignmentResultModal({ visible: false, video: null })}
                                >
                                    <Text style={styles.confirmButtonText}>Yopish</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>
                </View>
            </Modal>
            {/* Course Comments Modal */}
            <Modal
                visible={courseCommentsOpen}
                animationType="slide"
                onRequestClose={() => setCourseCommentsOpen(false)}
            >
                <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top', 'bottom']}>
                    <View style={[styles.fixedTopHeader, { backgroundColor: theme.background, borderBottomColor: theme.border }]}>
                        <TouchableOpacity
                            style={[styles.topIconBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
                            onPress={() => setCourseCommentsOpen(false)}
                        >
                            <Feather name="x" size={20} color={theme.text} />
                        </TouchableOpacity>
                        <Text style={[styles.fixedHeaderTitle, { color: theme.text }]} numberOfLines={1}>
                            Kurs sharhlari ({courseCommentsCount})
                        </Text>
                        <View style={{ width: 40 }} />
                    </View>
                    <ScrollView showsVerticalScrollIndicator={false}>
                        <CourseFeedbackSection
                            mode="course"
                            courseId={courseData?.id}
                            initialRating={courseData?.rating_avg}
                            navigation={navigation}
                            onCountChange={setCourseCommentsCount}
                            compactHeader
                        />
                    </ScrollView>
                </SafeAreaView>
            </Modal>

            {/* Video Lesson Comments Modal */}
            <Modal
                visible={videoCommentsTarget !== null}
                animationType="slide"
                onRequestClose={() => setVideoCommentsTarget(null)}
            >
                <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top', 'bottom']}>
                    <View style={[styles.fixedTopHeader, { backgroundColor: theme.background, borderBottomColor: theme.border }]}>
                        <TouchableOpacity
                            style={[styles.topIconBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
                            onPress={() => setVideoCommentsTarget(null)}
                        >
                            <Feather name="x" size={20} color={theme.text} />
                        </TouchableOpacity>
                        <Text style={[styles.fixedHeaderTitle, { color: theme.text }]} numberOfLines={1}>
                            {videoCommentsTarget?.title || 'Darslik sharhlari'}
                        </Text>
                        <View style={{ width: 40 }} />
                    </View>
                    <ScrollView showsVerticalScrollIndicator={false}>
                        {videoCommentsTarget && (
                            <CourseFeedbackSection
                                mode="video"
                                videoId={videoCommentsTarget.id}
                                navigation={navigation}
                                onCountChange={handleVideoCommentsCountChange}
                                compactHeader
                            />
                        )}
                    </ScrollView>
                </SafeAreaView>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: '#0b1220' },
    fixedTopHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderBottomWidth: StyleSheet.hairlineWidth,
        gap: 10,
    },
    topIconBtn: {
        width: 38,
        height: 38,
        borderRadius: 12,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    fixedHeaderTitle: {
        flex: 1,
        fontSize: 16.5,
        fontWeight: '800',
    },
    topCommentBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 10,
        height: 38,
        borderRadius: 12,
        borderWidth: 1,
    },
    topCommentCount: {
        fontSize: 13,
        fontWeight: '800',
    },
    webHeroCard: {
        width: '100%',
        marginHorizontal: 0,
        marginTop: 10,
        borderRadius: 20,
        borderWidth: 1,
        overflow: 'hidden',
        backgroundColor: '#0f172a',
        position: 'relative',
    },
    webHeroBgImg: {
        ...StyleSheet.absoluteFillObject,
    },
    webHeroScrim: {
        padding: 14,
    },
    webHeroContentRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
    },
    webHeroLeftCol: {
        width: 96,
        alignItems: 'center',
        gap: 6,
    },
    webThumbFrame: {
        width: 96,
        height: 118,
        borderRadius: 14,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.2)',
        backgroundColor: '#0b1220',
    },
    webThumbImg: {
        width: '100%',
        height: '100%',
    },
    mediumStatusPill: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        width: '100%',
        paddingVertical: 5,
        paddingHorizontal: 6,
        borderRadius: 9,
        backgroundColor: 'rgba(15, 118, 110, 0.32)',
        borderWidth: 1,
        borderColor: 'rgba(52, 211, 153, 0.45)',
    },
    mediumStatusPillCompact: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingVertical: 5,
        paddingHorizontal: 9,
        borderRadius: 999,
        backgroundColor: 'rgba(15, 118, 110, 0.72)',
        borderWidth: 1,
        borderColor: 'rgba(52, 211, 153, 0.5)',
    },
    mediumStatusText: {
        color: '#a7f3d0',
        fontSize: 10.5,
        fontWeight: '800',
    },
    statusDot: {
        width: 7,
        height: 7,
        borderRadius: 3.5,
    },
    webHeroRightCol: {
        flex: 1,
        gap: 6,
    },
    heroCrumbRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    heroCrumbText: {
        color: '#94a3b8',
        fontSize: 11,
        fontWeight: '700',
    },
    webHeroTitle: {
        color: '#ffffff',
        fontSize: 17.5,
        fontWeight: '900',
        lineHeight: 22.5,
    },
    heroMetaCompactRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 6,
    },
    heroRatingChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 8,
    },
    heroRatingText: {
        color: '#f8fafc',
        fontSize: 11.5,
        fontWeight: '800',
    },
    heroMiniBadge: {
        borderWidth: 1,
        paddingHorizontal: 7,
        paddingVertical: 2.5,
        borderRadius: 8,
    },
    heroMiniBadgeText: {
        fontSize: 10.5,
        fontWeight: '700',
    },
    heroStatsWrap: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
        marginTop: 2,
    },
    heroMiniStat: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: 'rgba(15, 23, 42, 0.68)',
        borderWidth: 1,
        borderColor: 'rgba(148, 163, 184, 0.22)',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    heroMiniStatText: {
        color: '#e2e8f0',
        fontSize: 10.5,
        fontWeight: '700',
    },
    slimProgressCard: {
        padding: 12,
        borderRadius: 14,
        borderWidth: 1,
        gap: 7,
    },
    slimProgressHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    slimProgressTitle: {
        fontSize: 13,
        fontWeight: '800',
    },
    slimProgressHint: {
        fontSize: 11.5,
        fontWeight: '800',
    },
    grayProgressTrack: {
        height: 8,
        borderRadius: 999,
        backgroundColor: 'rgba(148, 163, 184, 0.28)',
        overflow: 'hidden',
    },
    greenProgressFill: {
        height: '100%',
        borderRadius: 999,
        backgroundColor: '#10b981',
    },
    courseInfoSection: {
        paddingHorizontal: 0,
        paddingTop: 14,
        gap: 12,
    },
    breadcrumbLabel: {
        fontSize: 12.5,
        fontWeight: '700',
    },
    courseTitleMain: {
        fontSize: 22,
        fontWeight: '900',
        lineHeight: 28,
    },
    infoChipsWrap: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    infoChipPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 999,
        borderWidth: 1,
    },
    infoChipText: {
        fontSize: 12,
        fontWeight: '700',
    },
    cleanCardBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 12,
        borderRadius: 16,
        borderWidth: 1,
    },
    cleanCardTitle: {
        fontSize: 14.5,
        fontWeight: '800',
    },
    cleanCardSub: {
        fontSize: 12.5,
        marginTop: 2,
    },
    cleanPurchaseBox: {
        padding: 14,
        borderRadius: 16,
        borderWidth: 1,
        gap: 8,
    },
    purchaseHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    priceHighlight: {
        fontSize: 16,
        fontWeight: '900',
    },
    lessonCommentCornerBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 10,
        borderWidth: 1,
        marginRight: 4,
    },
    lessonCommentCornerText: {
        fontSize: 11.5,
        fontWeight: '800',
    },

    // Back Button in Banner
    bannerTopBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
    backButton: { width: 42, height: 42 },
    backButtonInner: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: 'rgba(15, 23, 42, 0.7)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.16)',
    },

    // Animated Header
    animatedHeader: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 100,
        backgroundColor: 'rgba(11, 18, 32, 0.95)',
        flexDirection: 'row',
        alignItems: 'flex-end',
        paddingBottom: 12,
        paddingHorizontal: 16,
        zIndex: 999,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.1)',
    },
    headerBackButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    headerTitle: {
        flex: 1,
        fontSize: 18,
        fontWeight: '800',
        color: '#fff',
    },
    headerSpacer: {
        width: 40,
    },

    bannerWrap: { marginHorizontal: 16, marginTop: 10, marginBottom: 14, borderRadius: 22, overflow: 'hidden', backgroundColor: '#0f172a', borderWidth: 1, borderColor: 'rgba(148,163,184,0.18)' },
    banner: { width: '100%', minHeight: 360, padding: 16, justifyContent: 'space-between' },
    bannerOverlay: { ...StyleSheet.absoluteFillObject, borderRadius: 22 },
    bannerBody: { gap: 2 },
    levelBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
    levelBadgeText: { color: '#fff', fontWeight: '800', fontSize: 12 },
    heroChipDark: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, borderWidth: 1, backgroundColor: 'rgba(15,23,42,0.72)', borderColor: 'rgba(148,163,184,0.22)' },
    heroChipTextDark: { color: '#e2e8f0', fontWeight: '700', fontSize: 11 },
    teacherCardDark: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, borderWidth: 1, backgroundColor: 'rgba(15,23,42,0.72)', borderColor: 'rgba(148,163,184,0.22)', marginBottom: 10 },
    teacherNameDark: { color: '#f8fafc', fontWeight: '800', fontSize: 14 },
    teacherAboutDark: { color: '#cbd5e1', fontSize: 12, marginTop: 2 },
    progressCardDark: { padding: 14, borderRadius: 14, borderWidth: 1, backgroundColor: 'rgba(15,23,42,0.78)', borderColor: 'rgba(148,163,184,0.22)' },
    progressTitleDark: { color: '#f8fafc', fontWeight: '800', fontSize: 14, marginBottom: 8 },
    progressMetaDark: { color: '#cbd5e1', fontSize: 12 },

    breadcrumbRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
    breadcrumbText: { color: '#cbd5e1', fontWeight: '700', fontSize: 12 },
    breadcrumbTextDim: { color: '#94a3b8', fontWeight: '700', fontSize: 12 },
    title: { color: '#e5e7eb', fontWeight: '900', fontSize: 24, marginBottom: 12 },

    heroChipsRow: { flexDirection: 'row', gap: 8, marginBottom: 12, flexWrap: 'wrap' },
    heroChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
    heroChipText: { color: '#cbd5e1', fontWeight: '700', fontSize: 11 },

    teacherCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 12, borderWidth: 1, marginBottom: 12 },
    teacherAvatar: { width: 40, height: 40, borderRadius: 20 },
    teacherName: { color: '#e5e7eb', fontWeight: '800', fontSize: 14 },
    teacherAbout: { color: '#94a3b8', fontSize: 12, marginTop: 2 },
    toChannelBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    toChannelText: { color: '#93c5fd', fontWeight: '700', fontSize: 12 },

    progressCard: { padding: 12, borderRadius: 12, borderWidth: 1 },
    progressTitle: { color: '#e5e7eb', fontWeight: '800', fontSize: 14, marginBottom: 8 },
    progressBarBg: { height: 8, backgroundColor: '#111827', borderRadius: 999, marginBottom: 6 },
    progressBarFill: { height: '100%', backgroundColor: '#22c55e', borderRadius: 999 },
    progressMeta: { color: '#94a3b8', fontSize: 12 },

    monthCard: { width: 200, padding: 12, borderRadius: 12, borderWidth: 1, position: 'relative' },
    monthCardActive: { borderColor: '#3b82f6', backgroundColor: 'rgba(59, 130, 246, 0.1)' },
    monthCardLocked: { opacity: 0.6 },
    monthTitle: { color: '#e5e7eb', fontWeight: '900', fontSize: 16 },
    monthSubtitle: { color: '#cbd5e1', marginTop: 4 },
    monthLink: { color: '#60a5fa', fontWeight: '800', marginTop: 8 },
    monthProgressRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
    progressBarBgSm: { flex: 1, height: 6, backgroundColor: '#111827', borderRadius: 999 },
    progressBarFillSm: { height: '100%', backgroundColor: '#22c55e', borderRadius: 999 },
    monthPercent: { color: '#e5e7eb', fontWeight: '800' },
    lockCorner: { position: 'absolute', top: 8, right: 8 },

    monthActionsRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
    monthActionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 6 },
    monthTestBtn: { backgroundColor: '#3b82f6' },
    monthAssignmentBtn: { backgroundColor: '#f59e0b' },
    monthActionBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
    lockedActionsInfo: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, padding: 8, backgroundColor: 'rgba(107, 114, 128, 0.1)', borderRadius: 6 },
    lockedActionsText: { fontSize: 12, fontWeight: '600' },

    purchaseBtn: { marginTop: 8, backgroundColor: '#22c55e', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 },
    purchaseBtnText: { color: '#fff', fontWeight: '800', textAlign: 'center' },
    monthPurchaseBtn: { marginTop: 8, backgroundColor: '#3b82f6', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
    monthPurchaseBtnText: { color: '#fff', fontWeight: '700', fontSize: 12, textAlign: 'center' },
    monthPrice: { marginTop: 6, fontSize: 14, fontWeight: '800', textAlign: 'center' },

    descSection: { paddingHorizontal: 0, marginTop: 4, marginBottom: 8 },
    descTitle: { fontWeight: '900', fontSize: 18, marginBottom: 8 },
    descText: { fontSize: 14, lineHeight: 21 },
    descMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
    descMetaText: { fontSize: 12, fontWeight: '600' },

    sectionTitle: { color: '#e5e7eb', fontWeight: '900', fontSize: 20, paddingHorizontal: 0, marginTop: 16, marginBottom: 4 },
    sectionSubtitle: { color: '#94a3b8', paddingHorizontal: 0, marginBottom: 12 },

    lessonCard: { backgroundColor: '#111827', borderColor: '#1f2937', borderWidth: 1, borderRadius: 12, padding: 12 },
    lessonCompleted: { borderColor: '#22c55e', backgroundColor: 'rgba(34, 197, 94, 0.05)' },
    lessonLocked: { opacity: 0.6 },
    lessonHead: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 },
    indexCircle: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#3b82f6', alignItems: 'center', justifyContent: 'center' },
    indexText: { color: '#fff', fontWeight: '800', fontSize: 14 },
    lessonTitle: { color: '#e5e7eb', fontWeight: '800', fontSize: 15 },
    lessonMeta: { color: '#94a3b8', fontSize: 12, marginTop: 2 },

    monthlyFooterContainer: { paddingHorizontal: 0, paddingTop: 24, paddingBottom: 16 },
    monthlyFooterTitle: { fontWeight: '900', fontSize: 18, marginBottom: 8, textAlign: 'center' },
    monthlyFooterDesc: { fontSize: 13, lineHeight: 18, marginBottom: 16, textAlign: 'center' },

    monthlyActionsRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
    monthlyActionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, paddingHorizontal: 12, borderRadius: 10 },
    monthlyTestBtn: { backgroundColor: '#3b82f6' },
    monthlyAssignmentBtn: { backgroundColor: '#8b5cf6' },
    monthlyActionBtnDisabled: { opacity: 0.4 },
    monthlyActionBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },

    monthlyLockInfo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 12, borderRadius: 8, borderWidth: 1 },
    monthlyLockText: { fontSize: 13, fontWeight: '600' },

    statusChipsRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
    statusChipGreen: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(34, 197, 94, 0.2)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
    statusChipBlue: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(59, 130, 246, 0.2)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
    statusChipText: { color: '#fff', fontSize: 10, fontWeight: '700' },

    actionsRow: { flexDirection: 'row', gap: 8 },
    primaryBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 10, backgroundColor: '#3b82f6' },
    primaryBtnText: { color: '#fff', fontWeight: '800', fontSize: 14 },
    secondaryBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(59, 130, 246, 0.15)', borderColor: '#3b82f6', borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10 },
    secondaryBtnText: { color: '#60a5fa', fontWeight: '900' },
    tertiaryBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(139,92,246,0.15)', borderColor: '#8b5cf6', borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10 },
    tertiaryBtnText: { color: '#c4b5fd', fontWeight: '900' },
    btnDisabled: { opacity: 0.5 },
    secondaryDisabled: { opacity: 0.5 },

    lockedMessage: { marginTop: 8, marginBottom: 8, padding: 10, backgroundColor: 'rgba(245, 158, 11, 0.14)', borderRadius: 10, borderWidth: 1, borderColor: 'rgba(245, 158, 11, 0.35)', flexDirection: 'row', alignItems: 'center', gap: 8 },
    lockedMessageText: { fontSize: 12, fontWeight: '600', flex: 1 },

    modalBackdrop: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.7)', justifyContent: 'center', alignItems: 'center', padding: 20 },
    modalCard: { width: '100%', maxWidth: 400, borderRadius: 16, borderWidth: 1, padding: 20 },
    modalHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
    modalTitle: { fontSize: 18, fontWeight: '800' },
    modalContent: { marginBottom: 20 },
    modalItemTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12, textAlign: 'center' },
    modalPriceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    modalPriceLabel: { fontSize: 14, fontWeight: '600' },
    modalPrice: { fontSize: 16, fontWeight: '800' },
    modalBalanceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    modalBalanceLabel: { fontSize: 14, fontWeight: '600' },
    modalBalance: { fontSize: 16, fontWeight: '800' },
    warningBox: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, backgroundColor: 'rgba(245, 158, 11, 0.1)', borderRadius: 8, borderWidth: 1, borderColor: 'rgba(245, 158, 11, 0.3)' },
    warningText: { fontSize: 14, fontWeight: '600' },
    modalButtons: { flexDirection: 'row', gap: 12 },
    modalButton: { flex: 1, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 8, alignItems: 'center' },
    cancelButton: { borderWidth: 1 },
    cancelButtonText: { fontSize: 14, fontWeight: '700' },
    confirmButton: { backgroundColor: '#22c55e' },
    confirmButtonText: { color: '#fff', fontSize: 14, fontWeight: '700' },

    resultScoreCircle: { width: 120, height: 120, borderRadius: 60, borderWidth: 4, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 20 },
    resultScoreText: { fontSize: 36, fontWeight: '900' },
    resultScoreLabel: { fontSize: 14, fontWeight: '600', marginTop: 4 },
    resultInfoBox: { marginBottom: 20 },
    resultInfoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)' },
    resultInfoLabel: { fontSize: 14, fontWeight: '600' },
    resultInfoValue: { fontSize: 14, fontWeight: '700' },
    feedbackBox: { padding: 12, borderRadius: 8, borderWidth: 1, marginBottom: 20 },
    feedbackLabel: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
    feedbackText: { fontSize: 14, lineHeight: 20 },
    loadingContainer: { flex: 1, minHeight: 600, justifyContent: 'center', alignItems: 'center' },
    loadingGif: { width: 120, height: 120 },
    loadingText: { marginTop: 12, fontSize: 16, fontWeight: '700', opacity: 0.9 },
});
