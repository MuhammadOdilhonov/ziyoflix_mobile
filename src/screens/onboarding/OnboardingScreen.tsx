// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Dimensions,
    TouchableOpacity,
    StatusBar,
    ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withTiming,
    withRepeat,
    withSequence,
    withDelay,
    Easing,
    interpolate,
    withSpring,
    Extrapolate,
    cancelAnimation,
} from 'react-native-reanimated';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import LinearGradient from 'react-native-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../../context/ThemeContext';

const { width, height } = Dimensions.get('window');

// --- MINI HOME COMPONENT ---
const MiniHome = ({ isDarkMode, isActive }) => {
    const bannerSlide = useSharedValue(0);
    const sunMoonPos = useSharedValue(isDarkMode ? 1 : 0);
    const starTwinkle = useSharedValue(0);
    const scrollAnim = useSharedValue(0);

    useEffect(() => {
        if (!isActive) {
            cancelAnimation(starTwinkle);
            cancelAnimation(scrollAnim);
            return;
        }

        bannerSlide.value = withDelay(200, withSpring(1, { damping: 15, stiffness: 100 }));

        starTwinkle.value = withRepeat(
            withSequence(
                withTiming(1, { duration: 1500 }),
                withTiming(0.3, { duration: 1500 })
            ),
            -1,
            true
        );

        sunMoonPos.value = withTiming(isDarkMode ? 1 : 0, { duration: 2000, easing: Easing.bezier(0.4, 0, 0.2, 1) });

        // Scroll animation
        scrollAnim.value = withRepeat(
            withSequence(
                withDelay(1000, withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.quad) })),
                withDelay(500, withTiming(0, { duration: 0 }))
            ),
            -1,
            false
        );
    }, [isDarkMode, isActive]);

    const bannerStyle = useAnimatedStyle(() => ({
        transform: [
            { translateX: interpolate(bannerSlide.value, [0, 1], [width * 0.6, 0]) },
            { translateY: interpolate(bannerSlide.value, [0, 1], [-80, 0]) },
            { scale: interpolate(bannerSlide.value, [0, 1], [0.7, 1]) },
        ],
        opacity: bannerSlide.value,
    }));

    const skyColor = useAnimatedStyle(() => ({
        backgroundColor: interpolate(
            sunMoonPos.value,
            [0, 1],
            ['rgb(56, 189, 248)', 'rgb(15, 23, 42)']
        ),
    }));

    const sunMoonStyle = useAnimatedStyle(() => ({
        transform: [
            { translateY: interpolate(sunMoonPos.value, [0, 1], [-10, 50]) },
            { translateX: interpolate(sunMoonPos.value, [0, 1], [10, 80]) },
            { rotate: `${interpolate(sunMoonPos.value, [0, 1], [0, 180])}deg` }
        ],
        opacity: interpolate(sunMoonPos.value, [0, 0.3, 0.7, 1], [1, 0.5, 0.5, 1]),
    }));

    const scrollStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: interpolate(scrollAnim.value, [0, 1], [0, -30]) }]
    }));

    return (
        <View style={styles.miniBox}>
            {/* Banner */}
            <Animated.View style={[styles.homeBanner, bannerStyle, skyColor]}>
                {isDarkMode && [1, 2, 3, 4, 5, 6, 7].map(i => (
                    <Animated.View
                        key={i}
                        style={[
                            styles.star,
                            {
                                top: (i * 17) % 80,
                                left: (i * 43) % 180,
                                opacity: starTwinkle,
                            }
                        ]}
                    />
                ))}

                <Animated.View style={[styles.sunMoon, sunMoonStyle]}>
                    <Feather
                        name={isDarkMode ? "moon" : "sun"}
                        size={28}
                        color={isDarkMode ? "#fde047" : "#fbbf24"}
                    />
                </Animated.View>

                <View style={styles.bannerContent}>
                    <Text style={styles.bannerTitle}>Yangiliklar</Text>
                    <Text style={styles.bannerSubtitle}>Eng so'nggi ma'lumotlar</Text>
                </View>
            </Animated.View>

            {/* Scrollable Cards */}
            <Animated.ScrollView
                style={styles.homeScrollContent}
                showsVerticalScrollIndicator={false}
            >
                <Animated.View style={scrollStyle}>
                    {[1, 2, 3, 4].map(i => (
                        <View key={i} style={[styles.homeCardSkeleton, { backgroundColor: isDarkMode ? '#1e293b' : '#f1f5f9' }]}>
                            <View style={[styles.skeletonLine, { width: '70%', backgroundColor: isDarkMode ? '#334155' : '#e2e8f0' }]} />
                            <View style={[styles.skeletonLine, { width: '40%', height: 6, backgroundColor: isDarkMode ? '#334155' : '#e2e8f0' }]} />
                        </View>
                    ))}
                </Animated.View>
            </Animated.ScrollView>
        </View>
    );
};

// --- MINI REELS COMPONENT (PREMIUM REDESIGN) ---
const MiniReels = ({ isDarkMode, isActive }) => {
    const reelScroll = useSharedValue(0);
    const heartPop = useSharedValue(0);
    const likeCount = useSharedValue(0);
    const playPulse = useSharedValue(1);
    const progressFill = useSharedValue(0);

    /* Helper component for rendering a reel */
    const ReelContent = ({ color1, color2, title, user, likes, comments, showHeart }) => (
        <View style={[styles.reelFrame, { width: '100%', height: '100%' }]}>
            <LinearGradient
                colors={[color1, color2, '#0f172a']}
                style={StyleSheet.absoluteFill}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
            />

            <LinearGradient
                colors={['rgba(0,0,0,0.1)', 'rgba(0,0,0,0.3)', 'rgba(0,0,0,0.8)']}
                style={StyleSheet.absoluteFill}
            />

            {showHeart && (
                <Animated.View style={[styles.reelHeartCenter, heartStyle]}>
                    <LinearGradient
                        colors={['#ff4757', '#ff6b81']}
                        style={{ borderRadius: 50, padding: 20 }}
                    >
                        <Ionicons name="heart" size={60} color="#fff" />
                    </LinearGradient>
                </Animated.View>
            )}

            <View style={styles.reelSideActions}>
                <View style={styles.reelActionItem}>
                    <View style={styles.reelActionIconCircle}>
                        <Ionicons name="heart" size={24} color={likeCount.value > 0 && showHeart ? "#ff4757" : "#fff"} />
                    </View>
                    <Animated.Text style={[styles.reelActionText, showHeart ? likeCountStyle : {}]}>{likes}</Animated.Text>
                </View>

                <View style={styles.reelActionItem}>
                    <View style={styles.reelActionIconCircle}>
                        <Ionicons name="chatbubble-ellipses" size={22} color="#fff" />
                    </View>
                    <Text style={styles.reelActionText}>{comments}</Text>
                </View>

                <View style={styles.reelActionItem}>
                    <View style={styles.reelActionIconCircle}>
                        <Ionicons name="paper-plane" size={22} color="#fff" />
                    </View>
                    <Text style={styles.reelActionText}>Share</Text>
                </View>
            </View>

            <View style={styles.reelBottomInfo}>
                <View style={styles.reelUserRow}>
                    <View style={styles.reelAvatar}>
                        <LinearGradient colors={['#f59e0b', '#d97706']} style={StyleSheet.absoluteFill} />
                        <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#fff' }}>{user.charAt(0).toUpperCase()}</Text>
                    </View>
                    <Text style={styles.reelUsername}>@{user}</Text>
                    <View style={styles.reelFollowBtn}>
                        <Text style={styles.reelFollowText}>Obuna</Text>
                    </View>
                </View>
                <Text style={styles.reelDescription} numberOfLines={2}>
                    {title}
                </Text>
                <View style={styles.reelMusicRow}>
                    <Ionicons name="musical-notes" size={12} color="#fff" />
                    <Text style={styles.reelMusicText}>Original audio - Ziyo Flix</Text>
                </View>
            </View>

            <View style={styles.reelProgressContainer}>
                <Animated.View style={[styles.reelProgressFill, showHeart ? progressStyle : { width: 0 }]} />
            </View>
        </View>
    );

    useEffect(() => {
        if (!isActive) {
            cancelAnimation(reelScroll);
            cancelAnimation(progressFill);
            cancelAnimation(heartPop);
            cancelAnimation(likeCount);
            // reset positions for a clean state when next viewed
            reelScroll.value = 0;
            progressFill.value = 0;
            return;
        }

        // Continuous smooth vertical scroll - faster cycle
        reelScroll.value = withDelay(600, withRepeat(
            withSequence(
                // Watch reel 1
                withDelay(2000, withTiming(-height * 0.2, { // Reduced time and distance for faster feel
                    duration: 2000,
                    easing: Easing.inOut(Easing.quad)
                })),
                // Swipe away
                withTiming(-height * 0.45, { duration: 1000, easing: Easing.inOut(Easing.cubic) }),
                // Reset instant
                withDelay(500, withTiming(0, { duration: 0 }))
            ),
            -1,
            false
        ));

        // Progress bar filling
        progressFill.value = withDelay(600, withRepeat(
            withSequence(
                withTiming(1, { duration: 2000, easing: Easing.linear }),
                withTiming(0, { duration: 0 }),
                withDelay(1500, withTiming(0, { duration: 0 })) // Wait for swipe
            ),
            -1,
            false
        ));

        // Heart animation sequence
        let interval;
        const heartLoop = () => {
            // Reset values before starting loop
            heartPop.value = 0;
            likeCount.value = 0;

            // Pop heart
            heartPop.value = withDelay(800, withSpring(1.4, { damping: 6 }));
            // Increment count
            likeCount.value = withDelay(800, withTiming(1, { duration: 300 }));
            // Hide heart
            heartPop.value = withDelay(1600, withTiming(0, { duration: 200 }));
        };

        const timeout = setTimeout(() => {
            heartLoop();
            interval = setInterval(heartLoop, 3500);
        }, 600);

        return () => {
            clearTimeout(timeout);
            clearInterval(interval);
            cancelAnimation(reelScroll);
            cancelAnimation(progressFill);
            cancelAnimation(heartPop);
            cancelAnimation(likeCount);
        };
    }, [isActive]);

    const scrollStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: reelScroll.value }]
    }));

    const heartStyle = useAnimatedStyle(() => ({
        transform: [{ scale: heartPop.value }],
        opacity: heartPop.value,
    }));

    const likeCountStyle = useAnimatedStyle(() => ({
        opacity: likeCount.value,
        transform: [
            { translateY: interpolate(likeCount.value, [0, 1], [10, 0]) },
            { scale: interpolate(likeCount.value, [0, 1], [0.8, 1]) }
        ],
    }));

    const progressStyle = useAnimatedStyle(() => ({
        width: `${progressFill.value * 100}%`
    }));

    return (
        <View style={[styles.miniBox, { backgroundColor: '#000', overflow: 'hidden', padding: 0 }]}>
            <Animated.View style={[{ flex: 1 }, scrollStyle]}>
                {/* Reel 1 - Main */}
                <ReelContent
                    color1="#4f46e5"
                    color2="#312e81"
                    title="🔥 Yangi dizaynni sinab ko'ryapsizmi? Bu juda ajoyib! #ziyoflix"
                    user="ziyo_flix_official"
                    likes="24K"
                    comments="1.2K"
                    showHeart={true}
                />

                {/* Reel 2 - Next (Peek) with same design style */}
                <View style={{ position: 'absolute', top: '100%', width: '100%', height: '100%' }}>
                    <ReelContent
                        color1="#be123c"
                        color2="#881337"
                        title="🚀 Ingliz tilini o'rganishning eng oson yo'li! #english #learn"
                        user="english_with_ziyo"
                        likes="15K"
                        comments="850"
                        showHeart={false}
                    />
                </View>
            </Animated.View>
        </View>
    );
};

// --- MINI MOVIES COMPONENT ---
const MiniMovies = ({ isDarkMode, isActive }) => {
    const scrollX = useSharedValue(0);

    useEffect(() => {
        if (!isActive) {
            cancelAnimation(scrollX);
            return;
        }

        scrollX.value = withRepeat(
            withSequence(
                withTiming(-120, { duration: 6000, easing: Easing.linear }),
                withTiming(0, { duration: 6000, easing: Easing.linear })
            ),
            -1,
            true
        );
    }, [isActive]);

    const scrollStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: scrollX.value }]
    }));

    return (
        <View style={[styles.miniBox, { backgroundColor: isDarkMode ? '#0f172a' : '#f8fafc' }]}>
            <Text style={[styles.sectionLabel, { color: isDarkMode ? '#94a3b8' : '#64748b' }]}>
                KINOLAR VA SERIALLAR
            </Text>
            <Animated.View style={[styles.movieRow, scrollStyle]}>
                {[1, 2, 3, 4, 5].map(i => (
                    <View key={i} style={styles.movieCard}>
                        <LinearGradient colors={['#334155', '#1e293b']} style={StyleSheet.absoluteFill} />
                        <Ionicons name="play-circle" size={30} color="rgba(255,255,255,0.5)" />
                    </View>
                ))}
            </Animated.View>
            <View style={styles.movieInfo}>
                <View style={[styles.skeletonLine, { width: '80%', backgroundColor: isDarkMode ? '#334155' : '#e2e8f0' }]} />
                <View style={[styles.skeletonLine, { width: '50%', height: 6, backgroundColor: isDarkMode ? '#334155' : '#e2e8f0' }]} />
            </View>
        </View>
    );
};

// --- MINI VIDEO COURSE COMPONENT (WITH TEST & ASSIGNMENT) ---
const MiniVideoCourse = ({ isDarkMode, isActive }) => {
    const progress = useSharedValue(0);
    const playPulse = useSharedValue(1);
    const testOpacity = useSharedValue(0);
    const assignmentOpacity = useSharedValue(0);
    const check1 = useSharedValue(0);
    const check2 = useSharedValue(0);
    const containerScroll = useSharedValue(0);
    const assignCheck = useSharedValue(0);

    // Text opacities to simulate appearing
    const textOpacity1 = useSharedValue(1);
    const textOpacity2 = useSharedValue(1);

    useEffect(() => {
        if (!isActive) {
            cancelAnimation(progress);
            cancelAnimation(playPulse);
            cancelAnimation(testOpacity);
            cancelAnimation(assignmentOpacity);
            cancelAnimation(check1);
            cancelAnimation(check2);
            cancelAnimation(containerScroll);
            cancelAnimation(assignCheck);
            cancelAnimation(textOpacity1);
            cancelAnimation(textOpacity2);

            // reset
            progress.value = 0;
            containerScroll.value = 0;
            return;
        }

        let interval;
        const cycle = () => {
            // Reset
            progress.value = 0;
            testOpacity.value = 0;
            assignmentOpacity.value = 0;
            check1.value = 0;
            check2.value = 0;
            containerScroll.value = 0;
            assignCheck.value = 0;
            textOpacity1.value = 1;
            textOpacity2.value = 1;

            // 1. Play Video (0s - 2.5s)
            progress.value = withTiming(1, { duration: 2500, easing: Easing.linear }, (finished) => {
                if (finished) {
                    // 2. Show Test Immediately (2.5s)
                    testOpacity.value = withTiming(1, { duration: 500 });

                    // 3. Solve Test ptichkas (3s - 4s)
                    check1.value = withDelay(400, withSpring(1));
                    check2.value = withDelay(800, withSpring(1, {}, () => {
                        // 4. Scroll EVERYTHING UP (Video + Test) to show Assignment
                        // Move smoothly after a short delay
                        containerScroll.value = withDelay(500, withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.cubic) }));

                        // 5. Show Assignment (appears as we scroll)
                        assignmentOpacity.value = withDelay(800, withTiming(1, { duration: 500 }));

                        // 6. Assignment ptichka (6s)
                        assignCheck.value = withDelay(1500, withSpring(1));
                    }));
                }
            });
        };

        const timeout = setTimeout(() => {
            cycle();
            interval = setInterval(cycle, 8500);
        }, 600);

        playPulse.value = withDelay(600, withRepeat(
            withSequence(
                withTiming(1.1, { duration: 800 }),
                withTiming(1, { duration: 800 })
            ),
            -1,
            true
        ));

        return () => {
            clearTimeout(timeout);
            clearInterval(interval);
            cancelAnimation(progress);
            cancelAnimation(playPulse);
        };
    }, [isActive]);

    const progressStyle = useAnimatedStyle(() => ({
        width: `${progress.value * 100}%`,
    }));

    // Scrolls the entire inner view up
    const scrollContainerStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: interpolate(containerScroll.value, [0, 1], [0, -180]) }]
    }));

    const testStyle = useAnimatedStyle(() => ({
        opacity: testOpacity.value,
        transform: [{ scale: interpolate(testOpacity.value, [0, 1], [0.95, 1]) }]
    }));

    const assignmentStyle = useAnimatedStyle(() => ({
        opacity: assignmentOpacity.value,
        transform: [{ scale: interpolate(assignmentOpacity.value, [0, 1], [0.9, 1]) }]
    }));

    const assignCheckStyle = useAnimatedStyle(() => ({
        transform: [{ scale: assignCheck.value }],
        opacity: assignCheck.value,
    }));

    return (
        <View style={[styles.miniBox, { backgroundColor: isDarkMode ? '#0f172a' : '#f8fafc', overflow: 'hidden' }]}>
            <Animated.View style={[{ flex: 1 }, scrollContainerStyle]}>

                {/* Video Player */}
                <View style={[styles.videoPlayer, { marginBottom: 12 }]}>
                    <LinearGradient colors={['#334155', '#1e293b']} style={StyleSheet.absoluteFill} />
                    <Animated.View style={{ transform: [{ scale: playPulse }] }}>
                        <Ionicons name="play" size={45} color="#fff" />
                    </Animated.View>
                    {/* Progress Bar */}
                    <View style={styles.videoProgressBar}>
                        <Animated.View style={[styles.videoProgressFill, progressStyle]} />
                    </View>
                    <View style={styles.videoTimeLabel}>
                        <Text style={styles.videoTime}>12:45 / 15:30</Text>
                    </View>
                </View>

                {/* Content Container */}
                <View style={styles.courseContentContainer}>

                    {/* Test Section */}
                    <Animated.View style={[{ marginBottom: 16 }, testStyle]}>
                        <View style={styles.testHeader}>
                            <Feather name="check-square" size={16} color="#6366f1" />
                            <Text style={[styles.testTitle, { color: isDarkMode ? '#fff' : '#1e293b' }]}>Test: Mavzu bo'yicha</Text>
                        </View>

                        {/* Question 1 */}
                        <View style={[styles.questionItem, { backgroundColor: isDarkMode ? '#1e293b' : '#fff', padding: 12, borderRadius: 12, marginBottom: 8 }]}>
                            <View style={styles.questionRow}>
                                <View style={{ flex: 1 }}>
                                    <Text style={{ fontSize: 13, fontWeight: '600', color: isDarkMode ? '#e2e8f0' : '#334155', marginBottom: 4 }}>
                                        1. Nyutonning ikkinchi qonuni?
                                    </Text>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                        <View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, borderColor: '#10b981', justifyContent: 'center', alignItems: 'center' }}>
                                            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#10b981' }} />
                                        </View>
                                        <Text style={{ fontSize: 11, color: '#10b981', fontWeight: '700' }}>F = ma</Text>
                                    </View>
                                </View>
                                <Animated.View style={{ transform: [{ scale: check1.value }], opacity: check1.value }}>
                                    <Ionicons name="checkmark-circle" size={26} color="#10b981" />
                                </Animated.View>
                            </View>
                        </View>

                        {/* Question 2 */}
                        <View style={[styles.questionItem, { backgroundColor: isDarkMode ? '#1e293b' : '#fff', padding: 12, borderRadius: 12 }]}>
                            <View style={styles.questionRow}>
                                <View style={{ flex: 1 }}>
                                    <Text style={{ fontSize: 13, fontWeight: '600', color: isDarkMode ? '#e2e8f0' : '#334155', marginBottom: 4 }}>
                                        2. Tezlik birligi?
                                    </Text>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                        <View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, borderColor: '#10b981', justifyContent: 'center', alignItems: 'center' }}>
                                            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#10b981' }} />
                                        </View>
                                        <Text style={{ fontSize: 11, color: '#10b981', fontWeight: '700' }}>m/s</Text>
                                    </View>
                                </View>
                                <Animated.View style={{ transform: [{ scale: check2.value }], opacity: check2.value }}>
                                    <Ionicons name="checkmark-circle" size={26} color="#10b981" />
                                </Animated.View>
                            </View>
                        </View>
                    </Animated.View>

                    {/* Assignment Section (Appears after scroll) */}
                    <Animated.View style={[styles.assignmentSection, assignmentStyle]}>
                        <View style={styles.testHeader}>
                            <Feather name="file-text" size={16} color="#f59e0b" />
                            <Text style={[styles.testTitle, { color: isDarkMode ? '#fff' : '#1e293b' }]}>Uyga Vazifa</Text>
                        </View>
                        <View style={[styles.assignmentCard, { backgroundColor: isDarkMode ? '#1e293b' : '#fff', borderRadius: 12, padding: 12 }]}>
                            <View style={{ flex: 1, gap: 5 }}>
                                <Text style={[styles.assignText, { color: isDarkMode ? '#ccc' : '#475569', fontWeight: '600', fontSize: 13 }]}>
                                    3-misolni yechib yuboring
                                </Text>
                                <View style={styles.fileRow}>
                                    <Feather name="paperclip" size={12} color="#64748b" />
                                    <Text style={[styles.fileName, { color: '#6366f1' }]}>vazifa.pdf</Text>
                                </View>
                            </View>
                            <Animated.View style={assignCheckStyle}>
                                <View style={[styles.assignStatusSuccess, { backgroundColor: '#10b981', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, flexDirection: 'row', alignItems: 'center', gap: 4 }]}>
                                    <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>Qabul qilindi</Text>
                                    <Ionicons name="checkmark-circle" size={14} color="#fff" />
                                </View>
                            </Animated.View>
                        </View>
                    </Animated.View>

                </View>
            </Animated.View>
        </View>
    );
};

// --- MINI CERTIFICATE COMPONENT ---
const MiniCertificate = ({ isDarkMode, isActive }) => {
    const certSlide = useSharedValue(0);
    const confettiAnim = useSharedValue(0);
    const glow = useSharedValue(0);

    useEffect(() => {
        if (!isActive) {
            cancelAnimation(certSlide);
            cancelAnimation(confettiAnim);
            cancelAnimation(glow);
            return;
        }

        certSlide.value = withDelay(300, withSpring(1, { damping: 10, stiffness: 80 }));
        confettiAnim.value = withDelay(800, withTiming(1, { duration: 1500 }));
        glow.value = withRepeat(
            withSequence(
                withTiming(1, { duration: 1000 }),
                withTiming(0.5, { duration: 1000 })
            ),
            -1,
            true
        );
    }, [isActive]);

    const certStyle = useAnimatedStyle(() => ({
        transform: [
            { translateY: interpolate(certSlide.value, [0, 1], [200, 0]) },
            { scale: interpolate(certSlide.value, [0, 1], [0.5, 1]) },
            { rotate: `${interpolate(certSlide.value, [0, 1], [-15, 0])}deg` }
        ],
        opacity: certSlide.value,
    }));

    const glowStyle = useAnimatedStyle(() => ({
        shadowOpacity: interpolate(glow.value, [0.5, 1], [0.3, 0.7]),
    }));

    return (
        <View style={[styles.miniBox, { backgroundColor: isDarkMode ? '#000' : '#f8fafc', justifyContent: 'center', alignItems: 'center' }]}>
            {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
                <Animated.View
                    key={i}
                    style={[
                        styles.confetti,
                        {
                            left: (i * 30) % 200,
                            top: interpolate(confettiAnim.value, [0, 1], [-20, (i * 40) % 250]),
                            opacity: interpolate(confettiAnim.value, [0, 0.5, 1], [0, 1, 0.3]),
                            backgroundColor: i % 3 === 0 ? '#fbbf24' : i % 3 === 1 ? '#10b981' : '#6366f1',
                        }
                    ]}
                />
            ))}

            <Animated.View style={[styles.certificate, certStyle, glowStyle]}>
                <LinearGradient colors={['#fbbf24', '#f59e0b', '#d97706']} style={StyleSheet.absoluteFill} />
                <MaterialCommunityIcons name="seal" size={70} color="#fff" />
                <Text style={styles.certText}>SERTIFIKAT</Text>
                <View style={styles.certLine} />
                <View style={[styles.certLine, { width: 60 }]} />
                <Text style={styles.certSubtext}>Tabriklaymiz!</Text>
            </Animated.View>
        </View>
    );
};

// --- MINI CLASSROOM COMPONENT ---
const MiniClassroom = ({ isDarkMode, isActive }) => {
    const slideIn = useSharedValue(0);
    const taskPop = useSharedValue(0);

    useEffect(() => {
        if (!isActive) {
            cancelAnimation(slideIn);
            cancelAnimation(taskPop);
            return;
        }

        slideIn.value = withDelay(300, withSpring(1, { damping: 12 }));

        const taskLoop = () => {
            // Reset
            taskPop.value = 0;
            taskPop.value = withDelay(1500, withSpring(1, { damping: 10 }));
        };
        taskLoop();
        const interval = setInterval(taskLoop, 3500);
        return () => {
            clearInterval(interval);
            cancelAnimation(slideIn);
            cancelAnimation(taskPop);
        };
    }, [isActive]);

    const containerStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: interpolate(slideIn.value, [0, 1], [-width, 0]) }],
        opacity: slideIn.value,
    }));

    const taskStyle = useAnimatedStyle(() => ({
        transform: [{ scale: taskPop.value }],
        opacity: taskPop.value,
    }));

    return (
        <Animated.View style={[styles.miniBox, containerStyle, { backgroundColor: isDarkMode ? '#1e293b' : '#f8fafc' }]}>
            <Text style={[styles.classTitle, { color: isDarkMode ? '#fff' : '#1e293b' }]}>
                Sinf: Matematika 101
            </Text>

            <View style={styles.studentsRow}>
                {[1, 2, 3, 4].map(i => (
                    <View key={i} style={styles.studentBox}>
                        <View style={[styles.avatar, { backgroundColor: i === 1 ? '#10b981' : '#cbd5e1' }]}>
                            {i === 1 && <View style={styles.onlineDot} />}
                        </View>
                        <Text style={[styles.studentName, { color: isDarkMode ? '#94a3b8' : '#64748b' }]}>
                            O'quvchi {i}
                        </Text>
                    </View>
                ))}
            </View>

            <View style={[styles.taskCard, { backgroundColor: isDarkMode ? '#0f172a' : '#fff' }]}>
                <View style={styles.taskHeader}>
                    <Feather name="file-text" size={20} color="#6366f1" />
                    <Text style={[styles.taskTitle, { color: isDarkMode ? '#fff' : '#1e293b' }]}>
                        Vazifalar
                    </Text>
                </View>
                <View style={styles.taskList}>
                    <View style={styles.taskItem}>
                        <View style={[styles.taskCheckbox, { borderColor: isDarkMode ? '#334155' : '#e2e8f0' }]} />
                        <View style={[styles.skeletonLine, { width: 100, backgroundColor: isDarkMode ? '#334155' : '#e2e8f0' }]} />
                    </View>
                    <View style={styles.taskItem}>
                        <View style={[styles.taskCheckbox, { borderColor: '#10b981', backgroundColor: '#10b981' }]}>
                            <Ionicons name="checkmark" size={12} color="#fff" />
                        </View>
                        <View style={[styles.skeletonLine, { width: 80, backgroundColor: isDarkMode ? '#334155' : '#e2e8f0' }]} />
                    </View>
                </View>
            </View>

            <Animated.View style={[styles.checkMark, taskStyle]}>
                <Ionicons name="checkmark-circle" size={50} color="#10b981" />
            </Animated.View>
        </Animated.View>
    );
};

// --- MINI CHANNEL COMPONENT (COMPLETELY REDESIGNED) ---
const MiniChannel = ({ isDarkMode, isActive }) => {
    const searchSlide = useSharedValue(0);
    const categorySlide = useSharedValue(0);
    const featuredPop = useSharedValue(0);
    const trendingScroll = useSharedValue(0);

    useEffect(() => {
        if (!isActive) {
            cancelAnimation(searchSlide);
            cancelAnimation(categorySlide);
            cancelAnimation(featuredPop);
            cancelAnimation(trendingScroll);
            return;
        }

        searchSlide.value = withDelay(200, withSpring(1));
        categorySlide.value = withDelay(400, withTiming(1, { duration: 600 }));
        featuredPop.value = withDelay(800, withSpring(1, { damping: 10 }));

        // Trending channels scroll
        trendingScroll.value = withRepeat(
            withSequence(
                withTiming(-80, { duration: 3000, easing: Easing.linear }),
                withTiming(0, { duration: 3000, easing: Easing.linear })
            ),
            -1,
            true
        );
    }, [isActive]);

    const searchStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: interpolate(searchSlide.value, [0, 1], [-50, 0]) }],
        opacity: searchSlide.value,
    }));

    const categoryStyle = useAnimatedStyle(() => ({
        opacity: categorySlide.value,
        transform: [{ translateX: interpolate(categorySlide.value, [0, 1], [-30, 0]) }]
    }));

    const featuredStyle = useAnimatedStyle(() => ({
        transform: [{ scale: featuredPop.value }],
        opacity: featuredPop.value,
    }));

    const trendingStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: trendingScroll.value }]
    }));

    return (
        <View style={[styles.miniBox, { backgroundColor: isDarkMode ? '#0f172a' : '#fff' }]}>
            {isDarkMode && (
                <View style={styles.starsBackground}>
                    {[1, 2, 3, 4, 5].map(i => (
                        <View
                            key={i}
                            style={[
                                styles.star,
                                {
                                    top: (i * 25) % 120,
                                    left: (i * 50) % 200,
                                    opacity: 0.4,
                                }
                            ]}
                        />
                    ))}
                </View>
            )}

            {/* Search Bar */}
            <Animated.View style={[styles.channelSearchBar, searchStyle, { backgroundColor: isDarkMode ? '#1e293b' : '#f1f5f9' }]}>
                <Feather name="search" size={16} color="#94a3b8" />
                <Text style={[styles.channelSearchText, { color: '#94a3b8' }]}>
                    Kanal izlash...
                </Text>
                <View style={styles.channelFilterBtn}>
                    <Feather name="sliders" size={14} color="#6366f1" />
                </View>
            </Animated.View>

            {/* Categories */}
            <Animated.View style={[styles.channelCategories, categoryStyle]}>
                <View style={[styles.categoryChip, { backgroundColor: '#6366f1' }]}>
                    <Text style={styles.categoryChipText}>Barchasi</Text>
                </View>
                <View style={[styles.categoryChip, { backgroundColor: isDarkMode ? '#1e293b' : '#f1f5f9' }]}>
                    <Text style={[styles.categoryChipText, { color: isDarkMode ? '#94a3b8' : '#64748b' }]}>Ta'lim</Text>
                </View>
                <View style={[styles.categoryChip, { backgroundColor: isDarkMode ? '#1e293b' : '#f1f5f9' }]}>
                    <Text style={[styles.categoryChipText, { color: isDarkMode ? '#94a3b8' : '#64748b' }]}>Fan</Text>
                </View>
            </Animated.View>

            {/* Featured Channel */}
            <Animated.View style={[styles.featuredChannel, featuredStyle, { backgroundColor: isDarkMode ? '#1e293b' : '#f8fafc' }]}>
                <LinearGradient
                    colors={['#6366f1', '#8b5cf6']}
                    style={styles.featuredBanner}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                >
                    <View style={styles.featuredBadge}>
                        <Feather name="star" size={10} color="#fff" />
                        <Text style={styles.featuredBadgeText}>TOP</Text>
                    </View>
                </LinearGradient>
                <View style={styles.featuredInfo}>
                    <View style={styles.featuredAvatar}>
                        <Feather name="users" size={18} color="#fff" />
                    </View>
                    <View style={styles.featuredDetails}>
                        <Text style={[styles.featuredName, { color: isDarkMode ? '#fff' : '#1e293b' }]}>
                            Matematika Kanali
                        </Text>
                        <Text style={[styles.featuredSubs, { color: '#94a3b8' }]}>
                            24.8K obunachi • 156 video
                        </Text>
                    </View>
                    <TouchableOpacity style={styles.featuredBtn}>
                        <Text style={styles.featuredBtnText}>Kirish</Text>
                    </TouchableOpacity>
                </View>
            </Animated.View>

            {/* Trending Section */}
            <View style={styles.trendingSection}>
                <View style={styles.trendingSectionHeader}>
                    <Feather name="trending-up" size={14} color="#f59e0b" />
                    <Text style={[styles.trendingLabel, { color: isDarkMode ? '#94a3b8' : '#64748b' }]}>
                        TRENDDA
                    </Text>
                </View>
                <Animated.View style={[styles.trendingScroll, trendingStyle]}>
                    {[1, 2, 3, 4].map(i => (
                        <View key={i} style={[styles.trendingCard, { backgroundColor: isDarkMode ? '#1e293b' : '#f8fafc' }]}>
                            <View style={[styles.trendingAvatar, { backgroundColor: i === 1 ? '#f59e0b' : '#cbd5e1' }]}>
                                <Text style={styles.trendingRank}>{i}</Text>
                            </View>
                            <View style={styles.trendingInfo}>
                                <View style={[styles.skeletonLine, { width: 50, backgroundColor: isDarkMode ? '#334155' : '#e2e8f0' }]} />
                                <View style={[styles.skeletonLine, { width: 30, height: 4, backgroundColor: isDarkMode ? '#334155' : '#e2e8f0' }]} />
                            </View>
                        </View>
                    ))}
                </Animated.View>
            </View>
        </View>
    );
};

// --- MINI FIXCOIN COMPONENT ---
const MiniFixCoin = ({ isDarkMode, isActive }) => {
    const coinSpin = useSharedValue(0);
    const balanceCount = useSharedValue(0);
    const listScroll = useSharedValue(0);

    useEffect(() => {
        if (!isActive) {
            cancelAnimation(coinSpin);
            cancelAnimation(balanceCount);
            cancelAnimation(listScroll);
            return;
        }

        // Coin spin animation
        coinSpin.value = withRepeat(
            withTiming(360, { duration: 3000, easing: Easing.linear }),
            -1,
            false
        );

        // Balance count up
        balanceCount.value = withTiming(1, { duration: 2000 });

        // List Auto Scroll (Infinite Loop)
        listScroll.value = withRepeat(
            withTiming(-60, { duration: 4000, easing: Easing.linear }),
            -1,
            false
        );
    }, [isActive]);

    const coinStyle = useAnimatedStyle(() => ({
        transform: [{ rotateY: `${coinSpin.value}deg` }],
    }));

    const balanceStyle = useAnimatedStyle(() => ({
        opacity: balanceCount.value,
    }));

    const listStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: listScroll.value }]
    }));

    // Requested Transaction Types
    const transactions = [
        { id: 1, title: 'Qabul qilindi', amount: '+50 FC', date: '14:30', icon: 'arrow-down-left', color: '#10b981', sub: 'Hamyon to\'ldirish' },
        { id: 2, title: 'Kursga o\'tkazildi', amount: '-120 FC', date: '09:15', icon: 'book', color: '#f59e0b', sub: 'Matematika kursi' },
        { id: 3, title: 'Chiqim yechib olindi', amount: '-200 FC', date: 'Kecha', icon: 'upload', color: '#ef4444', sub: 'Karta (UzCard)' },
        { id: 4, title: 'Qabul qilindi', amount: '+15 FC', date: 'Kecha', icon: 'gift', color: '#10b981', sub: 'Bonus' },
    ];

    return (
        <View style={[styles.miniBox, { backgroundColor: isDarkMode ? '#0f172a' : '#f8fafc', overflow: 'hidden' }]}>
            {/* Wallet Card */}
            <LinearGradient
                colors={['#fbbf24', '#f59e0b', '#d97706']}
                style={styles.walletCard}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
            >
                <View style={styles.walletHeader}>
                    <View>
                        <Text style={styles.walletLabel}>Hamyon Balansi</Text>
                        <Animated.View style={balanceStyle}>
                            <Text style={styles.walletBalance}>2,450 FC</Text>
                        </Animated.View>
                    </View>
                    <Animated.View style={[styles.coinIcon, coinStyle]}>
                        <MaterialCommunityIcons name="coin" size={40} color="#fff" />
                    </Animated.View>
                </View>
            </LinearGradient>

            {/* Scrollable Transactions */}
            <View style={{ flex: 1, overflow: 'hidden' }}>
                <Text style={[styles.sectionLabel, { color: isDarkMode ? '#94a3b8' : '#64748b', marginBottom: 8 }]}>
                    TRANZAKSIYALAR TARIXI
                </Text>

                <Animated.View style={listStyle}>
                    {[...transactions, ...transactions].map((item, index) => (
                        <View key={`${item.id}-${index}`} style={[styles.transactionItem, { backgroundColor: isDarkMode ? '#1e293b' : '#fff' }]}>
                            <View style={[styles.transactionIcon, { backgroundColor: item.color }]}>
                                <Feather name={item.icon} size={14} color="#fff" />
                            </View>
                            <View style={styles.transactionInfo}>
                                <Text style={[styles.transactionTitle, { color: isDarkMode ? '#fff' : '#1e293b', fontSize: 11 }]}>
                                    {item.title}
                                </Text>
                                <Text style={[styles.transactionDate, { color: '#94a3b8', fontSize: 9 }]}>
                                    {item.sub}
                                </Text>
                            </View>
                            <Text style={[styles.transactionAmount, { color: item.color, fontSize: 12 }]}>
                                {item.amount}
                            </Text>
                        </View>
                    ))}
                </Animated.View>
            </View>
        </View>
    );
};

// --- MINI DEVICES COMPONENT ---
const MiniDevices = ({ isDarkMode, isActive }) => {
    const scrollY = useSharedValue(0);

    useEffect(() => {
        if (!isActive) {
            cancelAnimation(scrollY);
            return;
        }

        // Continuous scroll loop
        scrollY.value = withRepeat(
            withSequence(
                withDelay(1000, withTiming(-30, { duration: 1500, easing: Easing.inOut(Easing.quad) })),
                withDelay(1000, withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.quad) }))
            ),
            -1,
            true
        );
    }, [isActive]);

    const scrollStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: scrollY.value }]
    }));

    return (
        <View style={[styles.miniBox, { backgroundColor: isDarkMode ? '#0f172a' : '#f8fafc', overflow: 'hidden' }]}>
            <View style={styles.devicesHeader}>
                <Feather name="shield" size={20} color={isDarkMode ? '#fff' : '#1e293b'} />
                <Text style={[styles.devicesTitle, { color: isDarkMode ? '#fff' : '#1e293b' }]}>
                    Faol Seanslar
                </Text>
            </View>

            <View style={{ flex: 1, overflow: 'hidden' }}>
                <Animated.View style={[{ gap: 10 }, scrollStyle]}>
                    {/* Current Device (Featured) */}
                    <View style={[styles.deviceCard, {
                        borderColor: '#10b981',
                        borderWidth: 1,
                        backgroundColor: isDarkMode ? 'rgba(16, 185, 129, 0.1)' : '#ecfdf5'
                    }]}>
                        <View style={styles.deviceCardHeader}>
                            <View style={[styles.deviceIcon, { backgroundColor: '#10b981' }]}>
                                <Feather name="smartphone" size={22} color="#fff" />
                            </View>
                            <View style={styles.deviceDetails}>
                                <View style={styles.deviceNameRow}>
                                    <Text style={[styles.deviceName, { color: isDarkMode ? '#fff' : '#1e293b' }]}>
                                        iPhone 14 Pro
                                    </Text>
                                    <View style={styles.currentBadge}>
                                        <Text style={styles.currentBadgeText}>Siz</Text>
                                    </View>
                                </View>
                                <Text style={[styles.deviceInfo, { color: isDarkMode ? '#94a3b8' : '#64748b' }]}>
                                    Toshkent, UZ • Online
                                </Text>
                            </View>
                        </View>
                    </View>

                    {/* Other Devices */}
                    <View style={[styles.deviceCard, { backgroundColor: isDarkMode ? '#1e293b' : '#fff' }]}>
                        <View style={styles.deviceCardHeader}>
                            <View style={[styles.deviceIcon, { backgroundColor: '#64748b' }]}>
                                <Feather name="monitor" size={22} color="#fff" />
                            </View>
                            <View style={styles.deviceDetails}>
                                <Text style={[styles.deviceName, { color: isDarkMode ? '#fff' : '#1e293b' }]}>
                                    Windows PC
                                </Text>
                                <Text style={[styles.deviceInfo, { color: '#94a3b8' }]}>
                                    Chrome • 2 soat oldin
                                </Text>
                            </View>
                        </View>
                    </View>

                    {/* View All Button */}
                    <View style={{ alignItems: 'center', paddingTop: 5 }}>
                        <Text style={{ color: '#6366f1', fontWeight: 'bold', fontSize: 12 }}>Barchasini ko'rish</Text>
                        <Feather name="chevron-down" size={14} color="#6366f1" />
                    </View>

                </Animated.View>
            </View>
        </View>
    );
};

// --- MAIN SLIDES DATA ---
const SLIDES = [
    {
        title: 'Bosh Sahifa',
        desc: 'Barcha yangiliklar, e’lonlar va eng so‘nggi ma’lumotlar bir joyda jamlangan.',
        component: MiniHome,
        color: '#10b981',
    },
    {
        title: 'Reels',
        desc: 'Qisqa, foydali va motivatsion videolar orqali bilim va tajriba oling.',
        component: MiniReels,
        color: '#f43f5e',
    },
    {
        title: 'Kinolar',
        desc: 'Eng so‘nggi premyeralar, sara filmlar va ilhom beruvchi kinolar.',
        component: MiniMovies,
        color: '#0ea5e9',
    },
    {
        title: 'Video Darsliklar',
        desc: 'Professional ustozlar tomonidan tayyorlangan sifatli video darslar.',
        component: MiniVideoCourse,
        color: '#8b5cf6',
    },
    {
        title: 'Muvaffaqiyat',
        desc: 'Kurslarni muvaffaqiyatli yakunlab, rasmiy sertifikatga ega bo‘ling.',
        component: MiniCertificate,
        color: '#f59e0b',
    },
    {
        title: 'Classroom',
        desc: 'Vazifalar, testlar va ustozlar bilan bevosita muloqot muhiti.',
        component: MiniClassroom,
        color: '#6366f1',
    },
    {
        title: 'FixCoin',
        desc: 'FixCoin hamyoningiz, balans va tranzaksiyalarni qulay boshqaring.',
        component: MiniFixCoin,
        color: '#f59e0b',
    },
    {
        title: 'Qurilmalar',
        desc: 'Hisobingizga ulangan barcha qurilmalarni nazorat qiling.',
        component: MiniDevices,
        color: '#06b6d4',
    },
    {
        title: 'Kanallar',
        desc: 'Sevimli kanallarga obuna bo‘ling va kerakli kurslarni toping.',
        component: MiniChannel,
        color: '#22c55e',
    },
];


// --- MAIN SCREEN ---
export default function OnboardingScreen({ navigation }) {
    const { isDarkMode, toggleTheme } = useTheme();
    const [currentIndex, setCurrentIndex] = useState(0);
    const scrollViewRef = useRef(null);
    const scrollX = useSharedValue(0);

    const finish = async () => {
        await AsyncStorage.setItem('alreadyLaunched', 'true');
        navigation.reset({
            index: 0,
            routes: [{ name: 'MainTabs' }],
        });
    };

    useEffect(() => {
        const checkStatus = async () => {
            const alreadyLaunched = await AsyncStorage.getItem('alreadyLaunched');
            if (alreadyLaunched === 'true') {
                navigation.reset({
                    index: 0,
                    routes: [{ name: 'MainTabs' }],
                });
            }
        };
        checkStatus();
    }, []);

    const handleNext = () => {
        if (currentIndex < SLIDES.length - 1) {
            const nextIndex = currentIndex + 1;
            scrollViewRef.current?.scrollTo({ x: nextIndex * width, animated: true });
            setCurrentIndex(nextIndex);
        } else {
            finish();
        }
    };

    const handleSkip = () => {
        finish();
    };

    const handleScroll = (event) => {
        const offsetX = event.nativeEvent.contentOffset.x;
        scrollX.value = offsetX;
        const index = Math.round(offsetX / width);
        setCurrentIndex(index);
    };

    const containerStyle = useAnimatedStyle(() => ({
        backgroundColor: isDarkMode ? '#0b0b0b' : '#ffffff',
    }));

    return (
        <Animated.View style={[styles.container, containerStyle]}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
            <SafeAreaView style={{ flex: 1 }}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={handleSkip} activeOpacity={0.7}>
                        <Text style={[styles.skipText, { color: isDarkMode ? '#94a3b8' : '#64748b' }]}>
                            O'tkazib yuborish
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={toggleTheme}
                        style={[styles.themeBtn, { backgroundColor: isDarkMode ? '#1e293b' : '#f1f5f9' }]}
                        activeOpacity={0.7}
                    >
                        <Feather
                            name={isDarkMode ? 'sun' : 'moon'}
                            size={20}
                            color={isDarkMode ? '#fbbf24' : '#1e293b'}
                        />
                    </TouchableOpacity>
                </View>

                <View style={styles.illustrationArea}>
                    {SLIDES.map((slide, index) => {
                        const Component = slide.component;
                        const isActive = currentIndex === index;
                        const animStyle = useAnimatedStyle(() => {
                            const inputRange = [(index - 1) * width, index * width, (index + 1) * width];
                            const translateX = interpolate(scrollX.value, inputRange, [width, 0, -width], Extrapolate.CLAMP);
                            const translateY = interpolate(scrollX.value, inputRange, [-30, 0, -30], Extrapolate.CLAMP); // Arc effect: drop from top
                            const scale = interpolate(scrollX.value, inputRange, [0.8, 1, 0.8], Extrapolate.CLAMP);
                            const opacity = interpolate(scrollX.value, inputRange, [0.2, 1, 0.2], Extrapolate.CLAMP);

                            return {
                                opacity,
                                transform: [
                                    { translateX },
                                    { translateY },
                                    { scale },
                                ],
                                position: 'absolute',
                            };
                        });

                        return (
                            <Animated.View key={index} style={[styles.illustrationWrapper, animStyle]}>
                                <View style={[styles.illustrationCard, { shadowColor: slide.color }]}>
                                    {/* Only animate if this slide is active or extremely close to active to improve performance */}
                                    <Component isDarkMode={isDarkMode} isActive={isActive} />
                                </View>
                            </Animated.View>
                        );
                    })}
                </View>

                <ScrollView
                    ref={scrollViewRef}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    onScroll={handleScroll}
                    scrollEventThrottle={16}
                    style={styles.contentScroll}
                >
                    {SLIDES.map((slide, index) => (
                        <View key={index} style={styles.slideContent}>
                            <Text style={[styles.slideTitle, { color: isDarkMode ? '#fff' : '#111' }]}>
                                {slide.title}
                            </Text>
                            <Text style={[styles.slideDesc, { color: isDarkMode ? '#94a3b8' : '#64748b' }]}>
                                {slide.desc}
                            </Text>
                        </View>
                    ))}
                </ScrollView>

                <View style={styles.footer}>
                    <View style={styles.pagination}>
                        {SLIDES.map((_, index) => {
                            const dotStyle = useAnimatedStyle(() => {
                                const inputRange = [(index - 1) * width, index * width, (index + 1) * width];
                                const dotWidth = interpolate(scrollX.value, inputRange, [8, 30, 8], Extrapolate.CLAMP);
                                const dotOpacity = interpolate(scrollX.value, inputRange, [0.3, 1, 0.3], Extrapolate.CLAMP);

                                return {
                                    width: dotWidth,
                                    opacity: dotOpacity,
                                };
                            });

                            return (
                                <Animated.View
                                    key={index}
                                    style={[
                                        styles.paginationDot,
                                        dotStyle,
                                        { backgroundColor: SLIDES[currentIndex].color }
                                    ]}
                                />
                            );
                        })}
                    </View>

                    <TouchableOpacity
                        onPress={handleNext}
                        style={[styles.nextBtn, { backgroundColor: SLIDES[currentIndex].color }]}
                        activeOpacity={0.8}
                    >
                        <Text style={styles.nextBtnText}>
                            {currentIndex === SLIDES.length - 1 ? 'Boshlash' : 'Keyingisi'}
                        </Text>
                        <Feather name="arrow-right" size={22} color="#fff" />
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 25,
        paddingVertical: 15,
    },
    skipText: { fontSize: 14, fontWeight: '700' },
    themeBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    illustrationArea: {
        height: height * 0.42,
        justifyContent: 'center',
        alignItems: 'center',
    },
    illustrationWrapper: {
        width: width * 0.8,
        height: width * 0.8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    illustrationCard: {
        width: width * 0.72,
        height: width * 0.72,
        borderRadius: 35,
        overflow: 'hidden',
        shadowOffset: { width: 0, height: 20 },
        shadowOpacity: 0.25,
        shadowRadius: 25,
        elevation: 15,
    },
    contentScroll: {
        flexGrow: 0,
    },
    slideContent: {
        width,
        paddingHorizontal: 40,
        alignItems: 'center',
        paddingTop: 35, // Increased from 25
    },
    slideTitle: {
        fontSize: 30,
        fontWeight: '900',
        textAlign: 'center',
        letterSpacing: -0.5,
    },
    slideDesc: {
        fontSize: 15,
        textAlign: 'center',
        lineHeight: 22,
        opacity: 0.9,
    },
    footer: {
        paddingHorizontal: 30,
        paddingBottom: 40,
        marginTop: 40,
        gap: 35,
    },
    pagination: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 8,
    },
    paginationDot: {
        height: 6,
        borderRadius: 3,
    },
    nextBtn: {
        height: 62,
        borderRadius: 20,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.2,
        shadowRadius: 12,
        elevation: 6,
    },
    nextBtnText: {
        color: '#fff',
        fontSize: 17,
        fontWeight: '900',
    },

    // Mini Components
    miniBox: {
        flex: 1,
        padding: 18,
    },

    // Home
    homeBanner: {
        height: 120,
        borderRadius: 22,
        padding: 18,
        overflow: 'hidden',
        marginBottom: 12,
    },
    star: {
        position: 'absolute',
        width: 3,
        height: 3,
        backgroundColor: '#fff',
        borderRadius: 1.5,
    },
    sunMoon: {
        position: 'absolute',
        top: 15,
        right: 15,
    },
    bannerContent: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    bannerTitle: {
        color: '#fff',
        fontSize: 20,
        fontWeight: '900',
        marginBottom: 4,
    },
    bannerSubtitle: {
        color: '#fff',
        fontSize: 11,
        opacity: 0.8,
    },
    homeScrollContent: {
        flex: 1,
    },
    homeCardSkeleton: {
        height: 70,
        borderRadius: 16,
        padding: 15,
        marginBottom: 10,
        justifyContent: 'center',
        gap: 8,
    },
    skeletonLine: {
        height: 8,
        borderRadius: 4,
    },

    // Reels
    reelFrame: {
        width: width * 0.72,
        height: width * 0.72,
        justifyContent: 'center',
        alignItems: 'center',
        position: 'absolute',
    },
    reelInfo: {
        position: 'absolute',
        bottom: 25,
        left: 20,
        right: 70,
    },
    reelTitle: {
        color: '#fff',
        fontSize: 15,
        fontWeight: '700',
        marginBottom: 4,
    },
    reelDesc: {
        color: '#fff',
        fontSize: 11,
        opacity: 0.8,
    },
    reelActions: {
        position: 'absolute',
        right: 15,
        bottom: 30,
        gap: 18,
    },
    reelActionBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(255,255,255,0.15)',
        justifyContent: 'center',
        alignItems: 'center',
    },

    // Movies
    sectionLabel: {
        fontSize: 11,
        fontWeight: '900',
        marginBottom: 15,
        letterSpacing: 0.5,
    },
    movieRow: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 15,
    },
    movieCard: {
        width: 85,
        height: 125,
        borderRadius: 14,
        overflow: 'hidden',
        justifyContent: 'center',
        alignItems: 'center',
    },
    movieInfo: {
        gap: 8,
    },

    // Video Course
    videoPlayer: {
        height: 135,
        borderRadius: 20,
        overflow: 'hidden',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 18,
    },
    videoProgressBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 4,
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
    videoProgressFill: {
        height: '100%',
        backgroundColor: '#6366f1',
    },
    courseContent: {
        flex: 1,
    },
    lessonItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        padding: 10,
        borderRadius: 12,
        marginBottom: 8,
    },
    lessonThumb: {
        width: 36,
        height: 36,
        borderRadius: 8,
        backgroundColor: '#e0e7ff',
        justifyContent: 'center',
        alignItems: 'center',
    },
    lessonInfo: {
        flex: 1,
        gap: 5,
    },

    // Certificate
    confetti: {
        position: 'absolute',
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    certificate: {
        width: 160,
        height: 200,
        borderRadius: 22,
        overflow: 'hidden',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#f59e0b',
        shadowOffset: { width: 0, height: 15 },
        shadowRadius: 25,
        elevation: 20,
    },
    certText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '900',
        marginTop: 12,
        letterSpacing: 1,
    },
    certLine: {
        height: 3,
        width: 80,
        backgroundColor: 'rgba(255,255,255,0.4)',
        borderRadius: 2,
        marginTop: 10,
    },
    certSubtext: {
        color: '#fff',
        fontSize: 11,
        marginTop: 8,
        opacity: 0.9,
    },

    // Classroom
    classTitle: {
        fontSize: 17,
        fontWeight: '900',
        marginBottom: 18,
    },
    studentsRow: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 18,
    },
    studentBox: {
        alignItems: 'center',
        gap: 6,
    },
    avatar: {
        width: 38,
        height: 38,
        borderRadius: 19,
        justifyContent: 'center',
        alignItems: 'center',
    },
    onlineDot: {
        position: 'absolute',
        right: -2,
        bottom: -2,
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#10b981',
        borderWidth: 2,
        borderColor: '#fff',
    },
    studentName: {
        fontSize: 9,
    },
    taskCard: {
        padding: 15,
        borderRadius: 18,
        gap: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 4,
    },
    taskHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    taskTitle: {
        fontSize: 14,
        fontWeight: '700',
    },
    taskList: {
        gap: 10,
    },
    taskItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    taskCheckbox: {
        width: 18,
        height: 18,
        borderRadius: 4,
        borderWidth: 2,
        justifyContent: 'center',
        alignItems: 'center',
    },
    checkMark: {
        position: 'absolute',
        top: 20,
        right: 20,
    },

    // Reels (New Styles)
    reelPlayBtn: {
        position: 'absolute',
        width: 70,
        height: 70,
        borderRadius: 35,
        backgroundColor: 'rgba(0,0,0,0.3)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    reelHeartCenter: {
        position: 'absolute',
        justifyContent: 'center',
        alignItems: 'center',
    },
    reelContentInfo: {
        position: 'absolute',
        bottom: 20,
        left: 15,
        right: 80,
    },
    reelUserInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 10,
    },
    reelUserAvatar: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    reelUsername: {
        color: '#fff',
        fontSize: 13,
        fontWeight: '700',
    },
    reelFollowers: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: 10,
    },
    reelCaption: {
        color: '#fff',
        fontSize: 12,
        lineHeight: 18,
        marginBottom: 8,
    },
    reelStats: {
        flexDirection: 'row',
        gap: 15,
    },
    reelStatItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    reelStatText: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: 11,
    },
    reelNextLabel: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 10,
    },
    reelSideActions: {
        position: 'absolute',
        right: 12,
        bottom: 25,
        gap: 20,
        alignItems: 'center',
    },
    reelSideBtn: {
        alignItems: 'center',
        gap: 4,
    },
    reelSideCount: {
        color: '#fff',
        fontSize: 10,
        fontWeight: '600',
    },
    reelProgress: {
        position: 'absolute',
        top: 10,
        left: 10,
        right: 10,
        height: 3,
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderRadius: 2,
    },
    reelProgressBar: {
        height: '100%',
        backgroundColor: '#E50914',
        borderRadius: 2,
    },

    // Video Course (New Styles)
    videoTimeLabel: {
        position: 'absolute',
        bottom: 10,
        right: 10,
        backgroundColor: 'rgba(0,0,0,0.6)',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
    },
    videoTime: {
        color: '#fff',
        fontSize: 10,
        fontWeight: '600',
    },
    testSection: {
        flex: 1,
        gap: 10,
    },
    testHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 8,
    },
    testTitle: {
        fontSize: 13,
        fontWeight: '700',
    },
    questionItem: {
        borderRadius: 14,
        padding: 12,
        marginBottom: 8,
    },
    questionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    questionNumber: {
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
    },
    questionNumberText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '700',
    },
    questionContent: {
        flex: 1,
        gap: 6,
    },

    // Channel (New Styles)
    starsBackground: {
        ...StyleSheet.absoluteFillObject,
    },
    channelSearchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        padding: 10,
        borderRadius: 14,
        marginBottom: 12,
    },
    channelSearchText: {
        flex: 1,
        fontSize: 12,
    },
    channelFilterBtn: {
        width: 28,
        height: 28,
        borderRadius: 8,
        backgroundColor: 'rgba(99, 102, 241, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    channelCategories: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 15,
    },
    categoryChip: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
    },
    categoryChipText: {
        color: '#fff',
        fontSize: 11,
        fontWeight: '600',
    },
    featuredChannel: {
        borderRadius: 16,
        overflow: 'hidden',
        marginBottom: 15,
    },
    featuredBanner: {
        height: 50,
        justifyContent: 'center',
        paddingHorizontal: 12,
    },
    featuredBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        alignSelf: 'flex-start',
        backgroundColor: 'rgba(255,255,255,0.2)',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 8,
    },
    featuredBadgeText: {
        color: '#fff',
        fontSize: 9,
        fontWeight: '900',
    },
    featuredInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        gap: 10,
    },
    featuredAvatar: {
        width: 42,
        height: 42,
        borderRadius: 12,
        backgroundColor: '#6366f1',
        justifyContent: 'center',
        alignItems: 'center',
    },
    featuredDetails: {
        flex: 1,
        gap: 3,
    },
    featuredName: {
        fontSize: 13,
        fontWeight: '700',
    },
    featuredSubs: {
        fontSize: 10,
    },
    featuredBtn: {
        paddingHorizontal: 14,
        paddingVertical: 7,
        backgroundColor: '#6366f1',
        borderRadius: 10,
    },
    featuredBtnText: {
        color: '#fff',
        fontSize: 11,
        fontWeight: '700',
    },
    trendingSection: {
        flex: 1,
    },
    trendingSectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 10,
    },
    trendingLabel: {
        fontSize: 10,
        fontWeight: '900',
        letterSpacing: 0.5,
    },
    trendingScroll: {
        flexDirection: 'row',
        gap: 10,
    },
    trendingCard: {
        width: 80,
        padding: 10,
        borderRadius: 12,
        alignItems: 'center',
        gap: 8,
    },
    trendingAvatar: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
    },
    trendingRank: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '900',
    },
    trendingInfo: {
        alignItems: 'center',
        gap: 4,
        width: '100%',
    },

    // FixCoin Wallet Styles
    walletCard: {
        borderRadius: 20,
        padding: 18,
        marginBottom: 15,
    },
    walletHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    walletLabel: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 11,
        marginBottom: 6,
    },
    walletBalance: {
        color: '#fff',
        fontSize: 24,
        fontWeight: '900',
        marginBottom: 4,
    },
    walletUSD: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: 12,
    },
    coinIcon: {
        width: 60,
        height: 60,
        justifyContent: 'center',
        alignItems: 'center',
    },
    exchangeRate: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: 'rgba(0,0,0,0.2)',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 12,
        alignSelf: 'flex-start',
    },
    exchangeText: {
        color: '#fff',
        fontSize: 11,
        fontWeight: '600',
    },
    quickActions: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 18,
    },
    actionBtn: {
        flex: 1,
        alignItems: 'center',
        gap: 8,
    },
    actionIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
    },
    actionText: {
        fontSize: 11,
        fontWeight: '600',
    },
    transactionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderRadius: 14,
        marginBottom: 8,
        gap: 12,
    },
    transactionIcon: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
    },
    transactionInfo: {
        flex: 1,
        gap: 3,
    },
    transactionTitle: {
        fontSize: 13,
        fontWeight: '600',
    },
    transactionDate: {
        fontSize: 10,
    },
    transactionAmount: {
        fontSize: 14,
        fontWeight: '700',
    },

    // Devices Styles
    devicesHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 18,
    },
    devicesTitle: {
        fontSize: 16,
        fontWeight: '900',
    },
    deviceCard: {
        borderRadius: 16,
        padding: 14,
        marginBottom: 12,
        gap: 12,
    },
    deviceCardHeader: {
        flexDirection: 'row',
        gap: 12,
    },
    deviceIcon: {
        width: 48,
        height: 48,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
    },
    deviceDetails: {
        flex: 1,
        gap: 4,
    },
    deviceNameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    deviceName: {
        fontSize: 14,
        fontWeight: '700',
    },
    deviceInfo: {
        fontSize: 11,
    },
    currentBadge: {
        backgroundColor: '#10b981',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 8,
    },
    currentBadgeText: {
        color: '#fff',
        fontSize: 9,
        fontWeight: '700',
    },
    deviceFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    activeIndicator: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    activeDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#10b981',
    },
    activeText: {
        color: '#10b981',
        fontSize: 11,
        fontWeight: '600',
    },
    lastActive: {
        fontSize: 10,
    },
    logoutBtn: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        backgroundColor: '#f43f5e',
        borderRadius: 10,
    },
    logoutText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: '700',
    },
    devicesNote: {
        fontSize: 11,
        textAlign: 'center',
        marginTop: 10,
        lineHeight: 16,
    },

    // Improved Reels Styles
    reelActionItem: {
        alignItems: 'center',
        gap: 6,
    },
    reelActionIconCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(255,255,255,0.15)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    reelActionText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '600',
    },
    reelBottomInfo: {
        position: 'absolute',
        bottom: 20,
        left: 15,
        right: 80,
    },
    reelUserRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 8,
    },
    reelAvatar: {
        width: 32,
        height: 32,
        borderRadius: 16,
        overflow: 'hidden',
        justifyContent: 'center',
        alignItems: 'center',
    },
    reelFollowBtn: {
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.5)',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
    },
    reelFollowText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: '600',
    },
    reelDescription: {
        color: '#fff',
        fontSize: 12,
        marginBottom: 8,
        lineHeight: 16,
    },
    reelMusicRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    reelMusicText: {
        color: '#fff',
        fontSize: 11,
    },
    reelProgressContainer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 2,
        backgroundColor: 'rgba(255,255,255,0.3)',
    },
    reelProgressFill: {
        height: '100%',
        backgroundColor: '#fff',
    },

    // Improved Video Course Styles
    courseContentContainer: {
        flex: 1,
    },
    assignmentSection: {
        flex: 1,
        marginTop: 15,
        gap: 10,
    },
    assignmentCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderRadius: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    assignText: {
        fontSize: 12,
        fontWeight: '600',
    },
    fileRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    fileName: {
        fontSize: 10,
        color: '#64748b',
    },
    assignStatusSuccess: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: '#10b981',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    assignStatusText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: '700',
    },

    // Devices
    deviceCardActive: {
        shadowColor: '#10b981',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 6,
    },
});
