// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  FlatList,
  TouchableOpacity,
  Image,
  StatusBar,
  ActivityIndicator,
  Alert,
  Animated,
  useWindowDimensions,
  Pressable,
  Linking,
  Modal,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import Video from '../../components/video/CompatVideo';
import { useTheme } from '../../context/ThemeContext';
import { getRandomFeed, buildHlsUrl, toggleLikeReel, toggleSaveReel } from '../../services/apiReels';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import CommentsScreen from './CommentsScreen';
import { checkLogin, checkLoginAlert } from '../../utils/authUtils';
import { recordWatchedSeconds } from '../../utils/dailyProgress';

// --- ReelItem Component ---
const ReelItem = React.memo(({
  item,
  index,
  currentIndex,
  isPlayingGlobal,
  isMuted,
  toggleMute,
  handleDoubleTap,
  showControls,
  showLikeAnimation,
  likeAnimationValue,
  channelInfo,
  expandedCaptions,
  toggleCaption,
  truncateText,
  handleFollow,
  handleLike,
  handleSave,
  openComments,
  width,
  height,
  styles,
  onVideoLoad
}) => {
  const navigation = useNavigation();
  const [videoResizeMode, setVideoResizeMode] = useState('cover');
  const [durationSec, setDurationSec] = useState(0);
  const [videoReady, setVideoReady] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [showAdButton, setShowAdButton] = useState(false);
  const adAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(adAnim, {
      toValue: showAdButton ? 1 : 0,
      useNativeDriver: false,
      tension: 50,
      friction: 9
    }).start();
  }, [showAdButton]);

  const userAvatar = item.user?.avatar || channelInfo?.avatar || 'https://via.placeholder.com/32';
  const userName = item.user?.username || channelInfo?.name || 'Unknown';
  const userHandle = item.user?.username || channelInfo?.slug || 'unknown';
  const videoUrl = buildHlsUrl(item.hls_url || '');
  const posterUrl = buildHlsUrl(item.poster || '');
  const videoRef = useRef(null);
  const isActive = index === currentIndex;

  // Active reel only plays when it is the current item and global playback is on
  const shouldPlayThis = isActive && isPlayingGlobal;

  const onPlaybackStatusUpdate = useCallback((status) => {
    {
      const timeSec = status.currentTime || 0;

      if (item.reel_type && item.reel_type !== 'none') {
        if (durationSec > 0) {
          if (durationSec <= 5) {
            if (timeSec >= 2) setShowAdButton(true);
            else setShowAdButton(false);
          } else {
            if (timeSec >= 4) setShowAdButton(true);
            else setShowAdButton(false);
          }
        }
      } else {
        setShowAdButton(false);
      }
    }
  }, [item.reel_type, durationSec]);

  const handleAdPress = () => {
    let slug = item.reel_type_id_or_slug;
    const type = item.reel_type;
    if (!slug) return;

    // Helper to extract slug from common formats
    const getSlug = (val) => {
      if (typeof val !== 'string') return val;
      if (val.includes('/')) {
        const parts = val.split('/');
        return parts.filter(p => !!p).pop();
      }
      return val;
    };

    const isUrl = slug.startsWith('http') || slug.includes('://');

    // NEW LOGIC: If it's a full link, always open in WebBrowser as requested
    if (isUrl) {
      Linking.openURL(slug).catch((e) => console.warn('openURL error:', e));
      return;
    }

    // Otherwise, handle as internal slug
    switch (type) {
      case 'course':
        navigation.navigate('CourseDetail', { courseSlug: slug });
        break;
      case 'channel':
        navigation.navigate('ChannelProfile', { channelSlug: slug });
        break;
      case 'podcast':
        navigation.navigate('PodcastDetail', { slug });
        break;
      case 'movie':
        navigation.navigate('MainTabs', { screen: 'Podcasts' });
        break;
      case 'course_video':
        navigation.navigate('CourseDetail', { courseSlug: slug });
        break;
      default:
        // Even if type is missing, if it looks like a domain, try to open it
        if (slug.includes('.')) {
          Linking.openURL(`https://${slug}`).catch((e) => console.warn('openURL error:', e));
        }
        break;
    }
  };

  const getAdButtonText = () => {
    switch (item.reel_type) {
      case 'course': return "Kursni ko'rish";
      case 'channel': return "Kanalga o'tish";
      case 'podcast': return "Podkastni ko'rish";
      case 'movie': return "Podkastga o'tish";
      case 'course_video': return "Darsni ko'rish";
      default: return "Batafsil";
    }
  };

  if (!videoUrl) {
    return (
      <View style={styles.reelContainer}>
        <View style={styles.emptyVideoContainer}>
          <Ionicons name="videocam-off-outline" size={64} color="#666" />
          <Text style={styles.emptyVideoText}>Video topilmadi</Text>
          <Text style={styles.emptyVideotext}>Bu reel uchun video mavjud emas</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.reelContainer}>
      {!!posterUrl && !videoReady && (
        <Image source={{ uri: posterUrl }} style={styles.posterBg} resizeMode="cover" />
      )}
      <Video
        ref={videoRef}
        source={videoUrl}
        onLoad={(data) => {
          setDurationSec(data.duration || 0);
          setVideoReady(true);
          setVideoError(false);
        }}
        onReadyForDisplay={() => {
          setVideoReady(true);
          setVideoError(false);
        }}
        onProgress={onPlaybackStatusUpdate}
        style={styles.backgroundVideo}
        resizeMode={videoResizeMode}
        paused={!shouldPlayThis}
        repeat={true}
        muted={isMuted}
        controls={false}
        onError={(error) => {
          console.warn('Reels video error:', videoUrl, error);
          setVideoError(true);
        }}
      />
      {isActive && !videoReady && !videoError && (
        <View style={styles.bufferingCenter} pointerEvents="none">
          <ActivityIndicator size="large" color="#10b981" />
        </View>
      )}
      {videoError && (
        <View style={styles.bufferingCenter} pointerEvents="none">
          <Ionicons name="videocam-off-outline" size={44} color="#cbd5e1" />
          <Text style={{ color: '#cbd5e1', marginTop: 8, fontSize: 13 }}>Video yuklanmadi</Text>
        </View>
      )}

      {/* Like Animation */}
      {showLikeAnimation[item.id] && (
        <Animated.View
          style={[
            styles.likeAnimationContainer,
            {
              opacity: likeAnimationValue,
              transform: [
                {
                  scale: likeAnimationValue.interpolate({
                    inputRange: [0, 0.5, 1],
                    outputRange: [0.3, 1.2, 1],
                  }),
                },
              ],
            },
          ]}
        >
          <Ionicons name="heart" size={80} color="#ff3040" />
        </Animated.View>
      )}

      {/* Bottom Content */}
      <View style={styles.bottomContent} pointerEvents="box-none">
        <View style={styles.leftContent}>
          <View style={styles.userInfo}>
            <Image
              source={{ uri: buildHlsUrl(userAvatar) }}
              style={styles.avatar}
            />
            <View style={styles.userInfoTexts}>
              <Text style={styles.username}>{userName}</Text>
              <Text style={styles.username}>@{userHandle}</Text>
            </View>
            <TouchableOpacity
              onPress={() => handleFollow(item)}
              style={styles.followButton}
            >
              <Text style={styles.followButtonText}>Follow</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.title} numberOfLines={2}>
            {item.title}
          </Text>

          {item.caption && (
            <View style={styles.captionContainer}>
              <Text style={styles.caption}>
                {expandedCaptions[item.id]
                  ? item.caption
                  : truncateText(item.caption, 30)
                }
                {!expandedCaptions[item.id] && item.caption.length > 30 && (
                  <Text style={styles.ellipsis}>...</Text>
                )}
              </Text>
              {item.caption.length > 30 && (
                <TouchableOpacity
                  onPress={() => toggleCaption(item.id)}
                  style={styles.moreButton}
                >
                  <Text style={styles.moreText}>
                    {expandedCaptions[item.id] ? 'kamroq' : 'ko\'proq'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Ad Action Button - Integrated in flow */}
          <Animated.View
            style={[
              styles.adActionContainer,
              {
                height: adAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 50]
                }),
                marginTop: adAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 10]
                }),
                opacity: adAnim,
                transform: [{
                  translateY: adAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [20, 0]
                  })
                }]
              }
            ]}
          >
            <TouchableOpacity
              onPress={handleAdPress}
              activeOpacity={0.8}
              style={styles.adActionTouchable}
            >
              <View style={styles.adActionContent}>
                <Text style={styles.adActionText}>{getAdButtonText()}</Text>
                <Ionicons name="chevron-forward" size={14} color="#fff" />
              </View>
            </TouchableOpacity>
          </Animated.View>
        </View>

        <View style={styles.rightActions}>
          <TouchableOpacity
            onPress={() => handleLike(item)}
            style={styles.actionButton}
          >
            {item.liked ? (
              <Ionicons name="heart" size={28} color="#ff3040" />
            ) : (
              <Ionicons name="heart-outline" size={28} color="#fff" />
            )}
            <Text style={styles.actionCount}>{item.likes_count || 0}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => openComments(item)}
          >
            <Ionicons name="chatbubble-outline" size={28} color="#fff" />
            <Text style={styles.actionCount}>{item.comments_count || 0}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleSave(item)}
          >
            {item.saved ? (
              <Ionicons name="bookmark" size={28} color="#FFD700" />
            ) : (
              <Ionicons name="bookmark-outline" size={28} color="#fff" />
            )}
            <Text style={styles.actionCount}>{item.saves_count || 0}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton}>
            <Ionicons name="ellipsis-horizontal" size={28} color="#fff" />
          </TouchableOpacity>

          <View style={styles.musicIcon}>
            <Image
              source={{ uri: buildHlsUrl(userAvatar) }}
              style={styles.musicAvatar}
            />
          </View>
        </View>
      </View>



      {/* Play/Pause Overlay - Placed last but interactive to capture touches globally */}
      <Pressable
        style={styles.playPauseOverlay}
        onPress={() => handleDoubleTap(item)}
      >
        {showControls && (
          <View style={styles.controlsContainer}>
            <TouchableOpacity
              style={styles.muteButton}
              onPress={(e) => {
                e.stopPropagation();
                toggleMute();
              }}
              activeOpacity={0.7}
            >
              <Ionicons
                name={isMuted ? "volume-mute" : "volume-high"}
                size={24}
                color="#fff"
              />
            </TouchableOpacity>

            <View style={styles.playPauseIcon}>
              <Ionicons
                name={!isPlayingGlobal ? "play" : "pause"}
                size={60}
                color="#fff"
              />
            </View>
          </View>
        )}
      </Pressable>
    </View >
  );
});

// --- Main ReelsScreen Component ---
function ReelsScreen({ route }) {
  const { theme } = useTheme();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  const { reelId, channelReels, startIndex, fromChannel, channelInfo } = route?.params || {};

  const win = useWindowDimensions();
  const [layoutHeight, setLayoutHeight] = useState(win.height);
  const [layoutWidth, setLayoutWidth] = useState(win.width);
  const [listReady, setListReady] = useState(true);

  const onLayout = useCallback((event) => {
    const { height, width } = event.nativeEvent.layout;
    if (height > 0 && width > 0) {
      setLayoutHeight(height);
      setLayoutWidth(width);
      setListReady(true);
    }
  }, []);

  // Use the measured layout height for precise snapping
  const adjustedHeight = layoutHeight;

  const styles = useMemo(() => {
    if (layoutHeight > 0 && layoutWidth > 0) {
      return createStyles(layoutWidth, layoutHeight);
    }
    return createStyles(Dimensions.get('window').width, Dimensions.get('window').height);
  }, [layoutWidth, layoutHeight]);
  const [reels, setReels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [seed, setSeed] = useState(null);
  const [nextUrl, setNextUrl] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [currentReel, setCurrentReel] = useState(null);
  const [isPlayingGlobal, setIsPlayingGlobal] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [expandedCaptions, setExpandedCaptions] = useState({});
  const likeAnimationValue = useRef(new Animated.Value(0)).current;
  const tapRef = useRef({ lastTap: 0, timer: null });
  const [showLikeAnimation, setShowLikeAnimation] = useState({}); // State to manage like animation visibility for each reel

  const flatListRef = useRef(null);
  const commentsY = useRef(new Animated.Value(adjustedHeight)).current;
  const controlsTimer = useRef(null);
  const currentIndexRef = useRef(currentIndex);
  const viewedCount = useRef(0);
  const lastReelsTabTap = useRef(0); // For double tap on tab bar

  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  useEffect(() => {
    if (channelReels && channelReels.length > 0) {
      setReels(channelReels);
      setCurrentIndex(startIndex || 0);
      setLoading(false);
    } else {
      loadReels();
    }
  }, []);

  useEffect(() => {
    if (channelReels && channelReels.length > 0 && startIndex !== undefined) {
      setTimeout(() => {
        try {
          if (flatListRef.current) {
            flatListRef.current.scrollToIndex({
              index: startIndex,
              animated: false,
            });
          }
        } catch (e) { }
      }, 500);
    }
  }, [channelReels, startIndex]);

  useFocusEffect(
    useCallback(() => {
      setIsPlayingGlobal(true);
      return () => setIsPlayingGlobal(false);
    }, [])
  );

  useEffect(() => {
    if (!isPlayingGlobal) return;
    const timer = setInterval(() => {
      recordWatchedSeconds(10).catch(() => {});
    }, 10000);
    return () => clearInterval(timer);
  }, [isPlayingGlobal]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('blur', () => {
      setIsPlayingGlobal(false);
    });
    return unsubscribe;
  }, [navigation]);

  const loadReels = async (isRefresh = false, isLoadMore = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else if (isLoadMore) {
      if (loadingMore || !nextUrl) return;
      setLoadingMore(true);
    }

    try {
      const response = await getRandomFeed({
        page: isLoadMore ? undefined : 1,
        seed: isRefresh ? null : seed,
        next: isLoadMore ? nextUrl : null,
        useCache: !isRefresh && !isLoadMore
      });

      const list = Array.isArray(response?.results) ? response.results : [];
      if (isLoadMore) {
        setReels(prev => [...prev, ...list]);
      } else {
        setReels(list);
        setSeed(response?.seed ?? null);
      }

      setNextUrl(response?.next ?? null);
    } catch (error) {
      console.warn('Load reels error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  };

  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    if (viewableItems.length > 0) {
      const newIndex = viewableItems[0].index;
      if (newIndex !== null && newIndex !== undefined && newIndex !== currentIndexRef.current) {

        if (newIndex > currentIndexRef.current) {
          viewedCount.current += 1;
        }

        setCurrentIndex(newIndex);
        setShowControls(false);

        if (viewedCount.current >= 4) {
          checkCountLimit();
        }
      }
    }
  }).current;

  const checkCountLimit = async () => {
    const isLogged = await checkLoginAlert(navigation, "Ko'proq reels ko'rish uchun tizimga kiring");
    if (!isLogged) {
      setIsPlayingGlobal(false);
    }
  };

  const viewabilityConfig = {
    itemVisiblePercentThreshold: 80,
    minimumViewTime: 50,
  };

  const handleLike = async (reel) => {
    const isLogged = await checkLogin(navigation);
    if (!isLogged) return;
    try {
      const response = await toggleLikeReel(reel.id);
      setReels(prevReels =>
        prevReels.map(r =>
          r.id === reel.id
            ? {
              ...r,
              liked: response.message === 'Liked',
              likes_count: response.likes_count
            }
            : r
        )
      );
    } catch (error) {
      console.warn('Like error:', error);
    }
  };

  const handleSave = async (reel) => {
    const isLogged = await checkLogin(navigation);
    if (!isLogged) return;
    try {
      const response = await toggleSaveReel(reel.id, reel.saved);
      setReels(prevReels =>
        prevReels.map(r =>
          r.id === reel.id
            ? { ...r, saved: response.saved, saves_count: response.saves_count }
            : r
        )
      );
    } catch (error) {
      console.warn('Save error:', error);
    }
  };

  const handleFollow = async (reel) => {
    const isLogged = await checkLogin(navigation);
    if (!isLogged) return;
    Alert.alert('Ma\'lumot', 'Follow funksiyasi hali ishlab chiqilmoqda');
  };

  const openComments = async (reel) => {
    const isLogged = await checkLogin(navigation);
    if (!isLogged) return;
    setCurrentReel(reel);
    setShowComments(true);
    Animated.spring(commentsY, {
      toValue: 0,
      useNativeDriver: true,
      tension: 100,
      friction: 8,
    }).start();
  };

  const closeComments = () => {
    Animated.spring(commentsY, {
      toValue: adjustedHeight,
      useNativeDriver: true,
      tension: 100,
      friction: 8,
    }).start(() => {
      setShowComments(false);
      setCurrentReel(null);
    });
  };

  const toggleMute = useCallback(() => {
    setIsMuted(prev => !prev);
  }, []);

  const handleDoubleTap = useCallback((item) => {
    const now = Date.now();
    const DOUBLE_PRESS_DELAY = 300;

    if (now - tapRef.current.lastTap < DOUBLE_PRESS_DELAY) {
      // Double tap recognized
      if (tapRef.current.timer) clearTimeout(tapRef.current.timer);
      tapRef.current.lastTap = 0;

      // Reverse the toggle from the first tap to maintain playback state
      setIsPlayingGlobal(prev => !prev);

      handleLike(item);
      showLikeAnimationForReel(item.id);
    } else {
      // First tap or generic single tap
      tapRef.current.lastTap = now;

      // Toggle play/pause instantly
      const nextPlaying = !isPlayingGlobal;
      setIsPlayingGlobal(nextPlaying);
      setShowControls(true);

      // Auto-hide controls after a short delay ONLY if playing
      if (controlsTimer.current) clearTimeout(controlsTimer.current);
      if (nextPlaying) {
        controlsTimer.current = setTimeout(() => {
          setShowControls(false);
        }, 800);
      }

      tapRef.current.timer = setTimeout(() => {
        tapRef.current.lastTap = 0;
      }, DOUBLE_PRESS_DELAY);
    }
  }, [handleLike, isPlayingGlobal]); // stable refs and state setters don't need to be in deps

  const hideControlsAfterDelay = () => {
    if (controlsTimer.current) clearTimeout(controlsTimer.current);
    controlsTimer.current = setTimeout(() => {
      if (isPlayingGlobal) setShowControls(false);
    }, 3000);
  };

  useEffect(() => {
    if (showControls && isPlayingGlobal) hideControlsAfterDelay();
    return () => { if (controlsTimer.current) clearTimeout(controlsTimer.current); };
  }, [showControls, isPlayingGlobal]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('tabPress', (e) => {
      const state = navigation.getState();
      const currentRoute = state?.routes[state?.index];
      let isReelsTab = false;
      if (currentRoute?.name === 'ReelsTab' || e.target?.includes('Reels')) isReelsTab = true;
      if (!isReelsTab) return;

      const now = Date.now();
      if (now - lastReelsTabTap.current < 300) {
        e.preventDefault();
        loadReels(true);
        lastReelsTabTap.current = 0;
      } else {
        lastReelsTabTap.current = now;
      }
    });
    return unsubscribe;
  }, [navigation, lastReelsTabTap]);

  const toggleCaption = (reelId) => {
    setExpandedCaptions(prev => ({ ...prev, [reelId]: !prev[reelId] }));
  };

  const truncateText = (text, maxLength = 30) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength);
  };

  const showLikeAnimationForReel = (reelId) => {
    setShowLikeAnimation(prev => ({ ...prev, [reelId]: true }));
    likeAnimationValue.setValue(0);
    Animated.sequence([
      Animated.timing(likeAnimationValue, { toValue: 1, duration: 300, useNativeDriver: true }),
      Animated.timing(likeAnimationValue, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start(() => {
      setShowLikeAnimation(prev => ({ ...prev, [reelId]: false }));
    });
  };

  const SkeletonReel = () => (
    <View style={styles.reelContainer}>
      <View style={styles.skeletonVideo} />
      <View style={styles.bottomContent}>
        <View style={{ width: 100, height: 20, backgroundColor: '#333' }} />
      </View>
    </View>
  );

  return (
    <SafeAreaView edges={fromChannel ? ['top', 'bottom'] : ['left', 'right']} style={[styles.container, { backgroundColor: '#000' }]}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent={true} />

      {fromChannel && (
        <View style={styles.backButtonContainer}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          {channelInfo && (
            <View style={styles.channelInfo}>
              <Text style={styles.channelName}>{channelInfo.name}</Text>
              <Text style={styles.channelSubtitle}>Reels</Text>
            </View>
          )}
        </View>
      )}

      <View style={{ flex: 1 }} onLayout={onLayout}>
        {listReady ? (
          <FlatList
            ref={flatListRef}
            data={loading ? [{ id: 'skeleton1' }, { id: 'skeleton2' }, { id: 'skeleton3' }] : reels}
            keyExtractor={(item) => item.id.toString()}
            renderItem={({ item, index }) => loading ? <SkeletonReel /> : (
              <ReelItem
                item={item}
                index={index}
                currentIndex={currentIndex}
                isPlayingGlobal={isPlayingGlobal}
                isMuted={isMuted}
                toggleMute={toggleMute}
                handleDoubleTap={handleDoubleTap}
                showControls={showControls}
                showLikeAnimation={showLikeAnimation}
                likeAnimationValue={likeAnimationValue}
                channelInfo={channelInfo}
                expandedCaptions={expandedCaptions}
                toggleCaption={toggleCaption}
                truncateText={truncateText}
                handleFollow={handleFollow}
                handleLike={handleLike}
                handleSave={handleSave}
                openComments={openComments}
                width={layoutWidth}
                height={layoutHeight}
                styles={styles}
                onVideoLoad={() => { }}
              />
            )}
            pagingEnabled={true}
            showsVerticalScrollIndicator={false}
            snapToInterval={layoutHeight}
            snapToAlignment="start"
            decelerationRate="fast"
            disableIntervalMomentum={true}
            onViewableItemsChanged={onViewableItemsChanged}
            viewabilityConfig={viewabilityConfig}
            onRefresh={() => loadReels(true)}
            refreshing={refreshing}
            onEndReached={() => loadReels(false, true)}
            onEndReachedThreshold={0.5}
            getItemLayout={(data, index) => ({
              length: layoutHeight,
              offset: layoutHeight * index,
              index,
            })}
            removeClippedSubviews={false}
            maxToRenderPerBatch={2}
            windowSize={3}
            initialNumToRender={1}
            updateCellsBatchingPeriod={50}
            ListEmptyComponent={
              !loading ? (
                <View style={styles.emptyContainer}>
                  <Text style={{ color: 'white' }}>Reelslar topilmadi</Text>
                </View>
              ) : null
            }
          />
        ) : (
          <View style={{ flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' }}>
            <ActivityIndicator size="large" color="#22c55e" />
          </View>
        )}
      </View>

      <Modal
        visible={showComments}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeComments}
      >
        <View style={styles.modalOverlayRoot}>
          <TouchableOpacity
            style={styles.backdrop}
            activeOpacity={1}
            onPress={closeComments}
          />
          <Animated.View
            style={[
              styles.commentsModal,
              {
                backgroundColor: theme.background,
                borderColor: theme.border,
                transform: [{ translateY: commentsY }]
              }
            ]}
          >
            <CommentsScreen
              route={{
                params: {
                  reelId: currentReel?.id,
                  reelTitle: currentReel?.title
                }
              }}
              navigation={navigation}
              onClose={closeComments}
              isModal={true}
            />
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const createStyles = (width, height) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  backButtonContainer: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    zIndex: 1000,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  channelInfo: {
    flex: 1,
  },
  channelName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  channelSubtitle: {
    color: '#fff',
    fontSize: 12,
    opacity: 0.8,
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  reelContainer: {
    width: width,
    height: height,
    backgroundColor: '#000',
    position: 'relative',
  },
  backgroundVideo: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  posterBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  bufferingCenter: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  skeletonVideo: {
    flex: 1,
    backgroundColor: '#333',
  },
  gradientOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 200,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  playPauseOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.01)', // tiny alpha for touch capture
    zIndex: 5,
  },
  controlsContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  playPauseIcon: {
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 40,
    width: 80,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  muteButton: {
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 22,
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  likeAnimationContainer: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -40,
    marginLeft: -40,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  adActionContainer: {
    overflow: 'hidden',
    justifyContent: 'center',
  },
  adActionTouchable: {
    backgroundColor: 'rgba(59, 130, 246, 0.95)', // Slightly more solid for visibility
    borderRadius: 4,
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignSelf: 'flex-start',
    minWidth: 140,
  },
  adActionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    justifyContent: 'space-between',
  },
  adActionText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 12,
  },
  bottomContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    paddingHorizontal: 16,
    alignItems: 'flex-end',
    paddingBottom: 96,
    paddingTop: 20,
    zIndex: 10,
  },
  leftContent: {
    flex: 1,
    paddingRight: 16,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
  },
  userInfoTexts: {
    width: '60%',
    alignItems: 'flex-start',
    gap: 4,
  },
  username: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  followButton: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#fff',
    backgroundColor: 'transparent',
  },
  followButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#fff',
  },
  title: {
    color: '#fff',
    fontSize: 14,
    lineHeight: 18,
    marginBottom: 8,
  },
  rightActions: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  actionButton: {
    alignItems: 'center',
    marginBottom: 24,
  },
  actionCount: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  musicIcon: {
    marginTop: 16,
  },
  musicAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#fff',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    height: height - 200,
  },
  emptyVideoContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  emptyVideoText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 16,
  },
  emptyVideotext: {
    color: '#999',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  captionContainer: {
    marginTop: 4,
  },
  caption: {
    color: '#fff',
    fontSize: 13,
    lineHeight: 18,
    opacity: 0.9,
  },
  ellipsis: {
    color: '#fff',
    fontSize: 13,
    opacity: 0.7,
  },
  moreButton: {
    marginTop: 4,
  },
  moreText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    opacity: 0.8,
    textDecorationLine: 'underline',
  },
  modalOverlayRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  commentsModal: {
    width: '100%',
    height: height * 0.82,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    overflow: 'hidden',
  },
});

export default ReelsScreen;
