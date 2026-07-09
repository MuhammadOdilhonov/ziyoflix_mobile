// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { useTheme } from '../../../context/ThemeContext';
import { classroomAPI } from '../../../services/apiClassroom';

export default function StreamTabEnhanced({ classroomId, role, navigation }) {
  const { theme } = useTheme();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [createPostModal, setCreatePostModal] = useState(false);
  const [newPost, setNewPost] = useState('');
  const [selectedPost, setSelectedPost] = useState(null);
  const [commentsVisible, setCommentsVisible] = useState(false);
  const [newComment, setNewComment] = useState('');

  useEffect(() => {
    loadPosts();
  }, [classroomId]);

  const loadPosts = async () => {
    setLoading(true);
    const result = await classroomAPI.getPosts(classroomId);
    if (result.success) {
      setPosts(result.data);
    }
    setLoading(false);
    setRefreshing(false);
  };

  const handleCreatePost = async () => {
    if (!newPost.trim()) {
      Alert.alert('Xato', 'E\'lon matnini kiriting');
      return;
    }

    const result = await classroomAPI.createPost(classroomId, {
      type: 'announcement',
      content: newPost,
      attachments: [],
    });

    if (result.success) {
      setPosts([result.data, ...posts]);
      setCreatePostModal(false);
      setNewPost('');
    } else {
      Alert.alert('Xato', result.error);
    }
  };

  const handleViewComments = async (post) => {
    setSelectedPost(post);
    // Load comments for this post
    const result = await classroomAPI.getPostComments(post.id);
    if (result.success) {
      setSelectedPost({ ...post, comments: result.data });
    }
    setCommentsVisible(true);
  };

  const handleAddComment = async () => {
    if (!newComment.trim()) {
      return;
    }

    const result = await classroomAPI.addComment(selectedPost.id, newComment);
    if (result.success) {
      setSelectedPost({
        ...selectedPost,
        comments: [...(selectedPost.comments || []), result.data],
        commentsCount: (selectedPost.commentsCount || 0) + 1,
      });

      // Update posts list
      setPosts(posts.map(p =>
        p.id === selectedPost.id
          ? { ...p, commentsCount: (p.commentsCount || 0) + 1 }
          : p
      ));

      setNewComment('');
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Hozirgina';
    if (minutes < 60) return `${minutes} daqiqa oldin`;
    if (hours < 24) return `${hours} soat oldin`;
    if (days < 7) return `${days} kun oldin`;
    return date.toLocaleDateString('uz-UZ');
  };

  const getPostIcon = (type) => {
    switch (type) {
      case 'announcement':
        return { icon: 'message-circle', color: '#1976d2' };
      case 'material':
        return { icon: 'file-text', color: '#388e3c' };
      case 'assignment':
        return { icon: 'clipboard', color: '#f57c00' };
      default:
        return { icon: 'message-circle', color: '#1976d2' };
    }
  };

  const renderPost = ({ item }) => {
    const iconData = getPostIcon(item.type);

    return (
      <View style={[styles.postCard, { backgroundColor: theme.cardBackground }]}>
        {/* Post Header */}
        <View style={styles.postHeader}>
          <View style={[styles.avatar, { backgroundColor: theme.primary + '20' }]}>
            <Text style={[styles.avatarText, { color: theme.primary }]}>
              {((item.author && item.author.full_name) ? item.author.full_name : item.authorName || '?').charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.postHeaderInfo}>
            <Text style={[styles.authorName, { color: theme.text }]}>
              {(item.author && item.author.full_name) || 'Anonim'}
            </Text>
            <Text style={[styles.postTime, { color: theme.secondaryText }]}>
              {formatDate(item.created_at || item.createdAt)}
            </Text>
          </View>
          <View style={[styles.postTypeIcon, { backgroundColor: iconData.color + '20' }]}>
            <Feather name={iconData.icon} size={16} color={iconData.color} />
          </View>
        </View>

        {/* Post Content */}
        <Text style={[styles.postContent, { color: theme.text }]}>
          {item.content}
        </Text>

        {/* Attachments */}
        {item.attachments && item.attachments.length > 0 && (
          <View style={styles.attachments}>
            {item.attachments.map((attachment, index) => (
              <TouchableOpacity
                key={index}
                style={[styles.attachment, { backgroundColor: theme.background }]}
                activeOpacity={0.7}
              >
                <Feather name="paperclip" size={16} color={theme.primary} />
                <Text style={[styles.attachmentName, { color: theme.text }]} numberOfLines={1}>
                  {attachment.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Post Footer */}
        <View style={[styles.postFooter, { borderTopColor: theme.border }]}>
          <TouchableOpacity
            style={styles.footerButton}
            onPress={() => handleViewComments(item)}
          >
            <Feather name="message-square" size={18} color={theme.secondaryText} />
            <Text style={[styles.footerButtonText, { color: theme.secondaryText }]}>
              {item.commentsCount || 0} javob
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={posts}
        renderItem={renderPost}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshing={refreshing}
        onRefresh={() => {
          setRefreshing(true);
          loadPosts();
        }}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Feather name="inbox" size={64} color={theme.secondaryText} />
            <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
              Hali e'lonlar yo'q
            </Text>
          </View>
        }
      />

      {/* FAB for Teachers */}
      {role === 'teacher' && (
        <TouchableOpacity
          style={[styles.fab, { backgroundColor: theme.primary }]}
          onPress={() => setCreatePostModal(true)}
        >
          <Feather name="plus" size={24} color="#fff" />
        </TouchableOpacity>
      )}

      {/* Create Post Modal */}
      <Modal
        visible={createPostModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setCreatePostModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={[styles.createModal, { backgroundColor: theme.cardBackground }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                Yangi e'lon
              </Text>
              <TouchableOpacity onPress={() => setCreatePostModal(false)}>
                <Feather name="x" size={24} color={theme.text} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={[styles.postInput, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
              placeholder="E'lon matnini kiriting..."
              placeholderTextColor={theme.secondaryText}
              value={newPost}
              onChangeText={setNewPost}
              multiline
              numberOfLines={8}
            />

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.button, styles.buttonSecondary, { borderColor: theme.border }]}
                onPress={() => setCreatePostModal(false)}
              >
                <Text style={[styles.buttonText, { color: theme.text }]}>Bekor qilish</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.buttonPrimary, { backgroundColor: theme.primary }]}
                onPress={handleCreatePost}
              >
                <Text style={styles.buttonTextPrimary}>E'lon qilish</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Comments Modal */}
      <Modal
        visible={commentsVisible}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setCommentsVisible(false)}
      >
        <View style={[styles.commentsModal, { backgroundColor: theme.background }]}>
          {/* Comments Header */}
          <View style={[styles.commentsHeader, { backgroundColor: theme.cardBackground, borderBottomColor: theme.border }]}>
            <TouchableOpacity onPress={() => setCommentsVisible(false)}>
              <Feather name="arrow-left" size={24} color={theme.text} />
            </TouchableOpacity>
            <Text style={[styles.commentsTitle, { color: theme.text }]}>
              Javoblar ({selectedPost?.commentsCount || 0})
            </Text>
            <View style={{ width: 24 }} />
          </View>

          {/* Original Post */}
          {selectedPost && (
            <ScrollView style={styles.commentsContent}>
              <View style={[styles.originalPost, { backgroundColor: theme.cardBackground }]}>
                <View style={styles.postHeader}>
                  <View style={[styles.avatar, { backgroundColor: theme.primary + '20' }]}>
                    <Text style={[styles.avatarText, { color: theme.primary }]}>
                      {(selectedPost.authorName || '?').charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.postHeaderInfo}>
                    <Text style={[styles.authorName, { color: theme.text }]}>
                      {selectedPost.authorName}
                    </Text>
                    <Text style={[styles.postTime, { color: theme.secondaryText }]}>
                      {formatDate(selectedPost.createdAt)}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.postContent, { color: theme.text }]}>
                  {selectedPost.content}
                </Text>
              </View>

              {/* Comments List */}
              <View style={styles.commentsList}>
                {selectedPost.comments && selectedPost.comments.length > 0 ? (
                  selectedPost.comments.map((comment) => (
                    <View key={comment.id} style={[styles.commentItem, { backgroundColor: theme.cardBackground }]}>
                      <View style={[styles.commentAvatar, { backgroundColor: theme.primary + '20' }]}>
                        <Text style={[styles.commentAvatarText, { color: theme.primary }]}>
                          {(comment.authorName || '?').charAt(0).toUpperCase()}
                        </Text>
                      </View>
                      <View style={styles.commentContent}>
                        <View style={styles.commentHeader}>
                          <Text style={[styles.commentAuthor, { color: theme.text }]}>
                            {comment.authorName}
                          </Text>
                          <Text style={[styles.commentTime, { color: theme.secondaryText }]}>
                            {formatDate(comment.createdAt)}
                          </Text>
                        </View>
                        <Text style={[styles.commentText, { color: theme.text }]}>
                          {comment.content}
                        </Text>
                      </View>
                    </View>
                  ))
                ) : (
                  <View style={styles.noComments}>
                    <Feather name="message-circle" size={48} color={theme.secondaryText} />
                    <Text style={[styles.noCommentsText, { color: theme.secondaryText }]}>
                      Hali javoblar yo'q
                    </Text>
                  </View>
                )}
              </View>
            </ScrollView>
          )}

          {/* Comment Input */}
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={[styles.commentInputContainer, { backgroundColor: theme.cardBackground, borderTopColor: theme.border }]}
          >
            <TextInput
              style={[styles.commentInput, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
              placeholder="Javob yozing..."
              placeholderTextColor={theme.secondaryText}
              value={newComment}
              onChangeText={setNewComment}
              multiline
              maxLength={500}
            />
            <TouchableOpacity
              style={[styles.sendButton, { backgroundColor: theme.primary }]}
              onPress={handleAddComment}
              disabled={!newComment.trim()}
            >
              <Feather name="send" size={20} color="#fff" />
            </TouchableOpacity>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 16,
  },
  postCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '600',
  },
  postHeaderInfo: {
    flex: 1,
  },
  authorName: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  postTime: {
    fontSize: 12,
  },
  postTypeIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  postContent: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 12,
  },
  attachments: {
    gap: 8,
    marginBottom: 12,
  },
  attachment: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  attachmentName: {
    flex: 1,
    fontSize: 14,
  },
  postFooter: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 12,
  },
  footerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  footerButtonText: {
    fontSize: 14,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 64,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 16,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  createModal: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  postInput: {
    margin: 20,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    minHeight: 150,
    textAlignVertical: 'top',
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
  },
  button: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonSecondary: {
    borderWidth: 1,
  },
  buttonPrimary: {
    elevation: 2,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  buttonTextPrimary: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  commentsModal: {
    flex: 1,
  },
  commentsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
  },
  commentsTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  commentsContent: {
    flex: 1,
  },
  originalPost: {
    padding: 16,
    marginBottom: 8,
  },
  commentsList: {
    padding: 16,
  },
  commentItem: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  commentAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  commentAvatarText: {
    fontSize: 16,
    fontWeight: '600',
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
  commentAuthor: {
    fontSize: 14,
    fontWeight: '600',
  },
  commentTime: {
    fontSize: 11,
  },
  commentText: {
    fontSize: 14,
    lineHeight: 20,
  },
  noComments: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  noCommentsText: {
    fontSize: 15,
    marginTop: 12,
  },
  commentInputContainer: {
    flexDirection: 'row',
    padding: 12,
    gap: 12,
    borderTopWidth: 1,
  },
  commentInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 15,
    maxHeight: 100,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
