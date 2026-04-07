// VideoPlayerCustomScreen.js
import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Pressable,
  Dimensions, Animated, ActivityIndicator, Alert, StatusBar
} from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import * as ScreenOrientation from 'expo-screen-orientation';
import { Feather, MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BaseUrlReels } from '../../services/apiService';
import { useTheme } from '../../context/ThemeContext';
import { saveVideoProgress } from '../../services/apiProgress';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

export default function VideoPlayerCustomScreen({ route, navigation }) {
  const { theme } = useTheme?.() || { theme: { background: '#000', text: '#fff' } };
  const { video, onDone } = route.params || {};
  const videoRef = useRef(null);

  const [status, setStatus] = useState({
    isPlaying: true,
    positionMillis: 0,
    durationMillis: 1,
    isBuffering: false,
    isLoaded: false
  });
  const [controlsVisible, setControlsVisible] = useState(true);
  const controlsOpacity = useRef(new Animated.Value(1)).current;
  const hideTimeout = useRef(null);

  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(true);
  const [maxWatchedPos, setMaxWatchedPos] = useState(0);
  const [isReady, setIsReady] = useState(false);

  // 1. Build Video Source exactly like Reels
  const videoSource = useMemo(() => {
    if (!video) return null;
    let url = video.hls_playlist_url || video.file_url || video.hls_url;

    if (!url) return null;

    // Ensure absolute URL if needed
    if (!url.startsWith('http')) {
      url = url.startsWith('/') ? `${BaseUrlReels}${url}` : `${BaseUrlReels}/${url}`;
    }

    console.log('Video Player Source URI:', url);

    return {
      uri: url,
      // Reels headers - CRITICAL for HLS working on certain servers
      headers: {
        'Referer': 'https://ziyo-flix-service.uz/',
        'Origin': 'https://ziyo-flix-service.uz',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    };
  }, [video?.id]);

  // Orientatsiya boshqaruvi
  useEffect(() => {
    lockLandscape();
    StatusBar.setHidden(true);
    return () => {
      lockPortrait();
      StatusBar.setHidden(false);
      clearHideTimeout();
    };
  }, []);

  const lockLandscape = async () => {
    try {
      await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
    } catch (e) {
      console.warn('Orientation lock error:', e);
    }
  };

  const lockPortrait = async () => {
    try {
      await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
    } catch (e) {
      console.warn('Orientation lock error:', e);
    }
  };

  const clearHideTimeout = () => {
    if (hideTimeout.current) {
      clearTimeout(hideTimeout.current);
      hideTimeout.current = null;
    }
  };

  const scheduleHideControls = (delay = 3500) => {
    clearHideTimeout();
    hideTimeout.current = setTimeout(() => {
      Animated.timing(controlsOpacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true
      }).start(() => setControlsVisible(false));
    }, delay);
  };

  const showControls = () => {
    setControlsVisible(true);
    Animated.timing(controlsOpacity, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true
    }).start();
    scheduleHideControls();
  };

  const onPlaybackStatusUpdate = async (playbackStatus) => {
    if (!playbackStatus.isLoaded) {
      if (playbackStatus.error) {
        console.error(`Video Error: ${playbackStatus.error}`);
      }
      setStatus(prev => ({ ...prev, isLoaded: false, isBuffering: playbackStatus.isBuffering }));
      return;
    }

    const s = {
      isLoaded: true,
      isPlaying: playbackStatus.isPlaying,
      positionMillis: playbackStatus.positionMillis,
      durationMillis: playbackStatus.durationMillis || 1,
      isBuffering: playbackStatus.isBuffering,
      didJustFinish: playbackStatus.didJustFinish
    };

    setStatus(s);
    if (!isReady && playbackStatus.isLoaded) setIsReady(true);

    if (s.positionMillis > maxWatchedPos) setMaxWatchedPos(s.positionMillis);

    // Auto-hide controls if playing
    if (s.isPlaying && controlsVisible && !hideTimeout.current) {
      scheduleHideControls();
    }

    if (s.didJustFinish) {
      try {
        await saveVideoProgress(video.id, {
          last_position: s.durationMillis,
          seconds_watched: Math.floor(s.durationMillis / 1000),
          completed: true
        });
        if (onDone) onDone(video.id);
        navigation.goBack();
      } catch (err) {
        navigation.goBack();
      }
    }
  };

  const togglePlayPause = async () => {
    if (!videoRef.current) return;
    if (status.isPlaying) {
      await videoRef.current.pauseAsync();
    } else {
      await videoRef.current.playAsync();
    }
    showControls();
  };

  const safeSeekToMillis = async (targetMillis) => {
    if (!videoRef.current) return;
    const clamped = Math.max(0, Math.min(targetMillis, status.durationMillis));

    // Prevent skipping ahead more than 5 seconds beyond maxWatchedPos
    if (clamped > maxWatchedPos + 5000) {
      Alert.alert('Cheklov', "Darsni birinchi marta ko‘rayotganingizda oldinga o‘tkazib bo‘lmaydi.");
      await videoRef.current.setPositionAsync(maxWatchedPos);
      showControls();
      return;
    }

    await videoRef.current.setPositionAsync(clamped);
    showControls();
  };

  const skip = (ms) => safeSeekToMillis(status.positionMillis + ms);

  const cycleRate = async () => {
    const RATES = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0];
    const idx = RATES.indexOf(playbackRate);
    const next = RATES[(idx + 1) % RATES.length];
    setPlaybackRate(next);
    await videoRef.current?.setRateAsync(next, true);
    showControls();
  };

  const toggleMute = async () => {
    const next = !isMuted;
    setIsMuted(next);
    await videoRef.current?.setIsMutedAsync(next);
    showControls();
  };

  const toggleFullscreen = async () => {
    if (isFullscreen) {
      await lockPortrait();
    } else {
      await lockLandscape();
    }
    setIsFullscreen(!isFullscreen);
    showControls();
  };

  const fmtTime = (millis) => {
    if (!millis || millis < 0) return '0:00';
    const s = Math.floor(millis / 1000);
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${String(sec).padStart(2, '0')}`;
  };

  if (!videoSource) {
    return (
      <View style={styles.center}>
        <Text style={styles.errText}>Video ma'lumotlari topilmadi</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backTxt}>Orqaga</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <Pressable style={styles.container} onPress={showControls}>
      <View style={styles.videoWrapper}>
        <Video
          ref={videoRef}
          source={videoSource}
          style={styles.video}
          resizeMode={ResizeMode.CONTAIN}
          shouldPlay={true}
          onPlaybackStatusUpdate={onPlaybackStatusUpdate}
          onError={(error) => console.log('Video Error Detail:', error)}
          rate={playbackRate}
          isMuted={isMuted}
          useNativeControls={false}
        />
      </View>

      {/* Loading & Buffering Indicator */}
      {(!isReady || (status.isLoaded && status.isBuffering)) && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#06b6d4" />
          <Text style={styles.loadingText}>
            {!isReady ? 'Video yuklanmoqda...' : 'Keshlanmoqda...'}
          </Text>
        </View>
      )}

      {/* Custom Controls */}
      {controlsVisible && (
        <Animated.View style={[styles.controlsOverlay, { opacity: controlsOpacity }]}>
          {/* Top Bar */}
          <LinearGradient colors={['rgba(0,0,0,0.8)', 'transparent']} style={styles.topBar}>
            <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
              <Feather name="arrow-left" size={24} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.title} numberOfLines={1}>
              {video?.title || 'Video darslik'}
            </Text>
            <TouchableOpacity style={styles.iconBtn} onPress={toggleFullscreen}>
              <MaterialIcons
                name={isFullscreen ? 'fullscreen-exit' : 'fullscreen'}
                size={24}
                color="#fff"
              />
            </TouchableOpacity>
          </LinearGradient>

          {/* Center Controls */}
          <View style={styles.centerControls}>
            <TouchableOpacity onPress={() => skip(-10000)} style={styles.centerBtn}>
              <MaterialIcons name="replay-10" size={38} color="#fff" />
            </TouchableOpacity>

            <TouchableOpacity onPress={togglePlayPause} style={styles.playBtn}>
              <LinearGradient colors={['#06b6d4', '#0891b2']} style={styles.playGradient}>
                <MaterialIcons name={status.isPlaying ? 'pause' : 'play-arrow'} size={48} color="#fff" />
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => skip(10000)} style={styles.centerBtn}>
              <MaterialIcons name="forward-10" size={38} color="#fff" />
            </TouchableOpacity>
          </View>

          {/* Bottom Bar */}
          <LinearGradient colors={['transparent', 'rgba(0,0,0,0.8)']} style={styles.bottomBar}>
            <View style={styles.bottomRow}>
              <Text style={styles.time}>{fmtTime(status.positionMillis)}</Text>
              <View style={styles.progressContainer}>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${(status.positionMillis / status.durationMillis) * 100}%` }
                    ]}
                  />
                </View>
              </View>
              <Text style={styles.time}>{fmtTime(status.durationMillis)}</Text>
            </View>

            <View style={styles.extraControls}>
              <TouchableOpacity onPress={toggleMute} style={styles.smallBtn}>
                <MaterialIcons name={isMuted ? 'volume-off' : 'volume-up'} size={24} color="#fff" />
              </TouchableOpacity>

              <TouchableOpacity onPress={cycleRate} style={styles.smallBtn}>
                <Text style={styles.rateText}>{playbackRate}x</Text>
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </Animated.View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoWrapper: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  controlsOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
    zIndex: 10,
  },
  topBar: {
    paddingTop: 30,
    paddingHorizontal: 20,
    paddingBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconBtn: {
    padding: 10,
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderRadius: 30,
  },
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 16,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  centerControls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 40,
  },
  centerBtn: {
    padding: 15,
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderRadius: 50,
  },
  playBtn: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
  playGradient: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingBottom: 35,
    paddingTop: 20,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  time: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    width: 45,
  },
  progressContainer: {
    flex: 1,
    height: 10,
    justifyContent: 'center',
  },
  progressTrack: {
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#06b6d4',
    borderRadius: 3,
  },
  extraControls: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 30,
    marginTop: 15,
  },
  smallBtn: {
    paddingVertical: 8,
    paddingHorizontal: 15,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 60,
  },
  rateText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 5,
  },
  loadingText: {
    color: '#fff',
    marginTop: 15,
    fontSize: 15,
    fontWeight: '500',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  errText: {
    color: '#fff',
    fontSize: 18,
    marginBottom: 25,
  },
  backBtn: {
    paddingVertical: 12,
    paddingHorizontal: 25,
    backgroundColor: '#06b6d4',
    borderRadius: 10,
  },
  backTxt: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
});