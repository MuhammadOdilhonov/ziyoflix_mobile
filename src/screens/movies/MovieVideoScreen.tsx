import React, { useEffect, useState, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Dimensions,
    StatusBar,
    Alert,
    ActivityIndicator,
    Animated,
    type GestureResponderEvent,
} from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import Feather from '@expo/vector-icons/Feather';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import Video, { type VideoRef } from '../../components/video/CompatVideo';
import * as ScreenOrientation from 'expo-screen-orientation';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';
import { BaseUrlReels } from '../../services/apiService';

type ResizeMode = 'contain' | 'cover';

interface MovieVideoParams {
    title?: string;
    videoUrl?: string;
    isMovie?: boolean;
    episode?: { season?: number | string; episode?: number | string };
    movieData?: unknown;
}

export default function MovieVideoScreen() {
    useTheme();
    const navigation = useNavigation<any>();
    const route = useRoute<RouteProp<Record<string, MovieVideoParams>, string>>();
    const { title, videoUrl, isMovie, episode } = route.params || {};

    const videoRef = useRef<VideoRef>(null);
    const [isPlaying, setIsPlaying] = useState(true);
    const [isLoading, setIsLoading] = useState(true);
    const [showControls, setShowControls] = useState(true);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [isBuffering, setIsBuffering] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [playbackRate, setPlaybackRate] = useState(1.0);
    const [resizeMode, setResizeMode] = useState<ResizeMode>('contain');
    const [screenDimensions, setScreenDimensions] = useState(Dimensions.get('window'));

    const controlsTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const controlsOpacity = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        try {
            ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE).catch(() => {});
            StatusBar.setHidden(true);
        } catch (error) {
            console.error('Screen orientation error:', error);
        }

        const dimensionListener = Dimensions.addEventListener('change', ({ window }) => {
            setScreenDimensions(window);
        });

        return () => {
            dimensionListener?.remove();
            StatusBar.setHidden(false);
            try {
                ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
            } catch (err) {
                console.error('Reset orientation error:', err);
            }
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
        // eslint-disable-next-line react-hooks/exhaustive-deps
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

    const getVideoUrl = (): string | null => {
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
        return `${baseUrl}/${cleanUrl}`;
    };

    const togglePlayPause = () => setIsPlaying((p) => !p);

    const seekTo = (position: number) => {
        if (videoRef.current && duration > 0) {
            const seekTime = (position / 100) * duration;
            videoRef.current.seek(seekTime);
        }
    };

    const skipForward = () => {
        if (videoRef.current && duration > 0) {
            videoRef.current.seek(Math.min(currentTime + 10, duration));
        }
    };

    const skipBackward = () => {
        if (videoRef.current) {
            videoRef.current.seek(Math.max(currentTime - 10, 0));
        }
    };

    const toggleMute = () => setIsMuted((m) => !m);

    const changePlaybackRate = (rate: number) => setPlaybackRate(rate);

    const toggleResizeMode = () => {
        setResizeMode((m) => (m === 'contain' ? 'cover' : 'contain'));
    };

    const formatTime = (timeInSeconds: number): string => {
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

    const handleGoBack = () => {
        try {
            ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
        } catch (error) {
            console.error('Go back error:', error);
        }
        navigation.goBack();
    };

    const handleProgressTouch = (evt: GestureResponderEvent) => {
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
                        paused={!isPlaying}
                        repeat={false}
                        controls={false}
                        muted={isMuted}
                        rate={playbackRate}
                        onLoad={(data) => {
                            setIsLoading(false);
                            setDuration(data.duration);
                        }}
                        onProgress={(data) => {
                            setCurrentTime(data.currentTime);
                        }}
                        onBuffer={({ isBuffering: buffering }) => setIsBuffering(buffering)}
                        onError={(e) => {
                            console.error('Video playback error:', e);
                            Alert.alert('Xatolik', "Video o'ynatishda xatolik yuz berdi");
                        }}
                    />

                    {(isLoading || isBuffering) && (
                        <View style={styles.loadingOverlay}>
                            <ActivityIndicator size="large" color="#06b6d4" />
                            <Text style={styles.loadingText}>
                                {isLoading ? 'Video yuklanmoqda...' : 'Keshlanmoqda...'}
                            </Text>
                        </View>
                    )}

                    {showControls && (
                        <Animated.View style={[styles.controlsOverlay, { opacity: controlsOpacity }]}>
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
                                                name={resizeMode === 'contain' ? 'fullscreen' : 'fullscreen-exit'}
                                                size={24}
                                                color="#fff"
                                            />
                                        </TouchableOpacity>

                                        <TouchableOpacity style={styles.controlButton} onPress={toggleMute}>
                                            <MaterialIcons
                                                name={isMuted ? 'volume-off' : 'volume-up'}
                                                size={24}
                                                color="#fff"
                                            />
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </LinearGradient>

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
                                            name={isPlaying ? 'pause' : 'play-arrow'}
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

                            <LinearGradient
                                colors={['transparent', 'rgba(0,0,0,0.8)']}
                                style={styles.bottomGradient}
                            >
                                <View style={styles.bottomControls}>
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
                                                        { width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` },
                                                    ]}
                                                />
                                                <View style={[
                                                    styles.progressThumb,
                                                    { left: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` },
                                                ]} />
                                            </View>
                                        </TouchableOpacity>

                                        <Text style={styles.timeText}>{formatTime(duration)}</Text>
                                    </View>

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
    container: { flex: 1, backgroundColor: '#000' },
    videoContainer: { flex: 1 },
    videoWrapper: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    video: { width: '100%', height: '100%' },
    loadingOverlay: {
        position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
        justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.7)',
    },
    loadingText: { color: '#fff', fontSize: 16, fontWeight: '600', marginTop: 12 },
    errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 },
    errorText: { color: '#fff', fontSize: 18, fontWeight: '600', textAlign: 'center', marginTop: 16 },
    backButton: { borderRadius: 25, overflow: 'hidden', marginTop: 24 },
    backButtonGradient: { paddingHorizontal: 24, paddingVertical: 12, justifyContent: 'center', alignItems: 'center' },
    backButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
    controlsOverlay: {
        position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'space-between',
    },
    topGradient: { paddingTop: 12, paddingBottom: 16 },
    topControls: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
    controlButton: {
        width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center', alignItems: 'center', marginHorizontal: 4,
    },
    titleContainer: { flex: 1, marginHorizontal: 12 },
    videoTitle: { color: '#fff', fontSize: 16, fontWeight: '700' },
    episodeInfo: { color: '#d1d5db', fontSize: 12, fontWeight: '500', marginTop: 2 },
    topRightControls: { flexDirection: 'row' },
    centerControls: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 50 },
    skipButton: { width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center' },
    skipButtonContent: {
        width: 60, height: 60, borderRadius: 30, backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center', alignItems: 'center',
    },
    playPauseButton: { borderRadius: 35, overflow: 'hidden' },
    playButtonGradient: { width: 70, height: 70, justifyContent: 'center', alignItems: 'center' },
    bottomGradient: { paddingTop: 16, paddingBottom: 24 },
    bottomControls: { paddingHorizontal: 16 },
    progressContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
    timeText: { color: '#fff', fontSize: 12, fontWeight: '600', minWidth: 45, textAlign: 'center' },
    progressBarContainer: { flex: 1, marginHorizontal: 12, height: 18, justifyContent: 'center' },
    progressBarBackground: { height: 4, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 2, position: 'relative' },
    progressBarFill: { height: '100%', backgroundColor: '#06b6d4', borderRadius: 2 },
    progressThumb: {
        position: 'absolute', top: -6, width: 14, height: 14, borderRadius: 7,
        backgroundColor: '#06b6d4', marginLeft: -7,
    },
    playbackRateContainer: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
    rateButton: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.2)' },
    activeRateButton: { backgroundColor: '#06b6d4' },
    rateText: { color: '#fff', fontSize: 11, fontWeight: '600' },
    activeRateText: { color: '#fff' },
});
