import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  FlatList,
  TouchableOpacity,
  Image,
  StatusBar,
  Animated,
  SafeAreaView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Video } from 'expo-av';
import { Feather, MaterialIcons, AntDesign } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';
import { useNavigation } from '@react-navigation/native';
import { getRandomFeed, toggleLikeReel, buildHlsUrl } from '../../services/apiReels';
import { fetchComments, postComment, buildMediaUrl } from '../../services/apiComent';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width, height } = Dimensions.get('window');

// Cache keys
const CACHE_KEYS = {
  REELS_SEED: 'reels_seed',
  LIKED_REELS: 'liked_reels',
};

// Format numbers for display
const formatCount = (count) => {
  if (!count || count === 0) return '0';
  if (count < 1000) return count.toString();
  if (count < 1000000) return `${(count / 1000).toFixed(1)}K`;
  return `${(count / 1000000).toFixed(1)}M`;
};

// Format time ago
const formatTimeAgo = (dateString) => {
  const now = new Date();
  const date = new Date(dateString);
  const diffInSeconds = Math.floor((now - date) / 1000);
  
  if (diffInSeconds < 60) return 'Hozir';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}s`;
  if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)}k`;
  return `${Math.floor(diffInSeconds / 2592000)}oy`;
};

export default function ReelsScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation();
  
  // State management
  const [reels, setReels] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [nextUrl, setNextUrl] = useState(null);
  const [seed, setSeed] = useState(null);
  
  // Video state
  const [videosLoaded, setVideosLoaded] = useState({});
  const [videoRefs, setVideoRefs] = useState({});
  
  // Comments state
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null);
  
  // Refs and animations
  const flatListRef = useRef(null);
  const commentsY = useRef(new Animated.Value(height)).current;
  const likeAnimations = useRef({}).current;

  // Initialize and load data
  useEffect(() => {
    initializeReels();
  }, []);
  
  const initializeReels = async () => {
    try {
      let cachedSeed = await AsyncStorage.getItem(CACHE_KEYS.REELS_SEED);
      if (!cachedSeed) {
        cachedSeed = Date.now().toString();
        await AsyncStorage.setItem(CACHE_KEYS.REELS_SEED, cachedSeed);
      }
      setSeed(cachedSeed);
      await loadReels(1, cachedSeed);
    } catch (error) {
      console.error('Error initializing reels:', error);
      setLoading(false);
    }
  };
  
  const loadReels = async (page = 1, seedValue = seed, isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      
      const response = await getRandomFeed({ 
        page, 
        seed: seedValue,
        next: page === 1 ? null : nextUrl 
      });
      
      if (response.results) {
        const likedReels = await AsyncStorage.getItem(CACHE_KEYS.LIKED_REELS);
        const likedSet = new Set(likedReels ? JSON.parse(likedReels) : []);
        
        const processedReels = response.results.map(reel => ({
          ...reel,
          isLiked: likedSet.has(reel.id),
          video_url: buildHlsUrl(reel.hls_url || reel.video_file),
          thumbnail_url: buildMediaUrl(reel.thumbnail),
          user: {
            ...reel.user,
            avatar_url: buildMediaUrl(reel.user?.avatar)
          }
        }));
        
        if (page === 1 || isRefresh) {
          setReels(processedReels);
        } else {
          setReels(prev => [...prev, ...processedReels]);
        }
        
        setNextUrl(response.next);
        setHasMore(!!response.next);
      }
    } catch (error) {
      console.error('Error loading reels:', error);
      Alert.alert('Xatolik', 'Reelslarni yuklashda xatolik yuz berdi');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Video management
  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    if (viewableItems.length > 0) {
      const newIndex = viewableItems[0].index;
      setCurrentIndex(newIndex);
      
      // Pause all videos except current
      Object.keys(videoRefs).forEach(key => {
        const index = parseInt(key);
        if (videoRefs[key] && index !== newIndex) {
          videoRefs[key].pauseAsync();
        }
      });
      
      // Play current video
      if (videoRefs[newIndex] && videosLoaded[newIndex]) {
        videoRefs[newIndex].playAsync();
      }
    }
  }).current;

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 70,
  }).current;
  
  const setVideoRef = useCallback((index, ref) => {
    setVideoRefs(prev => ({ ...prev, [index]: ref }));
  }, []);
  
  const onVideoLoad = useCallback((index) => {
    setVideosLoaded(prev => ({ ...prev, [index]: true }));
    if (index === currentIndex && videoRefs[index]) {
      videoRefs[index].playAsync();
    }
  }, [currentIndex, videoRefs]);

  // Like functionality with API
  const handleLike = async (reelId) => {
    try {
      const reel = reels.find(r => r.id === reelId);
      if (!reel) return;
      
      const newLikedState = !reel.isLiked;
      const newLikesCount = newLikedState ? reel.likes_count + 1 : reel.likes_count - 1;
      
      setReels(prev => prev.map(r => 
        r.id === reelId 
          ? { ...r, isLiked: newLikedState, likes_count: newLikesCount }
          : r
      ));
      
      // Animate like button
      if (!likeAnimations[reelId]) {
        likeAnimations[reelId] = new Animated.Value(1);
      }
      
      Animated.sequence([
        Animated.timing(likeAnimations[reelId], {
          toValue: 1.3,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(likeAnimations[reelId], {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
      
      const response = await toggleLikeReel(reelId);
      
      setReels(prev => prev.map(r => 
        r.id === reelId 
          ? { 
              ...r, 
              isLiked: response.message === 'Liked',
              likes_count: response.likes_count 
            }
          : r
      ));
      
      const likedReels = await AsyncStorage.getItem(CACHE_KEYS.LIKED_REELS);
      const likedSet = new Set(likedReels ? JSON.parse(likedReels) : []);
      
      if (response.message === 'Liked') {
        likedSet.add(reelId);
      } else {
        likedSet.delete(reelId);
      }
      
      await AsyncStorage.setItem(CACHE_KEYS.LIKED_REELS, JSON.stringify([...likedSet]));
      
    } catch (error) {
      console.error('Error toggling like:', error);
      if (error.code === 'UNAUTHORIZED') {
        Alert.alert('Kirish talab qilinadi', 'Like qo\'yish uchun tizimga kiring');
      }
    }
  };
  
  // Navigate to user profile
  const handleUserPress = (user) => {
    if (user?.slug) {
      navigation.navigate('UserProfile', { userSlug: user.slug });
    }
  };

  // Comments functionality
  const openComments = async (reelId) => {
    setShowComments(true);
    setCommentsLoading(true);
    
    Animated.timing(commentsY, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
    
    try {
      const response = await fetchComments(reelId);
      setComments(response.results || []);
    } catch (error) {
      console.error('Error loading comments:', error);
    } finally {
      setCommentsLoading(false);
    }
  };

  const closeComments = () => {
    Animated.timing(commentsY, {
      toValue: height,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      setShowComments(false);
      setComments([]);
      setReplyingTo(null);
      setCommentText('');
    });
  };

  const sendComment = async () => {
    if (!commentText.trim()) return;
    
    const currentReel = reels[currentIndex];
    if (!currentReel) return;
    
    try {
      const body = replyingTo 
        ? { text: commentText.trim(), parent_id: replyingTo }
        : { text: commentText.trim() };
      
      const newComment = await postComment(currentReel.id, body);
      
      if (replyingTo) {
        setComments(prev => prev.map(c => 
          c.id === replyingTo 
            ? { ...c, replies: [...(c.replies || []), newComment] }
            : c
        ));
      } else {
        setComments(prev => [newComment, ...prev]);
      }
      
      setReels(prev => prev.map(r => 
        r.id === currentReel.id 
          ? { ...r, comments_count: r.comments_count + 1 }
          : r
      ));
      
      setCommentText('');
      setReplyingTo(null);
      
    } catch (error) {
      console.error('Error posting comment:', error);
      if (error.code === 'UNAUTHORIZED') {
        Alert.alert('Kirish talab qilinadi', 'Izoh yozish uchun tizimga kiring');
      }
    }
  };
  
  const handleReply = (commentId, username) => {
    setReplyingTo(commentId);
    setCommentText(`@${username} `);
  };

  // Load more reels
  const loadMoreReels = () => {
    if (hasMore && !loading && nextUrl) {
      loadReels(null, seed);
    }
  };
  
  const onRefresh = () => {
    loadReels(1, seed, true);
  };

  // Loading screen
  if (loading && reels.length === 0) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: '#000' }]}>
        <StatusBar barStyle="light-content" backgroundColor="#000" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.loadingText}>Reelslar yuklanmoqda...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const renderReel = ({ item, index }) => (
    <View style={[styles.reelContainer, { height }]}>
      {/* HLS Video Player */}
      <Video
        ref={(ref) => setVideoRef(index, ref)}
        source={{ uri: item.video_url }}
        style={styles.video}
        resizeMode="cover"
        shouldPlay={index === currentIndex}
        isLooping
        isMuted={false}
        onLoad={() => onVideoLoad(index)}
        onError={(error) => console.error('Video error:', error)}
        posterSource={{ uri: item.thumbnail_url }}
        usePoster
      />
      
      {/* Loading indicator */}
      {!videosLoaded[index] && (
        <View style={styles.videoLoading}>
          <ActivityIndicator size="large" color="#fff" />
        </View>
      )}

      {/* Gradient overlay */}
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.3)', 'rgba(0,0,0,0.8)']}
        style={styles.gradient}
      />

      {/* User info and actions */}
      <View style={styles.contentContainer}>
        {/* Left side - User info */}
        <TouchableOpacity 
          style={styles.userInfo}
          onPress={() => handleUserPress(item.user)}
          activeOpacity={0.8}
        >
          <Image 
            source={{ uri: item.user?.avatar_url || 'https://picsum.photos/100/100' }} 
            style={styles.userAvatar} 
          />
          {item.user?.verified && (
            <View style={styles.verifiedBadge}>
              <AntDesign name="checkcircle" size={12} color="#22c55e" />
            </View>
          )}
        </TouchableOpacity>
        
        {/* Right side - Actions */}
        <View style={styles.actionsContainer}>
          {/* Like button */}
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => handleLike(item.id)}
            activeOpacity={0.8}
          >
            <Animated.View 
              style={[{ transform: [{ scale: likeAnimations[item.id] || 1 }] }]}
            >
              <AntDesign 
                name={item.isLiked ? "heart" : "hearto"} 
                size={28} 
                color={item.isLiked ? "#ff3040" : "#fff"} 
              />
            </Animated.View>
            <Text style={styles.actionText}>{formatCount(item.likes_count)}</Text>
          </TouchableOpacity>
          
          {/* Comment button */}
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => openComments(item.id)}
            activeOpacity={0.8}
          >
            <Feather name="message-circle" size={26} color="#fff" />
            <Text style={styles.actionText}>{formatCount(item.comments_count)}</Text>
          </TouchableOpacity>
          
          {/* Share button */}
          <TouchableOpacity 
            style={styles.actionButton}
            activeOpacity={0.8}
          >
            <Feather name="share" size={24} color="#fff" />
            <Text style={styles.actionText}>{formatCount(item.shares_count)}</Text>
          </TouchableOpacity>
          
          {/* Views count */}
          <View style={styles.viewsContainer}>
            <Feather name="eye" size={16} color="#9ca3af" />
            <Text style={styles.viewsText}>{formatCount(item.views_count)}</Text>
          </View>
        </View>
      </View>
      
      {/* Bottom info */}
      <View style={styles.bottomInfo}>
        <TouchableOpacity onPress={() => handleUserPress(item.user)}>
          <Text style={styles.username}>@{item.user?.username || 'user'}</Text>
        </TouchableOpacity>
        
        {item.title && (
          <Text style={styles.description} numberOfLines={2}>
            {item.title}
          </Text>
        )}
        
        {item.description && (
          <Text style={styles.description} numberOfLines={2}>
            {item.description}
          </Text>
        )}
        
        <View style={styles.metaInfo}>
          <Text style={styles.duration}>
            {item.duration ? `${Math.floor(item.duration)}s` : ''}
          </Text>
          <Text style={styles.timeAgo}>
            {formatTimeAgo(item.created_at)}
          </Text>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: '#000' }]}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />

      {/* Reels List */}
      <FlatList
        ref={flatListRef}
        data={reels}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderReel}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={height}
        snapToAlignment="start"
        decelerationRate="fast"
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        onEndReached={loadMoreReels}
        onEndReachedThreshold={0.5}
        refreshing={refreshing}
        onRefresh={onRefresh}
        getItemLayout={(data, index) => ({
          length: height,
          offset: height * index,
          index,
        })}
        ListFooterComponent={() => (
          hasMore && reels.length > 0 ? (
            <View style={styles.footerLoader}>
              <ActivityIndicator size="small" color="#fff" />
            </View>
          ) : null
        )}
      />

      {/* Comments Bottom Sheet */}
      {showComments && (
        <TouchableOpacity activeOpacity={1} onPress={closeComments} style={styles.dimTouchable} />
      )}
      <Animated.View
        pointerEvents={showComments ? 'auto' : 'none'}
        style={[styles.sheet, {
          backgroundColor: theme.modalBackground,
          borderColor: theme.border,
          transform: [{
            translateY: commentsY.interpolate({ inputRange: [0, 1], outputRange: [height, 0] })
          }]
        }]}
      >
        <View style={styles.sheetHandle} />
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>Izohlar</Text>
          <TouchableOpacity onPress={closeComments}>
            <Feather name="x" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
        
        {commentsLoading ? (
          <View style={styles.commentsLoading}>
            <ActivityIndicator size="large" color="#fff" />
          </View>
        ) : (
          <FlatList
            data={comments}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={{ paddingBottom: 12 }}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <View style={styles.commentContainer}>
                <TouchableOpacity onPress={() => handleUserPress(item.user)}>
                  <Image 
                    source={{ uri: buildMediaUrl(item.user?.avatar) || 'https://picsum.photos/40/40' }} 
                    style={styles.commentAvatar} 
                  />
                </TouchableOpacity>
                
                <View style={styles.commentContent}>
                  <View style={styles.commentHeader}>
                    <TouchableOpacity onPress={() => handleUserPress(item.user)}>
                      <Text style={styles.commentUsername}>@{item.user?.username || 'user'}</Text>
                    </TouchableOpacity>
                    <Text style={styles.commentTime}>{formatTimeAgo(item.created_at)}</Text>
                  </View>
                  
                  <Text style={styles.commentText}>{item.text}</Text>
                  
                  <View style={styles.commentActions}>
                    <TouchableOpacity 
                      style={styles.replyButton}
                      onPress={() => handleReply(item.id, item.user?.username)}
                    >
                      <Text style={styles.replyText}>Javob berish</Text>
                    </TouchableOpacity>
                  </View>
                  
                  {/* Replies */}
                  {item.replies && item.replies.length > 0 && (
                    <View style={styles.repliesContainer}>
                      {item.replies.map((reply) => (
                        <View key={reply.id} style={styles.replyItem}>
                          <TouchableOpacity onPress={() => handleUserPress(reply.user)}>
                            <Image 
                              source={{ uri: buildMediaUrl(reply.user?.avatar) || 'https://picsum.photos/32/32' }} 
                              style={styles.replyAvatar} 
                            />
                          </TouchableOpacity>
                          
                          <View style={styles.replyContent}>
                            <View style={styles.replyHeader}>
                              <TouchableOpacity onPress={() => handleUserPress(reply.user)}>
                                <Text style={styles.replyUsername}>@{reply.user?.username || 'user'}</Text>
                              </TouchableOpacity>
                              <Text style={styles.replyTime}>{formatTimeAgo(reply.created_at)}</Text>
                            </View>
                            <Text style={styles.replyText}>{reply.text}</Text>
                          </View>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              </View>
            )}
            style={{ flex: 1 }}
          />
        )}
        
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.inputContainer}>
            {replyingTo && (
              <View style={styles.replyingIndicator}>
                <Text style={styles.replyingText}>Javob berilmoqda...</Text>
                <TouchableOpacity onPress={() => setReplyingTo(null)}>
                  <Feather name="x" size={16} color="#9ca3af" />
                </TouchableOpacity>
              </View>
            )}
            
            <View style={styles.inputRow}>
              <TextInput
                value={commentText}
                onChangeText={setCommentText}
                placeholder={replyingTo ? "Javob yozing..." : "Izoh yozing..."}
                placeholderTextColor="#6b7280"
                style={styles.commentInput}
                multiline
                maxLength={500}
              />
              <TouchableOpacity 
                style={[styles.sendButton, { opacity: commentText.trim() ? 1 : 0.5 }]}
                onPress={sendComment}
                disabled={!commentText.trim()}
              >
                <Feather name="send" color="#fff" size={18} />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  
  // Loading states
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  loadingText: {
    color: '#fff',
    fontSize: 16,
    marginTop: 16,
    fontWeight: '500',
  },
  footerLoader: {
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Reel container
  reelContainer: {
    width,
    backgroundColor: '#000',
    position: 'relative',
  },
  
  // Video styles
  video: {
    width: '100%',
    height: '100%',
    backgroundColor: '#000',
  },
  videoLoading: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.8)',
  },
  
  // Gradient overlay
  gradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  
  // Content layout
  contentContainer: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    bottom: 120,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
  },
  // User info
  userInfo: {
    alignItems: 'center',
    marginBottom: 20,
  },
  userAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: '#fff',
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: '#fff',
    borderRadius: 8,
    width: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  // Actions container
  actionsContainer: {
    alignItems: 'center',
    gap: 24,
  },
  actionButton: {
    alignItems: 'center',
    gap: 6,
  },
  actionText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  viewsContainer: {
    alignItems: 'center',
    gap: 4,
    marginTop: 12,
  },
  viewsText: {
    color: '#9ca3af',
    fontSize: 10,
    fontWeight: '500',
  },
  
  // Bottom info
  bottomInfo: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 80,
  },
  username: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  description: {
    color: '#e5e7eb',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  metaInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  duration: {
    color: '#9ca3af',
    fontSize: 12,
    fontWeight: '500',
  },
  timeAgo: {
    color: '#9ca3af',
    fontSize: 12,
    fontWeight: '500',
  },
  // Comments modal
  dimTouchable: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: height * 0.7,
    backgroundColor: '#1f2937',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 8,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#6b7280',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#374151',
  },
  sheetTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  
  // Comments loading
  commentsLoading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  // Comment item
  commentContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 12,
  },
  commentAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#374151',
  },
  commentContent: {
    flex: 1,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  commentUsername: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  commentTime: {
    color: '#9ca3af',
    fontSize: 12,
  },
  commentText: {
    color: '#e5e7eb',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  commentActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  replyButton: {
    paddingVertical: 4,
  },
  replyText: {
    color: '#9ca3af',
    fontSize: 12,
    fontWeight: '500',
  },
  
  // Replies
  repliesContainer: {
    marginTop: 12,
    paddingLeft: 16,
    borderLeftWidth: 2,
    borderLeftColor: '#374151',
  },
  replyItem: {
    flexDirection: 'row',
    marginBottom: 12,
    gap: 8,
  },
  replyAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#374151',
  },
  replyContent: {
    flex: 1,
  },
  replyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  replyUsername: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  replyTime: {
    color: '#9ca3af',
    fontSize: 11,
  },
  
  // Input
  inputContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#374151',
  },
  replyingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#374151',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 12,
  },
  replyingText: {
    color: '#9ca3af',
    fontSize: 12,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
  },
  commentInput: {
    flex: 1,
    backgroundColor: '#374151',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: '#fff',
    fontSize: 14,
    maxHeight: 100,
  },
  sendButton: {
    backgroundColor: '#22c55e',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
});