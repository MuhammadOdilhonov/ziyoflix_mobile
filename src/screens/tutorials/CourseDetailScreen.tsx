// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, SafeAreaView, TouchableOpacity, ImageBackground, Image, ScrollView, Alert, Modal, Animated, RefreshControl } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Feather from 'react-native-vector-icons/Feather';
import LinearGradient from 'react-native-linear-gradient';
import { getCourseDetail, getCourseTypes, getCourseVideos } from '../../services/apiCourses';
import { getCourseProgress, getVideoProgress, updateVideoProgress, saveVideoProgress } from '../../services/apiProgress';
import { walletPurchaseAPI } from '../../services/apiWalletPurchase';
import { getTestByVideoId, getTestResultByVideoId } from '../../services/apiTests';
import { getAssignmentsByVideo } from '../../services/apiAssignments';
import { getCtTestByType, getCtAssignmentByType } from '../../services/apiCourseType';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../../context/ThemeContext';
import { checkLogin } from '../../utils/authUtils';

export default function CourseDetailScreen() {
    const { theme } = useTheme();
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
    const [scrollY] = useState(new Animated.Value(0));

    useEffect(() => {
        loadInitialData();
    }, [courseSlug]);

    const activeType = useMemo(() => courseTypes[activeTypeIdx] || null, [courseTypes, activeTypeIdx]);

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
            const [courseDetail, courseTypesData, progressData, balanceData] = await Promise.all([
                getCourseDetail(courseSlug),
                getCourseTypes(courseSlug),
                getCourseProgress(courseSlug),
                walletPurchaseAPI.getBalance()
            ]);

            setCourseData(courseDetail);
            setCourseTypes(courseTypesData.results || []);
            setProgress(progressData);
            setWalletBalance(balanceData.balance || 0);

            if (courseTypesData.results && courseTypesData.results.length > 0) {
                const firstMonthIndex = courseTypesData.results.findIndex(type => type.id === 1);
                const selectedIndex = firstMonthIndex !== -1 ? firstMonthIndex : 0;
                setActiveTypeIdx(selectedIndex);

                const firstType = courseTypesData.results[selectedIndex];
                await loadVideosForType(firstType);
                await loadMonthlyTestsAndAssignments(firstType.id);
            }
        } catch (error) {
            console.error('Error loading course data:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadVideosForType = async (courseType) => {
        try {
            const videosData = await getCourseVideos({
                courseSlug,
                courseTypeSlug: courseType.slug
            });

            setVideos(videosData.results || []);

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
            console.error('Error loading videos:', error);
        }
    };

    const loadMonthlyTestsAndAssignments = async (courseTypeId) => {
        try {
            const [test, assignment] = await Promise.all([
                getCtTestByType(courseTypeId),
                getCtAssignmentByType(courseTypeId)
            ]);

            setMonthlyTests(prev => ({ ...prev, [courseTypeId]: test }));
            setMonthlyAssignments(prev => ({ ...prev, [courseTypeId]: assignment }));
        } catch (error) {
            console.error('Error loading monthly tests/assignments:', error);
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
            console.error('Error updating video progress:', error);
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
            console.error('Error refreshing videos:', error);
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
            console.error('Error refreshing balance before purchase:', error);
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
            console.error('Purchase error:', error);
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
                            onPress: () => {
                                Alert.alert('Ma\'lumot', 'Balansni to\'ldirish funksiyasi tez orada qo\'shiladi');
                            }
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
            console.error('Auth check error:', error);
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
            console.error('Error fetching test result:', error);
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
                    <Image source={require('../../../assets/loading.gif')} style={styles.loadingGif} resizeMode="contain" />
                    <Text style={[styles.loadingText, { color: theme.secondaryText }]}>Kurs ma'lumotlari yuklanmoqda...</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
            {/* Animated Header */}
            <Animated.View style={[styles.animatedHeader, { opacity: headerOpacity }]}>
                <TouchableOpacity style={styles.headerBackButton} onPress={() => navigation.goBack()}>
                    <Feather name="arrow-left" size={24} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.headerTitle} numberOfLines={1}>{courseData?.title || 'Kurs'}</Text>
                <View style={styles.headerSpacer} />
            </Animated.View>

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

                        <View style={styles.bannerWrap}>
                            <ImageBackground source={{ uri: courseData.cover || courseData.thumbnail }} style={styles.banner} imageStyle={{ borderRadius: 16 }}>
                                <LinearGradient colors={["rgba(0,0,0,0.15)", "rgba(0,0,0,0.6)"]} style={styles.bannerOverlay} />

                                {/* Back Button in Banner */}
                                <TouchableOpacity
                                    style={styles.backButton}
                                    onPress={() => navigation.goBack()}
                                >
                                    <View style={styles.backButtonInner}>
                                        <Feather name="arrow-left" size={22} color="#fff" />
                                    </View>
                                </TouchableOpacity>

                                <View style={styles.gifBadgeWrap}>
                                    <View style={[styles.levelBadge, { backgroundColor: courseData.level === 'beginner' ? '#22c55e' : courseData.level === 'intermediate' ? '#f59e0b' : '#ef4444' }]}>
                                        <Text style={styles.levelBadgeText}>{courseData.level === 'beginner' ? 'Boshlang\'ich' : courseData.level === 'intermediate' ? 'O\'rta' : 'Yuqori'}</Text>
                                    </View>
                                </View>
                                <View style={styles.bannerBody}>
                                    <View style={styles.breadcrumbRow}>
                                        <Text style={styles.breadcrumbText}>Kurslar</Text>
                                        <Feather name="chevron-right" size={14} color="#fff" />
                                        <Text style={styles.breadcrumbTextDim}>{courseData.categories?.[0] || 'Kategoriya'}</Text>
                                    </View>
                                    <Text style={styles.title}>{courseData.title}</Text>

                                    <View style={styles.heroChipsRow}>
                                        {courseData.is_bestseller && <View style={[styles.heroChip, { backgroundColor: 'rgba(245,158,11,0.2)', borderColor: '#f59e0b' }]}><Feather name="trending-up" size={12} color="#f59e0b" /><Text style={[styles.heroChipText, { color: '#fcd34d' }]}>Bestseller</Text></View>}
                                        {courseData.is_new && <View style={[styles.heroChip, { backgroundColor: 'rgba(34,197,94,0.2)', borderColor: '#22c55e' }]}><Feather name="zap" size={12} color="#22c55e" /><Text style={[styles.heroChipText, { color: '#86efac' }]}>Yangi</Text></View>}
                                        <View style={[styles.heroChip, { backgroundColor: theme.cardBackgroundTransparent, borderColor: theme.border }]}><Feather name="book" size={12} color="#93c5fd" /><Text style={[styles.heroChipText, { color: theme.text }]}>{courseData.lessons_count || 0} dars</Text></View>
                                        {courseData.total_duration_minutes > 0 && <View style={[styles.heroChip, { backgroundColor: theme.cardBackgroundTransparent, borderColor: theme.border }]}><Feather name="clock" size={12} color="#93c5fd" /><Text style={[styles.heroChipText, { color: theme.text }]}>{Math.floor(courseData.total_duration_minutes / 60)}s {courseData.total_duration_minutes % 60}m</Text></View>}
                                        <View style={[styles.heroChip, { backgroundColor: theme.cardBackgroundTransparent, borderColor: theme.border }]}><Feather name="users" size={12} color="#34d399" /><Text style={[styles.heroChipText, { color: theme.text }]}>{courseData.students_count || 0} o'quvchi</Text></View>
                                        <View style={[styles.heroChip, { backgroundColor: theme.cardBackgroundTransparent, borderColor: theme.border }]}><Feather name="star" size={12} color="#facc15" /><Text style={[styles.heroChipText, { color: theme.text }]}>{courseData.rating_avg || '0.0'} ({courseData.rating_count || 0})</Text></View>
                                        {courseData.certificate_available && <View style={[styles.heroChip, { backgroundColor: theme.cardBackgroundTransparent, borderColor: theme.border }]}><Feather name="award" size={12} color="#facc15" /><Text style={[styles.heroChipText, { color: theme.text }]}>Sertifikat</Text></View>}
                                    </View>

                                    <View style={[styles.teacherCard, { backgroundColor: theme.cardBackgroundTransparent, borderColor: theme.border }]}>
                                        <Image source={{ uri: courseData.channel_info?.avatar }} style={styles.teacherAvatar} />
                                        <View style={{ flex: 1 }}>
                                            <Text style={[styles.teacherName, { color: theme.text }]}>{courseData.channel_info?.title}</Text>
                                            <Text style={[styles.teacherAbout, { color: theme.secondaryText }]}>{courseData.channel_info?.badge || courseData.channel_info?.description}</Text>
                                        </View>
                                        <TouchableOpacity
                                            style={styles.toChannelBtn}
                                            onPress={() => courseData.channel_info && navigation.navigate('ChannelProfile', { channel: courseData.channel_info })}
                                        >
                                            <Text style={styles.toChannelText}>Kanali</Text>
                                            <Feather name="chevron-right" size={16} color="#93c5fd" />
                                        </TouchableOpacity>
                                    </View>

                                    <View style={[styles.progressCard, { backgroundColor: theme.cardBackgroundTransparent, borderColor: theme.border }]}>
                                        {courseData.is_purchased || courseData.is_free ? (
                                            <>
                                                <Text style={[styles.progressTitle, { color: theme.text }]}>{progress.percent || 0}% tugallangan ({progress.completed_videos || 0}/{progress.total_videos || 0} dars)</Text>
                                                <View style={styles.progressBarBg}><View style={[styles.progressBarFill, { width: `${progress.percent || 0}%` }]} /></View>
                                                <Text style={styles.progressMeta}>O'rganishni davom eting!</Text>
                                            </>
                                        ) : (
                                            <>
                                                <Text style={[styles.progressTitle, { color: theme.text }]}>Kursni sotib oling</Text>
                                                {courseData.purchase_scope === 'course' ? (
                                                    <>
                                                        <Text style={[styles.progressMeta, { color: theme.secondaryText }]}>Narx: {courseData.price ? `${courseData.price} FixCoin` : 'Bepul'}</Text>
                                                        <TouchableOpacity style={styles.purchaseBtn} onPress={handlePurchase}>
                                                            <Text style={styles.purchaseBtnText}>
                                                                {courseData.price && courseData.price !== '0' ?
                                                                    `Butun kursni sotib olish - ${courseData.price} FixCoin` :
                                                                    'Bepul kursni boshlash'
                                                                }
                                                            </Text>
                                                        </TouchableOpacity>
                                                    </>
                                                ) : (
                                                    <Text style={[styles.progressMeta, { color: theme.secondaryText }]}>Oylik sotib olish uchun pastdagi oylardan birini tanlang</Text>
                                                )}
                                            </>
                                        )}
                                    </View>
                                </View>
                            </ImageBackground>
                        </View>

                        {!!courseData.description && (
                            <View style={styles.descSection}>
                                <Text style={[styles.descTitle, { color: theme.text }]}>Kurs haqida</Text>
                                <Text style={[styles.descText, { color: theme.secondaryText }]}>{courseData.description}</Text>
                                {courseData.comments_count > 0 && (
                                    <View style={styles.descMetaRow}>
                                        <Feather name="message-circle" size={13} color={theme.secondaryText} />
                                        <Text style={[styles.descMetaText, { color: theme.secondaryText }]}>{courseData.comments_count} izoh</Text>
                                    </View>
                                )}
                            </View>
                        )}

                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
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
                                            <TouchableOpacity disabled={locked}>
                                                <Text style={[styles.monthLink, { color: theme.primary }]}>{type.total_course_videos || 0} dars</Text>
                                            </TouchableOpacity>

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
                    const unlocked = isUnlocked(index);
                    const vp = videoProgress[item.id] || {};
                    const isPurchased = courseData.is_purchased || courseData.is_free || activeType?.is_purchased;

                    const maxFreeVideos = 1;
                    const isVideoAccessible = isPurchased || index < maxFreeVideos;

                    const locked = !unlocked || !isVideoAccessible;
                    const canVideo = !locked;
                    const canTest = canVideo && item.has_test && !!vp.completed;
                    const canTask = canVideo && item.has_assignment && !!vp.completed;
                    const done = isVideoCompleted(item, vp);

                    if (!isVideoAccessible) {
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
                                        <Text style={[styles.lessonMeta, { color: theme.placeholderText }]}>Sotib olish kerak</Text>
                                    </View>
                                    <Feather name="lock" color={theme.placeholderText} size={18} />
                                </View>
                                <View style={styles.lockedMessage}>
                                    <Text style={[styles.lockedMessageText, { color: theme.secondaryText }]}>Bu videoni ko'rish uchun kursni sotib oling</Text>
                                </View>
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
                                {done || item.has_passed_test || (item.assignment_checked && item.assignment_grade !== null) ? (
                                    <Feather name="check-circle" color="#22c55e" size={20} />
                                ) : locked ? (
                                    <Feather name="lock" color={theme.placeholderText} size={18} />
                                ) : (
                                    <Feather name="unlock" color={theme.primary} size={18} />
                                )}
                            </View>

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
                                    onPress={() => navigation.navigate('VideoPlayer', { video: item, courseSlug, onDone: (id) => markVideoDone(id) })}
                                    style={[
                                        styles.primaryBtn,
                                        { backgroundColor: canVideo ? theme.primary : theme.placeholderText },
                                        !canVideo && styles.btnDisabled
                                    ]}
                                >
                                    <Feather name="play" size={14} color="#fff" />
                                    <Text style={styles.primaryBtnText}>Videoni ko'rish</Text>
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
                ListFooterComponent={() => {
                    if (!activeType || (!monthlyTests[activeType.id] && !monthlyAssignments[activeType.id])) {
                        return null;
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
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: '#0b1220' },

    // Back Button in Banner
    backButton: {
        position: 'absolute',
        top: 16,
        left: 16,
        zIndex: 10,
        width: 44,
        height: 44,
    },
    backButtonInner: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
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

    bannerWrap: { margin: 16, borderRadius: 16, overflow: 'hidden' },
    banner: { width: '100%', height: 470 },
    bannerOverlay: { ...StyleSheet.absoluteFillObject, borderRadius: 16 },
    bannerBody: { position: 'absolute', left: 16, right: 16, bottom: 16 },
    gifBadgeWrap: { position: 'absolute', top: 12, left: 72, backgroundColor: 'rgba(2,6,23,0.6)', padding: 8, borderRadius: 12, borderWidth: 1, borderColor: '#1f2937' },
    levelBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
    levelBadgeText: { color: '#fff', fontWeight: '800', fontSize: 12 },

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

    descSection: { paddingHorizontal: 16, marginTop: 4, marginBottom: 8 },
    descTitle: { fontWeight: '900', fontSize: 18, marginBottom: 8 },
    descText: { fontSize: 14, lineHeight: 21 },
    descMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
    descMetaText: { fontSize: 12, fontWeight: '600' },

    sectionTitle: { color: '#e5e7eb', fontWeight: '900', fontSize: 20, paddingHorizontal: 16, marginTop: 16, marginBottom: 4 },
    sectionSubtitle: { color: '#94a3b8', paddingHorizontal: 16, marginBottom: 12 },

    lessonCard: { backgroundColor: '#111827', borderColor: '#1f2937', borderWidth: 1, borderRadius: 12, padding: 12 },
    lessonCompleted: { borderColor: '#22c55e', backgroundColor: 'rgba(34, 197, 94, 0.05)' },
    lessonLocked: { opacity: 0.6 },
    lessonHead: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 },
    indexCircle: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#3b82f6', alignItems: 'center', justifyContent: 'center' },
    indexText: { color: '#fff', fontWeight: '800', fontSize: 14 },
    lessonTitle: { color: '#e5e7eb', fontWeight: '800', fontSize: 15 },
    lessonMeta: { color: '#94a3b8', fontSize: 12, marginTop: 2 },

    monthlyFooterContainer: { paddingHorizontal: 16, paddingTop: 24, paddingBottom: 16 },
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

    lockedMessage: { marginTop: 8, padding: 8, backgroundColor: 'rgba(239, 68, 68, 0.75)', borderRadius: 6, borderWidth: 1, borderColor: 'rgba(239, 68, 68, 0.3)', flexDirection: 'row', alignItems: 'center', gap: 6 },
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
