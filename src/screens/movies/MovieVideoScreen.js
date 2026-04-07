import React, { useEffect, useState, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    SafeAreaView,
    TouchableOpacity,
    Dimensions,
    StatusBar,
    Alert,
    ActivityIndicator,
    Animated,
    Platform,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Feather, MaterialIcons } from '@expo/vector-icons';
import { Video, ResizeMode } from 'expo-av';
import * as ScreenOrientationModule from 'expo-screen-orientation';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';
import { BaseUrlReels } from '../../services/apiService';

export default function MovieVideoScreen() {
    const { theme } = useTheme();
    const navigation = useNavigation();
    const route = useRoute();
    const { title, videoUrl, isMovie, episode, movieData } = route.params || {};

    const videoRef = useRef(null);
    const [status, setStatus] = useState({});
    const [isLoading, setIsLoading] = useState(true);
    const [showControls, setShowControls] = useState(true);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [isBuffering, setIsBuffering] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [playbackRate, setPlaybackRate] = useState(1.0);
    const [resizeMode, setResizeMode] = useState(ResizeMode.CONTAIN);
    const [screenDimensions, setScreenDimensions] = useState(Dimensions.get('window'));

    const controlsTimeoutRef = useRef(null);
    const controlsOpacity = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        const lockOrientation = async () => {
            try {
                await ScreenOrientationModule.lockAsync(
                    ScreenOrientationModule.OrientationLock.LANDSCAPE
                );
                StatusBar.setHidden(true);
            } catch (error) {
                console.error('Screen orientation error:', error);
            }
        };

        lockOrientation();

        const dimensionListener = Dimensions.addEventListener('change', ({ window }) => {
            setScreenDimensions(window);
        });

        return () => {
            dimensionListener?.remove();
            StatusBar.setHidden(false);
            ScreenOrientationModule.lockAsync(
                ScreenOrientationModule.OrientationLock.PORTRAIT_UP
            ).catch(err => console.error('Reset orientation error:', err));
        };
    }, []);

    useEffect(() => {
        if (showControls) {
            Animated.timing(controlsOpacity, {
                toValue: 1,
                duration: 200,
                useNativeDriver: true,
            }).start();

            controlsTimeoutRef.current = setTimeout(() => {
                hideControls();
            }, 4000);
        }

        return () => {
            if (controlsTimeoutRef.current) {
                clearTimeout(controlsTimeoutRef.current);
            }
        };
    }, [showControls]);

    const hideControls = () => {
        Animated.timing(controlsOpacity, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
        }).start(() => {
            setShowControls(false);
        });
    };

    const getVideoUrl = () => {
        if (!videoUrl) {
            console.log('No video URL provided');
            return null;
        }

        if (videoUrl.startsWith('http')) {
            return videoUrl;
        }

        let cleanUrl = videoUrl;
        if (cleanUrl.startsWith('/')) {
            cleanUrl = cleanUrl.slice(1);
        }

        const baseUrl = BaseUrlReels.endsWith('/') ? BaseUrlReels.slice(0, -1) : BaseUrlReels;
        const fullUrl = `${baseUrl}/${cleanUrl}`;
        return fullUrl;
    };

    const togglePlayPause = async () => {
        if (videoRef.current) {
            if (status.isPlaying) {
                await videoRef.current.pauseAsync();
            } else {
                await videoRef.current.playAsync();
            }
        }
    };

    const seekTo = async (position) => {
        if (videoRef.current && duration > 0) {
            const seekTime = (position / 100) * duration * 1000;
            await videoRef.current.setPositionAsync(seekTime);
        }
    };

    const skipForward = async () => {
        if (videoRef.current && duration > 0) {
            const newTime = Math.min(currentTime + 10, duration);
            await videoRef.current.setPositionAsync(newTime * 1000);
        }
    };

    const skipBackward = async () => {
        if (videoRef.current) {
            const newTime = Math.max(currentTime - 10, 0);
            await videoRef.current.setPositionAsync(newTime * 1000);
        }
    };

    const toggleMute = async () => {
        if (videoRef.current) {
            const newMutedState = !isMuted;
            await videoRef.current.setIsMutedAsync(newMutedState);
            setIsMuted(newMutedState);
        }
    };

    const changePlaybackRate = async (rate) => {
        if (videoRef.current) {
            await videoRef.current.setRateAsync(rate, true);
            setPlaybackRate(rate);
        }
    };

    const toggleResizeMode = () => {
        const newMode = resizeMode === ResizeMode.CONTAIN ? ResizeMode.COVER : ResizeMode.CONTAIN;
        setResizeMode(newMode);
    };

    const formatTime = (timeInSeconds) => {
        const hours = Math.floor(timeInSeconds / 3600);
        const minutes = Math.floor((timeInSeconds % 3600) / 60);
        const seconds = Math.floor(timeInSeconds % 60);

        if (hours > 0) {
            return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        }
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    };

    const handleVideoPress = () => {
        if (showControls) {
            hideControls();
        } else {
            setShowControls(true);
        }
    };

    const handlePlaybackStatusUpdate = (playbackStatus) => {
        try {
            const safeStatus = {
                isLoaded: playbackStatus.isLoaded || false,
                isPlaying: playbackStatus.isPlaying || false,
                positionMillis: playbackStatus.positionMillis || 0,
                durationMillis: playbackStatus.durationMillis || 0,
                isBuffering: playbackStatus.isBuffering || false,
                error: playbackStatus.error || null
            };

            setStatus(safeStatus);

            if (safeStatus.isLoaded) {
                setIsLoading(false);
                setCurrentTime(safeStatus.positionMillis / 1000);
                setDuration(safeStatus.durationMillis / 1000);
                setIsBuffering(safeStatus.isBuffering);
            }

            if (safeStatus.error) {
                console.error('Video playback error:', safeStatus.error);
                Alert.alert('Xatolik', 'Video o\'ynatishda xatolik yuz berdi');
            }
        } catch (error) {
            console.error('Error in handlePlaybackStatusUpdate:', error);
        }
    };

    const handleGoBack = async () => {
        try {
            await ScreenOrientationModule.lockAsync(
                ScreenOrientationModule.OrientationLock.PORTRAIT_UP
            );
            navigation.goBack();
        } catch (error) {
            console.error('Go back error:', error);
            navigation.goBack();
        }
    };

    const handleProgressTouch = (evt) => {
        try {
            const progressBarWidthPixels = screenDimensions.width - 120;
            const touchX = evt.nativeEvent.locationX;
            const progress = Math.max(0, Math.min(100, (touchX / progressBarWidthPixels) * 100));
            seekTo(progress);
        } catch (error) {
            console.error('Error in progress touch:', error);
        }
    };

    const videoSource = getVideoUrl();

    if (!videoSource) {
        return (
            <View style={styles.container}>
                <View style={styles.errorContainer}>
                    <MaterialIcons name="error-outline" size={64} color="#06b6d4" />
                    <Text style={styles.errorText}>Video manzili topilmadi</Text>
                    <TouchableOpacity style={styles.backButton} onPress={handleGoBack}>
                        <LinearGradient colors={['#06b6d4', '#0891b2']} style={styles.backButtonGradient}>
                            <Text style={styles.backButtonText}>Orqaga</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.videoContainer}>
                <TouchableOpacity
                    style={styles.videoWrapper}
                    activeOpacity={1}
                    onPress={handleVideoPress}
                >
                    <Video
                        ref={videoRef}
                        source={{ uri: videoSource }}
                        style={styles.video}
                        resizeMode={resizeMode}
                        shouldPlay={true}
                        isLooping={false}
                        onPlaybackStatusUpdate={handlePlaybackStatusUpdate}
                        useNativeControls={false}
                        isMuted={isMuted}
                        rate={playbackRate}
                    />

                    {/* Loading Overlay */}
                    {(isLoading || isBuffering) && (
                        <View style={styles.loadingOverlay}>
                            <ActivityIndicator size="large" color="#06b6d4" />
                            <Text style={styles.loadingText}>
                                {isLoading ? 'Video yuklanmoqda...' : 'Keshlanmoqda...'}
                            </Text>
                        </View>
                    )}

                    {/* Custom Controls */}
                    {showControls && (
                        <Animated.View style={[styles.controlsOverlay, { opacity: controlsOpacity }]}>
                            {/* Top Controls */}
                            <LinearGradient
                                colors={['rgba(0,0,0,0.8)', 'transparent']}
                                style={styles.topGradient}
                            >
                                <View style={styles.topControls}>
                                    <TouchableOpacity style={styles.controlButton} onPress={handleGoBack}>
                                        <Feather name="arrow-left" size={24} color="#fff" />
                                    </TouchableOpacity>

                                    <View style={styles.titleContainer}>
                                        <Text style={styles.videoTitle} numberOfLines={1}>
                                            {title || 'Video'}
                                        </Text>
                                        {!isMovie && episode && (
                                            <Text style={styles.episodeInfo}>
                                                {episode.season} fasl • {episode.episode} qism
                                            </Text>
                                        )}
                                    </View>

                                    <View style={styles.topRightControls}>
                                        <TouchableOpacity style={styles.controlButton} onPress={toggleResizeMode}>
                                            <MaterialIcons
                                                name={resizeMode === ResizeMode.CONTAIN ? "fullscreen" : "fullscreen-exit"}
                                                size={24}
                                                color="#fff"
                                            />
                                        </TouchableOpacity>

                                        <TouchableOpacity style={styles.controlButton} onPress={toggleMute}>
                                            <MaterialIcons
                                                name={isMuted ? "volume-off" : "volume-up"}
                                                size={24}
                                                color="#fff"
                                            />
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </LinearGradient>

                            {/* Center Controls */}
                            <View style={styles.centerControls}>
                                <TouchableOpacity style={styles.skipButton} onPress={skipBackward}>
                                    <View style={styles.skipButtonContent}>
                                        <MaterialIcons name="replay-10" size={32} color="#fff" />
                                    </View>
                                </TouchableOpacity>

                                <TouchableOpacity style={styles.playPauseButton} onPress={togglePlayPause}>
                                    <LinearGradient
                                        colors={['#06b6d4', '#0891b2']}
                                        style={styles.playButtonGradient}
                                    >
                                        <MaterialIcons
                                            name={status.isPlaying ? "pause" : "play-arrow"}
                                            size={40}
                                            color="#fff"
                                        />
                                    </LinearGradient>
                                </TouchableOpacity>

                                <TouchableOpacity style={styles.skipButton} onPress={skipForward}>
                                    <View style={styles.skipButtonContent}>
                                        <MaterialIcons name="forward-10" size={32} color="#fff" />
                                    </View>
                                </TouchableOpacity>
                            </View>

                            {/* Bottom Controls */}
                            <LinearGradient
                                colors={['transparent', 'rgba(0,0,0,0.8)']}
                                style={styles.bottomGradient}
                            >
                                <View style={styles.bottomControls}>
                                    {/* Progress Bar */}
                                    <View style={styles.progressContainer}>
                                        <Text style={styles.timeText}>{formatTime(currentTime)}</Text>

                                        <TouchableOpacity
                                            style={styles.progressBarContainer}
                                            onPress={handleProgressTouch}
                                            activeOpacity={0.8}
                                        >
                                            <View style={styles.progressBarBackground}>
                                                <View
                                                    style={[
                                                        styles.progressBarFill,
                                                        { width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }
                                                    ]}
                                                />
                                                <View style={[
                                                    styles.progressThumb,
                                                    { left: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }
                                                ]} />
                                            </View>
                                        </TouchableOpacity>

                                        <Text style={styles.timeText}>{formatTime(duration)}</Text>
                                    </View>

                                    {/* Playback Rate */}
                                    <View style={styles.playbackRateContainer}>
                                        {[0.5, 1.0, 1.25, 1.5, 2.0].map((rate) => (
                                            <TouchableOpacity
                                                key={rate}
                                                style={[styles.rateButton, playbackRate === rate && styles.activeRateButton]}
                                                onPress={() => changePlaybackRate(rate)}
                                            >
                                                <Text style={[styles.rateText, playbackRate === rate && styles.activeRateText]}>
                                                    {rate}x
                                                </Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </View>
                            </LinearGradient>
                        </Animated.View>
                    )}
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    videoContainer: {
        flex: 1,
    },
    videoWrapper: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    video: {
        width: '100%',
        height: '100%',
    },

    // Loading & Error States
    loadingOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.7)',
    },
    loadingText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
        marginTop: 12,
    },
    errorContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 32,
    },
    errorText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '600',
        textAlign: 'center',
        marginTop: 16,
    },
    backButton: {
        borderRadius: 25,
        overflow: 'hidden',
        marginTop: 24,
    },
    backButtonGradient: {
        paddingHorizontal: 24,
        paddingVertical: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    backButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
    },

    // Controls Overlay
    controlsOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'space-between',
    },

    // Top Controls
    topGradient: {
        paddingTop: 12,
        paddingBottom: 16,
    },
    topControls: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
    },
    controlButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        marginHorizontal: 4,
    },
    titleContainer: {
        flex: 1,
        marginHorizontal: 12,
    },
    videoTitle: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
    },
    episodeInfo: {
        color: '#d1d5db',
        fontSize: 12,
        fontWeight: '500',
        marginTop: 2,
    },
    topRightControls: {
        flexDirection: 'row',
    },

    // Center Controls
    centerControls: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 50,
    },
    skipButton: {
        width: 60,
        height: 60,
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
    },
    skipButtonContent: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    playPauseButton: {
        borderRadius: 35,
        overflow: 'hidden',
    },
    playButtonGradient: {
        width: 70,
        height: 70,
        justifyContent: 'center',
        alignItems: 'center',
    },

    // Bottom Controls
    bottomGradient: {
        paddingTop: 16,
        paddingBottom: 24,
    },
    bottomControls: {
        paddingHorizontal: 16,
    },
    progressContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 14,
    },
    timeText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '600',
        minWidth: 45,
        textAlign: 'center',
    },
    progressBarContainer: {
        flex: 1,
        marginHorizontal: 12,
        height: 18,
        justifyContent: 'center',
    },
    progressBarBackground: {
        height: 4,
        backgroundColor: 'rgba(255,255,255,0.3)',
        borderRadius: 2,
        position: 'relative',
    },
    progressBarFill: {
        height: '100%',
        backgroundColor: '#06b6d4',
        borderRadius: 2,
    },
    progressThumb: {
        position: 'absolute',
        top: -6,
        width: 14,
        height: 14,
        borderRadius: 7,
        backgroundColor: '#06b6d4',
        marginLeft: -7,
    },

    // Playback Rate Controls
    playbackRateContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 6,
    },
    rateButton: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 14,
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
    activeRateButton: {
        backgroundColor: '#06b6d4',
    },
    rateText: {
        color: '#fff',
        fontSize: 11,
        fontWeight: '600',
    },
    activeRateText: {
        color: '#fff',
    },
});