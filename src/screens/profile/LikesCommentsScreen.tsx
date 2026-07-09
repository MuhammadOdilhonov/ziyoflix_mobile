// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  Alert,
  Dimensions,
  RefreshControl,
  Image,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../context/ThemeContext';
import { useNavigation } from '@react-navigation/native';
import BaseUrlReels from '../../services/apiService';
import { getLikesAndComments, getReelById } from '../../services/apiProfile';
import { buildHlsUrl } from '../../services/apiReels';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 34) / 3; // 3 ta card, 16px padding, 1px gap

export default function LikesCommentsScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation();
  const [activeTab, setActiveTab] = useState('likes'); // 'likes' or 'comments'
  const [likes, setLikes] = useState([]);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await getLikesAndComments();
      console.log('📊 LIKES & COMMENTS DATA:', JSON.stringify(data, null, 2));
      console.log('❤️ LIKES COUNT:', data.likes?.length || 0);
      console.log('💬 COMMENTS COUNT:', data.comments?.length || 0);
      setLikes(data.likes || []);
      setComments(data.comments || []);
    } catch (error) {
      console.error('❌ Error loading likes and comments:', error);
      if (error.code === 'UNAUTHORIZED') {
        Alert.alert('Xato', 'Ma\'lumotlarni ko\'rish uchun tizimga kiring');
      } else {
        Alert.alert('Xato', 'Ma\'lumotlarni yuklashda xatolik yuz berdi');
      }
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const openReel = async (reelId) => {
    try {
      console.log('🎬 Opening reel with ID:', reelId);
      // Reel ma'lumotlarini olish
      const reelData = await getReelById(reelId);
      console.log('✅ Reel data loaded:', JSON.stringify(reelData, null, 2));

      // ReelsScreen ga yuborish
      const reelsArray = [{
        id: reelData.id,
        title: reelData.title,
        caption: reelData.caption,
        hls_url: reelData.hls_playlist_url,
        hls_playlist_url: reelData.hls_playlist_url,
        file_url: reelData.file_url,
        duration: reelData.duration,
        likes_count: reelData.likes,
        views: reelData.views,
        reel_type: reelData.reel_type,
      }];

      console.log('🚀 Navigating to ReelsViewer with data:', reelsArray);
      navigation.navigate('ReelsViewer', {
        reelId: reelData.id,
        channelReels: reelsArray,
        startIndex: 0,
        fromChannel: false,
      });
    } catch (error) {
      console.error('❌ Error loading reel:', error);
      Alert.alert('Xato', 'Video yuklanmadi');
    }
  };

  const renderLikeCard = ({ item }) => {
    const posterUrl = item.reel__poster ? buildHlsUrl(item.reel__poster) : null;

    return (
      <TouchableOpacity
        style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, elevation: 2, shadowColor: theme.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 3.84 }]}
        onPress={() => openReel(item.reel_id)}
        activeOpacity={0.7}
      >
        <View style={styles.cardImage}>
          {/* Poster image */}
          {posterUrl ? (
            <Image
              source={{ uri: posterUrl }}
              style={styles.posterImage}
              resizeMode="cover"
            />
          ) : null}

          {/* Video icon overlay */}
          <View style={styles.videoIconContainer}>
            <Ionicons name="play-circle" size={40} color="rgba(255,255,255,0.9)" />
          </View>

          <View style={styles.likeBadge}>
            <Ionicons name="heart" size={16} color="#ff3040" />
          </View>
        </View>

        <View style={styles.cardContent}>
          <Text style={[styles.cardDate, { color: theme.text }]}>
            {new Date(item.created_at).toLocaleDateString('uz-UZ', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderCommentCard = ({ item }) => {
    const posterUrl = item.reel__poster ? buildHlsUrl(item.reel__poster) : null;

    return (
      <TouchableOpacity
        style={[styles.commentCard, { backgroundColor: theme.card, borderColor: theme.border, elevation: 2, shadowColor: theme.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 3.84 }]}
        onPress={() => openReel(item.reel_id)}
        activeOpacity={0.7}
      >
        <View style={[styles.commentCardLeft, { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1 }]}>
          {/* Poster image */}
          {posterUrl ? (
            <Image
              source={{ uri: posterUrl }}
              style={styles.commentPosterImage}
              resizeMode="cover"
            />
          ) : null}

          {/* Video icon overlay */}
          <View style={styles.commentVideoIcon}>
            <Ionicons name="play-circle" size={32} color="rgba(255,255,255,0.9)" />
          </View>
        </View>

        <View style={styles.commentCardRight}>
          <Text style={[styles.commentText, { color: theme.text }]} numberOfLines={2}>
            {item.text}
          </Text>
          <Text style={[styles.commentDate, { color: theme.text }]}>
            {new Date(item.created_at).toLocaleDateString('uz-UZ', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </Text>
        </View>

        <View style={styles.commentBadge}>
          <Ionicons name="chatbubble" size={16} color={theme.primary} />
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmptyLikes = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="heart-outline" size={64} color={theme.text} />
      <Text style={[styles.emptyText, { color: theme.text }]}>
        Like qilgan videolar yo'q
      </Text>
      <Text style={[styles.emptytext, { color: theme.text }]}>
        Videolarni like qilish uchun heart tugmasini bosing
      </Text>
    </View>
  );

  const renderEmptyComments = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="chatbubble-outline" size={64} color={theme.text} />
      <Text style={[styles.emptyText, { color: theme.text }]}>
        Izohlar yo'q
      </Text>
      <Text style={[styles.emptytext, { color: theme.text }]}>
        Videolarga izoh qoldiring
      </Text>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { borderBottomColor: theme.border }]}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            Like & Comment
          </Text>
          <View style={styles.backButton} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.text }]}>
            Yuklanmoqda...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          Like & Comment
        </Text>
        <View style={styles.backButton} />
      </View>

      {/* Tabs */}
      <View style={[styles.tabsContainer, { borderBottomColor: theme.border }]}>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'likes' && { borderBottomColor: theme.primary, backgroundColor: theme.card }
          ]}
          onPress={() => setActiveTab('likes')}
        >
          <Ionicons
            name="heart"
            size={20}
            color={activeTab === 'likes' ? theme.primary : theme.text}
          />
          <Text style={[
            styles.tabText,
            { color: activeTab === 'likes' ? theme.primary : theme.text }
          ]}>
            Likes ({likes.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'comments' && { borderBottomColor: theme.primary, backgroundColor: theme.card }
          ]}
          onPress={() => setActiveTab('comments')}
        >
          <Ionicons
            name="chatbubble"
            size={20}
            color={activeTab === 'comments' ? theme.primary : theme.text}
          />
          <Text style={[
            styles.tabText,
            { color: activeTab === 'comments' ? theme.primary : theme.text }
          ]}>
            Comments ({comments.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      {activeTab === 'likes' ? (
        <FlatList
          key="likes-grid"
          data={likes}
          renderItem={renderLikeCard}
          keyExtractor={(item) => item.id.toString()}
          numColumns={3}
          contentContainerStyle={styles.gridContainer}
          columnWrapperStyle={styles.row}
          ListEmptyComponent={renderEmptyLikes}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.primary}
              colors={[theme.primary]}
            />
          }
        />
      ) : (
        <FlatList
          key="comments-list"
          data={comments}
          renderItem={renderCommentCard}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={renderEmptyComments}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.primary}
              colors={[theme.primary]}
            />
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  tabsContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 8,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabText: {
    fontSize: 16,
    fontWeight: '600',
  },
  gridContainer: {
    padding: 16,
  },
  row: {
    justifyContent: 'flex-start',
    marginBottom: 10,
  },
  card: {
    width: CARD_WIDTH,
    marginRight: 1,
    borderWidth: 1,
    borderRadius: 8,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
    margin: 1,
  },
  cardImage: {
    width: CARD_WIDTH,
    height: CARD_WIDTH * 1.3,
    borderRadius: 8,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  posterImage: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  videoIconContainer: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  likeBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 10,
    padding: 3,
  },
  cardContent: {
    position: 'absolute',
    bottom: 3,
    left: 6,
    right: 6,
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  cardDate: {
    fontSize: 10,
    lineHeight: 12,
  },
  listContainer: {
    padding: 16,
  },
  commentCard: {
    flexDirection: 'row',
    padding: 8,
    borderRadius: 8,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  commentCardLeft: {
    width: 56,
    height: 72,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    overflow: 'hidden',
  },
  commentPosterImage: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  commentVideoIcon: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  commentCardRight: {
    flex: 1,
    justifyContent: 'center',
  },
  commentText: {
    fontSize: 13,
    marginBottom: 2,
    lineHeight: 16,
  },
  commentDate: {
    fontSize: 10,
    lineHeight: 12,
  },
  commentBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  emptytext: {
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
});
