// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTheme } from '../../context/ThemeContext';
import { fetchComments, postComment } from '../../services/apiComent';
import { BaseUrlReels } from '../../services/apiService';
import { useAuth } from '../../context/AuthContext';

export default function CommentsScreen({ route, navigation, onClose, isModal = false }) {
  const { reelId, reelTitle } = route.params;
  const { user } = useAuth();
  const { theme } = useTheme();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [replyingTo, setReplyingTo] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [nextUrl, setNextUrl] = useState(null);
  const [expandedReplies, setExpandedReplies] = useState({});
  const [replyToReply, setReplyToReply] = useState(null);
  const flatListRef = useRef(null);

  useEffect(() => {
    loadComments();
  }, []);

  const loadComments = async (isLoadMore = false) => {
    if (isLoadMore) {
      if (!hasMore || loadingMore) return;
      setLoadingMore(true);
    } else {
      setLoading(true);
    }

    try {
      const response = await fetchComments(
        reelId,
        isLoadMore ? nextUrl : null,
        !isLoadMore
      );

      if (isLoadMore) {
        setComments(prev => [...prev, ...response.results]);
      } else {
        setComments(response.results);
      }

      setNextUrl(response.next);
      setHasMore(!!response.next);
    } catch (error) {
      console.error('Error loading comments:', error);
      Alert.alert('Xato', 'Izohlarni yuklashda xatolik yuz berdi');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const handlePostComment = async () => {
    if (!commentText.trim()) return;

    setPosting(true);
    try {
      const body = {
        text: commentText.trim(),
        ...(replyingTo && { parent_id: replyingTo.id })
      };

      const newComment = await postComment(reelId, body);

      if (replyingTo) {
        setComments(prev => prev.map(comment => {
          if (comment.id === replyingTo.id) {
            return {
              ...comment,
              replies: [...(comment.replies || []), newComment]
            };
          }
          // Agar sub-reply bo'lsa (reply-ga reply)
          if (comment.replies && comment.replies.length > 0) {
            return {
              ...comment,
              replies: comment.replies.map(reply => {
                if (reply.id === replyingTo.id) {
                  return {
                    ...reply,
                    replies: [...(reply.replies || []), newComment]
                  };
                }
                return reply;
              })
            };
          }
          return comment;
        }));
      } else {
        setComments(prev => [newComment, ...prev]);
      }

      setCommentText('');
      setReplyingTo(null);
      setReplyToReply(null);
    } catch (error) {
      console.error('Error posting comment:', error);
      if (error.code === 'UNAUTHORIZED') {
        Alert.alert('Xato', 'Izoh yozish uchun tizimga kiring');
      } else {
        Alert.alert('Xato', 'Izoh yuborishda xatolik yuz berdi');
      }
    } finally {
      setPosting(false);
    }
  };

  const handleReply = (comment) => {
    setReplyingTo(comment);
    setReplyToReply(null);
    setCommentText(`@${comment.user.username} `);
  };

  const cancelReply = () => {
    setReplyingTo(null);
    setReplyToReply(null);
    setCommentText('');
  };

  const toggleReplies = (commentId) => {
    setExpandedReplies(prev => ({
      ...prev,
      [commentId]: !prev[commentId]
    }));
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (mins < 1) return "Hozirgina";
    if (mins < 60) return `${mins}m oldin`;
    if (hours < 24) return `${hours}h oldin`;
    if (days < 7) return `${days}d oldin`;
    return date.toLocaleDateString('uz-UZ');
  };

  const renderReply = ({ item: reply }) => (
    <View style={[styles.replyContainer, { borderLeftColor: theme.primary }]}>
      <Image
        source={{ uri: reply.user.avatar || 'https://via.placeholder.com/32' }}
        style={styles.replyAvatar}
      />
      <View style={styles.replyContent}>
        <View style={styles.replyHeader}>
          <Text style={[styles.replyUsername, { color: theme.text }]}>
            @{reply.user.username}
          </Text>
          <Text style={[styles.replyTime, { color: theme.placeholderText }]}>
            {formatDate(reply.created_at)}
          </Text>
        </View>
        <Text style={[styles.replyText, { color: theme.secondaryText }]}>
          {reply.text}
        </Text>
        <View style={styles.replyActions}>
          <TouchableOpacity
            onPress={() => {
              setReplyingTo(reply);
              setReplyToReply(reply);
              setCommentText(`@${reply.user.username} `);
            }}
            style={styles.replyActionBtn}
          >
            <Ionicons name="arrow-undo" size={12} color={theme.primary} />
            <Text style={[styles.replyActionText, { color: theme.primary }]}>Javob</Text>
          </TouchableOpacity>
        </View>
        {reply.replies && reply.replies.length > 0 && (
          <View style={[styles.nestedRepliesSection, { borderLeftColor: theme.primary }]}>
            <FlatList
              data={reply.replies}
              keyExtractor={(r) => r.id.toString()}
              renderItem={({ item: nestedReply }) => renderNestedReply(nestedReply)}
              scrollEnabled={false}
            />
          </View>
        )}
      </View>
    </View>
  );

  const renderNestedReply = (nestedReply) => (
    <View style={[styles.nestedReplyContainer, { borderLeftColor: theme.primary }]}>
      <Image
        source={{ uri: nestedReply.user.avatar || 'https://via.placeholder.com/28' }}
        style={styles.nestedAvatar}
      />
      <View style={{ flex: 1 }}>
        <View style={styles.nestedHeader}>
          <Text style={[styles.nestedUsername, { color: theme.text }]}>
            @{nestedReply.user.username}
          </Text>
          <Text style={[styles.nestedTime, { color: theme.placeholderText }]}>
            {formatDate(nestedReply.created_at)}
          </Text>
        </View>
        <Text style={[styles.nestedText, { color: theme.secondaryText }]}>
          {nestedReply.text}
        </Text>
        <TouchableOpacity
          onPress={() => {
            setReplyingTo(nestedReply);
            setReplyToReply(nestedReply);
            setCommentText(`@${nestedReply.user.username} `);
          }}
          style={styles.nestedReplyActionBtn}
        >
          <Ionicons name="arrow-undo" size={10} color={theme.primary} />
          <Text style={[styles.nestedReplyActionText, { color: theme.primary }]}>Javob</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderComment = ({ item: comment }) => (
    <View style={styles.commentWrapper}>
      <View style={[styles.commentContainer, { backgroundColor: theme.secondary || '#f5f5f5' }]}>
        <Image
          source={{ uri: comment.user.avatar || 'https://via.placeholder.com/40' }}
          style={styles.avatar}
        />

        <View style={{ flex: 1 }}>
          <View style={styles.commentHeader}>
            <Text style={[styles.username, { color: theme.text }]}>
              @{comment.user.username}
            </Text>
            <Text style={[styles.timestamp, { color: theme.placeholderText }]}>
              {formatDate(comment.created_at)}
            </Text>
          </View>

          <Text style={[styles.commentText, { color: theme.secondaryText }]}>
            {comment.text}
          </Text>

          <View style={styles.actionButtons}>
            <TouchableOpacity
              onPress={() => handleReply(comment)}
              style={styles.actionBtn}
            >
              <Ionicons name="arrow-undo" size={14} color={theme.primary} />
              <Text style={[styles.actionText, { color: theme.primary }]}>Javob</Text>
            </TouchableOpacity>

            {comment.replies && comment.replies.length > 0 && (
              <TouchableOpacity
                onPress={() => toggleReplies(comment.id)}
                style={styles.actionBtn}
              >
                <Ionicons
                  name={expandedReplies[comment.id] ? "chevron-up" : "chevron-down"}
                  size={14}
                  color={theme.primary}
                />
                <Text style={[styles.actionText, { color: theme.primary }]}>
                  {comment.replies.length} {expandedReplies[comment.id] ? 'yashir' : 'ko\'r'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      {expandedReplies[comment.id] && comment.replies && comment.replies.length > 0 && (
        <View style={styles.repliesSection}>
          <FlatList
            data={comment.replies}
            keyExtractor={(reply) => reply.id.toString()}
            renderItem={renderReply}
            scrollEnabled={false}
          />
        </View>
      )}
    </View>
  );

  const renderFooter = () => {
    if (!loadingMore) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color={theme.primary} />
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { backgroundColor: theme.background, borderBottomColor: theme.border }]}>
          <TouchableOpacity onPress={isModal ? onClose : () => navigation.goBack()}>
            <Ionicons name={isModal ? "close" : "arrow-back"} size={24} color={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text }]}>💬 Izohlar</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.secondaryText }]}>
            Izohlar yuklanmoqda...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      {isModal && (
        <View style={[styles.modalHandle, { backgroundColor: theme.border }]} />
      )}

      <View style={[styles.header, { backgroundColor: theme.background, borderBottomColor: theme.border }]}>
        <TouchableOpacity onPress={isModal ? onClose : () => navigation.goBack()}>
          <Ionicons name={isModal ? "close" : "arrow-back"} size={24} color={theme.text} />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>💬 Izohlar</Text>
          <View style={[styles.commentBadge, { backgroundColor: theme.primary }]}>
            <Text style={styles.commentBadgeText}>{comments.length}</Text>
          </View>
        </View>
        <View style={{ width: 24 }} />
      </View>

      {replyingTo && (
        <View style={[styles.replyIndicator, { backgroundColor: theme.inputBackground, borderBottomColor: theme.primary }]}>
          <View style={styles.replyIndicatorContent}>
            <Ionicons name="arrow-undo" size={14} color={theme.primary} />
            <Text style={[styles.replyIndicatorText, { color: theme.secondaryText }]}>
              <Text style={{ fontWeight: 'bold', color: theme.text }}>@{replyingTo.user.username}</Text> ga javob berilmoqda
              {replyToReply && <Text style={{ color: theme.primary, fontWeight: 'bold' }}> (Reply-ga Reply)</Text>}
            </Text>
          </View>
          <TouchableOpacity onPress={cancelReply}>
            <Ionicons name="close-circle" size={20} color={theme.primary} />
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        ref={flatListRef}
        data={comments}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderComment}
        contentContainerStyle={styles.commentsList}
        onEndReached={() => loadComments(true)}
        onEndReachedThreshold={0.1}
        ListFooterComponent={renderFooter}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="chatbubble-outline" size={48} color={theme.placeholderText} />
            <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
              Hali izohlar yo'q
            </Text>
            <Text style={[styles.emptytext, { color: theme.placeholderText }]}>
              Birinchi bo'lib izoh yozing!
            </Text>
          </View>
        }
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 16 : 0}
      >
        <View
          style={[
            styles.inputContainer,
            {
              backgroundColor: theme.background,
              borderTopColor: theme.border,
              paddingBottom: Platform.OS === 'ios' ? 24 : 16,
            },
          ]}
        >
          {user?.avatar ? (
            <Image
              source={{
                uri: user.avatar.startsWith('http')
                  ? user.avatar
                  : `${BaseUrlReels}${user.avatar.startsWith('/') ? '' : '/'}${user.avatar}`,
              }}
              style={styles.inputAvatar}
            />
          ) : (
            <View
              style={[
                styles.inputAvatar,
                {
                  backgroundColor: theme.cardBackground,
                  alignItems: 'center',
                  justifyContent: 'center',
                },
              ]}
            >
              <Ionicons name="person" size={16} color={theme.secondaryText} />
            </View>
          )}
          <View style={styles.inputGroup}>
            <TextInput
              value={commentText}
              onChangeText={setCommentText}
              placeholder={replyingTo ? `@${replyingTo.user.username} ga javob...` : "Izohingizni yozing..."}
              placeholderTextColor={theme.placeholderText}
              style={[styles.textInput, {
                backgroundColor: theme.inputBackground,
                borderColor: replyingTo ? theme.primary : theme.inputBorder,
                color: theme.inputText
              }]}
              multiline
              maxLength={500}
            />
            <TouchableOpacity
              onPress={handlePostComment}
              disabled={!commentText.trim() || posting}
              style={[
                styles.sendButton,
                {
                  backgroundColor: commentText.trim() && !posting ? theme.primary : theme.border,
                }
              ]}
            >
              {posting ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Ionicons name="send" size={16} color="#fff" />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  modalHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    marginTop: 8,
    marginBottom: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  commentBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    minWidth: 30,
    alignItems: 'center',
  },
  commentBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#fff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
  },
  replyIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 2,
  },
  replyIndicatorContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  replyIndicatorText: {
    fontSize: 13,
    fontStyle: 'italic',
  },
  commentsList: {
    paddingVertical: 8,
  },
  commentWrapper: {
    marginBottom: 8,
    marginHorizontal: 12,
  },
  commentContainer: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'flex-start',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  username: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  timestamp: {
    fontSize: 12,
  },
  commentText: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 10,
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  repliesSection: {
    marginTop: 8,
    borderLeftWidth: 3,
    marginLeft: 12,
    paddingLeft: 12,
  },
  replyContainer: {
    flexDirection: 'row',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderLeftWidth: 3,
    marginBottom: 8,
    alignItems: 'flex-start',
  },
  replyAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 10,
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
    fontSize: 13,
    fontWeight: '600',
  },
  replyTime: {
    fontSize: 11,
  },
  replyText: {
    fontSize: 13,
    lineHeight: 18,
  },
  replyActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  replyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
    paddingHorizontal: 6,
    gap: 4,
  },
  replyActionText: {
    fontSize: 11,
    fontWeight: '600',
  },
  nestedRepliesSection: {
    marginTop: 8,
    borderLeftWidth: 2,
    paddingLeft: 10,
    marginLeft: 0,
  },
  nestedReplyContainer: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderLeftWidth: 2,
    marginBottom: 6,
    alignItems: 'flex-start',
  },
  nestedAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    marginRight: 8,
  },
  nestedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  nestedUsername: {
    fontSize: 12,
    fontWeight: '600',
  },
  nestedTime: {
    fontSize: 10,
  },
  nestedText: {
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 4,
  },
  nestedReplyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
    paddingHorizontal: 4,
    gap: 3,
  },
  nestedReplyActionText: {
    fontSize: 10,
    fontWeight: '600',
  },
  footerLoader: {
    paddingVertical: 16,
    alignItems: 'center',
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
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  inputAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginRight: 10,
  },
  inputGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  textInput: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    maxHeight: 100,
    fontSize: 14,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
});