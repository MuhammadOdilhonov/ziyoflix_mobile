// VideoPlayerCustomScreen — bare RN (react-native-video)
import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Pressable,
  Animated, ActivityIndicator, Alert, StatusBar,
} from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import Video, { type VideoRef } from '../../components/video/CompatVideo';
import * as ScreenOrientation from 'expo-screen-orientation';
import Feather from '@expo/vector-icons/Feather';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { BaseUrlReels } from '../../services/apiService';
import { saveVideoProgress } from '../../services/apiProgress';
import { recordWatchedSeconds } from '../../utils/dailyProgress';
import { useLanguage } from '../../context/LanguageContext';

interface VideoItem {
  id: number | string;
  title?: string;
  hls_playlist_url?: string;
  file_url?: string;
  hls_url?: string;
}

interface PlayerStatus {
  isPlaying: boolean;
  positionMillis: number;
  durationMillis: number;
  isBuffering: boolean;
  isLoaded: boolean;
}

interface VideoPlayerParams {
  video?: VideoItem;
  onDone?: (id: number | string) => void;
}

export default function VideoPlayerCustomScreen() {
  const { t } = useLanguage();
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<Record<string, VideoPlayerParams>, string>>();
  const { video, onDone } = route.params || {};
  const videoRef = useRef<VideoRef>(null);

  const [status, setStatus] = useState<PlayerStatus>({
    isPlaying: true,
    positionMillis: 0,
    durationMillis: 1,
    isBuffering: false,
    isLoaded: false,
  });
  const [paused, setPaused] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const controlsOpacity = useRef(new Animated.Value(1)).current;
  const hideTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(true);
  const [maxWatchedPos, setMaxWatchedPos] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const lastTrackedSecRef = useRef(0);

  const videoSource = useMemo(() => {
    if (!video) return null;
    let url = video.hls_playlist_url || video.file_url || video.hls_url;
    if (!url) return null;
    if (!url.startsWith('http')) {
      url = url.startsWith('/') ? `${BaseUrlReels}${url}` : `${BaseUrlReels}/${url}`;
    }
    return {
      uri: url,
      headers: {
        Referer: 'https://ziyo-flix-service.uz/',
        Origin: 'https://ziyo-flix-service.uz',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video?.id]);

  useEffect(() => {
    lockLandscape();
    StatusBar.setHidden(true);
    return () => {
      lockPortrait();
      StatusBar.setHidden(false);
      clearHideTimeout();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lockLandscape = () => {
    try { ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE).catch(() => {}); } catch (e) { console.warn('Orientation lock error:', e); }
  };

  const lockPortrait = () => {
    try { ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {}); } catch (e) { console.warn('Orientation lock error:', e); }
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
        useNativeDriver: true,
      }).start(() => setControlsVisible(false));
    }, delay);
  };

  const showControls = () => {
    setControlsVisible(true);
    Animated.timing(controlsOpacity, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
    scheduleHideControls();
  };

  const handleProgress = (data: { currentTime: number }) => {
    const positionMillis = data.currentTime * 1000;
    setStatus((prev) => ({ ...prev, isLoaded: true, isPlaying: !paused, positionMillis }));
    if (!isReady) setIsReady(true);
    if (positionMillis > maxWatchedPos) setMaxWatchedPos(positionMillis);
    const wholeSec = Math.floor(data.currentTime);
    if (!paused && wholeSec - lastTrackedSecRef.current >= 5) {
      const delta = Math.min(10, wholeSec - lastTrackedSecRef.current);
      lastTrackedSecRef.current = wholeSec;
      recordWatchedSeconds(delta).catch(() => {});
    }
    if (!paused && controlsVisible && !hideTimeout.current) scheduleHideControls();
  };

  const handleEnd = async () => {
    try {
      const access = await AsyncStorage.getItem('access');
      if (video && access) {
        await saveVideoProgress(video.id, {
          last_position: status.durationMillis,
          seconds_watched: Math.floor(status.durationMillis / 1000),
          completed: true,
        }).catch(() => {});
        if (onDone) onDone(video.id);
      }
    } finally {
      navigation.goBack();
    }
  };

  const togglePlayPause = () => {
    setPaused((p) => !p);
    showControls();
  };

  const safeSeekToMillis = (targetMillis: number) => {
    if (!videoRef.current) return;
    const clamped = Math.max(0, Math.min(targetMillis, status.durationMillis));
    if (clamped > maxWatchedPos + 5000) {
      Alert.alert('Cheklov', "Darsni birinchi marta ko'rayotganingizda oldinga o'tkazib bo'lmaydi.");
      videoRef.current.seek(maxWatchedPos / 1000);
      showControls();
      return;
    }
    videoRef.current.seek(clamped / 1000);
    showControls();
  };

  const skip = (ms: number) => safeSeekToMillis(status.positionMillis + ms);

  const cycleRate = () => {
    const RATES = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0];
    const idx = RATES.indexOf(playbackRate);
    setPlaybackRate(RATES[(idx + 1) % RATES.length]);
    showControls();
  };

  const toggleMute = () => {
    setIsMuted((m) => !m);
    showControls();
  };

  const toggleFullscreen = () => {
    if (isFullscreen) lockPortrait(); else lockLandscape();
    setIsFullscreen((f) => !f);
    showControls();
  };

  const fmtTime = (millis: number): string => {
    if (!millis || millis < 0) return '0:00';
    const s = Math.floor(millis / 1000);
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${String(sec).padStart(2, '0')}`;
  };

  if (!videoSource) {
    return (
      <View style={styles.center}>
        <Text style={styles.errText}>{t('player.notFound', "Video ma'lumotlari topilmadi")}</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backTxt}>{t('common.back')}</Text>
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
          resizeMode="contain"
          paused={paused}
          rate={playbackRate}
          muted={isMuted}
          controls={false}
          onLoad={(data) => {
            setStatus((prev) => ({ ...prev, isLoaded: true, durationMillis: (data.duration || 1) * 1000 }));
            setIsReady(true);
          }}
          onProgress={handleProgress}
          onBuffer={({ isBuffering }) => setStatus((prev) => ({ ...prev, isBuffering }))}
          onEnd={handleEnd}
          onError={(error) => console.log('Video Error Detail:', error)}
        />
      </View>

      {(!isReady || (status.isLoaded && status.isBuffering)) && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#06b6d4" />
          <Text style={styles.loadingText}>
            {!isReady ? t('player.loading', 'Video yuklanmoqda...') : t('common.loading')}
          </Text>
        </View>
      )}

      {controlsVisible && (
        <Animated.View style={[styles.controlsOverlay, { opacity: controlsOpacity }]}>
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

          <View style={styles.centerControls}>
            <TouchableOpacity onPress={() => skip(-10000)} style={styles.centerBtn}>
              <MaterialIcons name="replay-10" size={38} color="#fff" />
            </TouchableOpacity>

            <TouchableOpacity onPress={togglePlayPause} style={styles.playBtn}>
              <LinearGradient colors={['#06b6d4', '#0891b2']} style={styles.playGradient}>
                <MaterialIcons name={paused ? 'play-arrow' : 'pause'} size={48} color="#fff" />
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => skip(10000)} style={styles.centerBtn}>
              <MaterialIcons name="forward-10" size={38} color="#fff" />
            </TouchableOpacity>
          </View>

          <LinearGradient colors={['transparent', 'rgba(0,0,0,0.8)']} style={styles.bottomBar}>
            <View style={styles.bottomRow}>
              <Text style={styles.time}>{fmtTime(status.positionMillis)}</Text>
              <View style={styles.progressContainer}>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${(status.positionMillis / status.durationMillis) * 100}%` },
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
  container: { flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' },
  videoWrapper: { width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' },
  video: { width: '100%', height: '100%' },
  controlsOverlay: { ...StyleSheet.absoluteFill, justifyContent: 'space-between', zIndex: 10 },
  topBar: {
    paddingTop: 30, paddingHorizontal: 20, paddingBottom: 20,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  iconBtn: { padding: 10, backgroundColor: 'rgba(0,0,0,0.4)', borderRadius: 30 },
  title: {
    color: '#fff', fontSize: 18, fontWeight: 'bold', flex: 1, textAlign: 'center', marginHorizontal: 16,
    textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3,
  },
  centerControls: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 40 },
  centerBtn: { padding: 15, backgroundColor: 'rgba(0,0,0,0.4)', borderRadius: 50 },
  playBtn: { shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 10, elevation: 8 },
  playGradient: { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center' },
  bottomBar: { paddingHorizontal: 20, paddingBottom: 35, paddingTop: 20 },
  bottomRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  time: { color: '#fff', fontSize: 14, fontWeight: '600', width: 45 },
  progressContainer: { flex: 1, height: 10, justifyContent: 'center' },
  progressTrack: { height: 6, backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#06b6d4', borderRadius: 3 },
  extraControls: { flexDirection: 'row', justifyContent: 'center', gap: 30, marginTop: 15 },
  smallBtn: {
    paddingVertical: 8, paddingHorizontal: 15, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 20,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minWidth: 60,
  },
  rateText: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
  loadingOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', zIndex: 5 },
  loadingText: { color: '#fff', marginTop: 15, fontSize: 15, fontWeight: '500' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000' },
  errText: { color: '#fff', fontSize: 18, marginBottom: 25 },
  backBtn: { paddingVertical: 12, paddingHorizontal: 25, backgroundColor: '#06b6d4', borderRadius: 10 },
  backTxt: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});
