import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Dimensions,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image as ExpoImage } from 'expo-image';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useNavigation } from '@react-navigation/native';
import { getLikesAndComments, getReelById } from '../../services/apiProfile';
import { buildHlsUrl } from '../../services/apiReels';

const { width } = Dimensions.get('window');
const LIKE_COL_WIDTH = Math.floor((width - 44) / 3);

function getCommentTargetInfo(field?: string): { label: string; color: string; icon: any } {
  switch (field) {
    case 'course_video_id':
      return { label: 'Video darslik', color: '#38bdf8', icon: 'book-open' };
    case 'reel_id':
      return { label: 'Reels', color: '#f43f5e', icon: 'film' };
    case 'channel_id':
      return { label: 'Kanal', color: '#10b981', icon: 'users' };
    case 'playlist_id':
      return { label: 'Pleylist', color: '#a855f7', icon: 'layers' };
    case 'movie_id':
      return { label: 'Video', color: '#f59e0b', icon: 'video' };
    default:
      return { label: 'Izoh', color: '#10b981', icon: 'message-circle' };
  }
}

export default function LikesCommentsScreen() {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const navigation = useNavigation<any>();
  const [activeTab, setActiveTab] = useState<'likes' | 'comments'>('likes');
  const [likes, setLikes] = useState<any[]>([]);
  const [comments, setComments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const data = await getLikesAndComments();
      setLikes(Array.isArray(data?.likes) ? data.likes : []);
      setComments(Array.isArray(data?.comments) ? data.comments : []);
    } catch (error: any) {
      console.warn('Error loading likes and comments:', error?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const openReel = async (reelId?: number) => {
    if (!reelId) return;
    try {
      const reelData = await getReelById(reelId);
      if (!reelData?.id) return;
      const reelsArray = [
        {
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
        },
      ];
      navigation.navigate('ReelsViewer', {
        reelId: reelData.id,
        channelReels: reelsArray,
        startIndex: 0,
        fromChannel: false,
      });
    } catch (e) {
      console.warn('Open reel failed:', e);
      Alert.alert('Xato', 'Videoni ochib bo‘lmadi');
    }
  };

  const renderLikeCard = ({ item }: { item: any }) => {
    const posterUrl = item.reel__poster ? buildHlsUrl(item.reel__poster) : undefined;
    return (
      <TouchableOpacity
        activeOpacity={0.86}
        onPress={() => openReel(item.reel_id)}
        style={[styles.likeGridCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
      >
        {posterUrl ? (
          <ExpoImage source={{ uri: posterUrl }} style={styles.likePoster} contentFit="cover" autoplay />
        ) : (
          <View style={[styles.likePoster, { backgroundColor: '#1e293b', alignItems: 'center', justifyContent: 'center' }]}>
            <Ionicons name="film" size={26} color="#94a3b8" />
          </View>
        )}
        <View style={styles.likeOverlay}>
          <View style={styles.heartPill}>
            <Ionicons name="heart" size={13} color="#ff3040" />
          </View>
          <Text style={styles.likeDate} numberOfLines={1}>
            {new Date(item.created_at).toLocaleDateString('uz-UZ')}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderCommentCard = ({ item }: { item: any }) => {
    const targetInfo = getCommentTargetInfo(item.target_field);
    const canOpenReel = Boolean(item.reel_id);

    return (
      <TouchableOpacity
        activeOpacity={canOpenReel ? 0.85 : 1}
        onPress={() => canOpenReel && openReel(item.reel_id)}
        style={[styles.commentCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
      >
        <View style={styles.commentTopRow}>
          <View style={[styles.targetBadge, { backgroundColor: `${targetInfo.color}20` }]}>
            <Feather name={targetInfo.icon} size={12} color={targetInfo.color} />
            <Text style={[styles.targetBadgeText, { color: targetInfo.color }]}>{targetInfo.label}</Text>
          </View>
          <Text style={[styles.commentDate, { color: theme.placeholderText }]}>
            {new Date(item.created_at).toLocaleDateString('uz-UZ', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </Text>
        </View>

        <Text style={[styles.commentBody, { color: theme.text }]}>
          “{item.text}”
        </Text>

        {canOpenReel && (
          <View style={styles.openLinkRow}>
            <Text style={[styles.openLinkText, { color: theme.primary }]}>{t('likes.openVideo', 'Videoni ochish')}</Text>
            <Feather name="arrow-up-right" size={14} color={theme.primary} />
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
          onPress={() => navigation.goBack()}
        >
          <Feather name="arrow-left" size={20} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>{t('likes.title', 'Like va Izohlarim')}</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Segmented Tabs */}
      <View style={[styles.tabWrap, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
        <TouchableOpacity
          onPress={() => setActiveTab('likes')}
          style={[styles.tabBtn, activeTab === 'likes' && { backgroundColor: '#f43f5e' }]}
        >
          <Ionicons name="heart" size={15} color={activeTab === 'likes' ? '#fff' : theme.secondaryText} />
          <Text style={[styles.tabText, { color: activeTab === 'likes' ? '#fff' : theme.secondaryText }]}>
            {t('likes.likedTab', 'Yoqtirilganlar')} ({likes.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('comments')}
          style={[styles.tabBtn, activeTab === 'comments' && { backgroundColor: theme.primary }]}
        >
          <Feather name="message-circle" size={15} color={activeTab === 'comments' ? '#fff' : theme.secondaryText} />
          <Text style={[styles.tabText, { color: activeTab === 'comments' ? '#fff' : theme.secondaryText }]}>
            {t('likes.commentsTab', 'Izohlarim')} ({comments.length})
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      ) : activeTab === 'likes' ? (
        <FlatList
          key="tab-likes"
          data={likes}
          numColumns={3}
          keyExtractor={(item, idx) => `like-${item.id || idx}`}
          renderItem={renderLikeCard}
          columnWrapperStyle={{ gap: 6 }}
          contentContainerStyle={styles.listPad}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <View style={[styles.emptyIconWrap, { backgroundColor: theme.cardBackground }]}>
                <Ionicons name="heart-outline" size={32} color={theme.secondaryText} />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>{t('likes.emptyLikes', "Yoqtirilgan videolar yo'q")}</Text>
              <Text style={[styles.emptySub, { color: theme.secondaryText }]}>
                {t('likes.emptyLikesSub', "Reels va videolarga bosilgan layklar shu yerda ko'rinadi")}
              </Text>
            </View>
          }
        />
      ) : (
        <FlatList
          key="tab-comments"
          data={comments}
          keyExtractor={(item, idx) => `com-${item.target_field || 'c'}-${item.id || idx}`}
          renderItem={renderCommentCard}
          contentContainerStyle={styles.listPad}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <View style={[styles.emptyIconWrap, { backgroundColor: theme.cardBackground }]}>
                <Feather name="message-circle" size={32} color={theme.secondaryText} />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>{t('likes.emptyComments', 'Hali izohlar yozilmagan')}</Text>
              <Text style={[styles.emptySub, { color: theme.secondaryText }]}>
                {t('likes.emptyCommentsSub', 'Darslik va videolarga qoldirgan sharhlaringiz shu yerda saqlanadi')}
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '800' },
  tabWrap: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginVertical: 12,
    padding: 4,
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  tabText: { fontSize: 13, fontWeight: '700' },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listPad: { paddingHorizontal: 16, paddingBottom: 32, gap: 10 },
  likeGridCard: {
    width: LIKE_COL_WIDTH,
    aspectRatio: 9 / 15,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  likePoster: { width: '100%', height: '100%' },
  likeOverlay: {
    ...StyleSheet.absoluteFill,
    padding: 8,
    justifyContent: 'space-between',
    backgroundColor: 'rgba(2, 6, 23, 0.25)',
  },
  heartPill: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-end',
  },
  likeDate: { color: '#fff', fontSize: 10.5, fontWeight: '700' },
  commentCard: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
  },
  commentTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  targetBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  targetBadgeText: { fontSize: 11.5, fontWeight: '700' },
  commentDate: { fontSize: 11.5 },
  commentBody: { fontSize: 14, lineHeight: 20, fontWeight: '500' },
  openLinkRow: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-end' },
  openLinkText: { fontSize: 12.5, fontWeight: '700' },
  emptyBox: { alignItems: 'center', paddingVertical: 64, paddingHorizontal: 24 },
  emptyIconWrap: {
    width: 70,
    height: 70,
    borderRadius: 35,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: { fontSize: 16.5, fontWeight: '700', marginBottom: 6, textAlign: 'center' },
  emptySub: { fontSize: 13.5, textAlign: 'center', lineHeight: 20 },
});
