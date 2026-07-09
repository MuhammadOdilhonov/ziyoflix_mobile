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
  RefreshControl,
  Modal,
  ScrollView,
  Image,
  Linking,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../context/ThemeContext';
import { useNavigation } from '@react-navigation/native';
import { getSubmittedAssignments, getSubmissionDetail } from '../../services/apiProfile';
import { buildHlsUrl } from '../../services/apiReels';

export default function SubmittedAssignmentsScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation();
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await getSubmittedAssignments();
      console.log('📝 SUBMITTED ASSIGNMENTS:', JSON.stringify(data, null, 2));
      setSubmissions(data.submissions || []);
    } catch (error) {
      console.error('❌ Error loading submissions:', error);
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

  const openSubmissionDetail = async (submissionId) => {
    try {
      setDetailLoading(true);
      setModalVisible(true);
      const detail = await getSubmissionDetail(submissionId);
      console.log('📄 SUBMISSION DETAIL:', JSON.stringify(detail, null, 2));
      setSelectedSubmission(detail);
    } catch (error) {
      console.error('❌ Error loading submission detail:', error);
      Alert.alert('Xato', 'Vazifa ma\'lumotlarini yuklashda xatolik yuz berdi');
      setModalVisible(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const closeModal = () => {
    setModalVisible(false);
    setSelectedSubmission(null);
  };

  const openExternalLink = (url) => {
    if (url) {
      Linking.openURL(url).catch(err => {
        Alert.alert('Xato', 'Havolani ochib bo\'lmadi');
      });
    }
  };

  const getFileExtension = (filename) => {
    if (!filename) return '';
    return filename.split('.').pop().toLowerCase();
  };

  const isImageFile = (filename) => {
    const ext = getFileExtension(filename);
    return ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'].includes(ext);
  };

  const renderAttachment = () => {
    if (!selectedSubmission?.attachment) return null;

    const attachmentUrl = buildHlsUrl(selectedSubmission.attachment);
    const isImage = isImageFile(selectedSubmission.attachment);

    if (isImage) {
      return (
        <View style={styles.attachmentContainer}>
          <Text style={[styles.modalLabel, { color: theme.text }]}>Yuklangan fayl:</Text>
          <Image
            source={{ uri: attachmentUrl }}
            style={styles.attachmentImage}
            resizeMode="contain"
          />
          <TouchableOpacity
            style={[styles.downloadButton, { backgroundColor: theme.primary }]}
            onPress={() => openExternalLink(attachmentUrl)}
          >
            <Ionicons name="download-outline" size={20} color="#fff" />
            <Text style={styles.downloadButtonText}>Yuklab olish</Text>
          </TouchableOpacity>
        </View>
      );
    } else {
      return (
        <View style={styles.attachmentContainer}>
          <Text style={[styles.modalLabel, { color: theme.text }]}>Yuklangan fayl:</Text>
          <TouchableOpacity
            style={[styles.fileButton, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={() => openExternalLink(attachmentUrl)}
          >
            <Ionicons name="document-attach" size={32} color={theme.primary} />
            <Text style={[styles.fileName, { color: theme.text }]} numberOfLines={1}>
              {selectedSubmission.attachment.split('/').pop()}
            </Text>
            <Text style={[styles.fileExtension, { color: theme.text }]}>
              .{getFileExtension(selectedSubmission.attachment)}
            </Text>
          </TouchableOpacity>
        </View>
      );
    }
  };

  const renderAssignmentCard = ({ item }) => {
    const hasGrade = item.grade !== null && item.grade !== undefined;
    const gradeColor = hasGrade ? (item.grade >= 60 ? '#4CAF50' : '#f44336') : theme.text;

    return (
      <TouchableOpacity
        style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}
        onPress={() => openSubmissionDetail(item.id)}
        activeOpacity={0.7}
      >
        <View style={styles.cardLeft}>
          <View style={[styles.iconContainer, { backgroundColor: theme.primary + '20' }]}>
            <Ionicons name="document-text" size={28} color={theme.primary} />
          </View>
        </View>

        <View style={styles.cardRight}>
          <View style={styles.cardHeader}>
            <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
              {item.title}
            </Text>
            <View style={[styles.typeBadge, { backgroundColor: item.type === 'video' ? '#2196F3' : '#9C27B0' }]}>
              <Text style={styles.typeBadgeText}>
                {item.type === 'video' ? 'Video' : 'Kurs'}
              </Text>
            </View>
          </View>

          <View style={styles.cardInfo}>
            <View style={styles.infoRow}>
              <Ionicons name="calendar-outline" size={14} color={theme.text} />
              <Text style={[styles.infoText, { color: theme.text }]}>
                {new Date(item.submitted_at).toLocaleDateString('uz-UZ', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </Text>
            </View>

            <View style={styles.gradeContainer}>
              {hasGrade ? (
                <>
                  <Ionicons name="checkmark-circle" size={16} color={gradeColor} />
                  <Text style={[styles.gradeText, { color: gradeColor }]}>
                    Ball: {item.grade}
                  </Text>
                </>
              ) : (
                <>
                  <Ionicons name="time-outline" size={16} color={theme.text} />
                  <Text style={[styles.gradeText, { color: theme.text }]}>
                    Tekshirilmoqda
                  </Text>
                </>
              )}
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="document-text-outline" size={64} color={theme.text} />
      <Text style={[styles.emptyText, { color: theme.text }]}>
        Yuborilgan vazifalar yo'q
      </Text>
      <Text style={[styles.emptytext, { color: theme.text }]}>
        Vazifalarni bajaring va yuboring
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
            Yuborilgan Vazifalar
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
          Yuborilgan Vazifalar
        </Text>
        <View style={styles.backButton} />
      </View>

      {/* List */}
      <FlatList
        data={submissions}
        renderItem={renderAssignmentCard}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={renderEmpty}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
      />

      {/* Detail Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, { backgroundColor: theme.background }]}>
            {/* Modal Header */}
            <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Vazifa Tafsilotlari</Text>
              <TouchableOpacity onPress={closeModal} style={styles.closeButton}>
                <Ionicons name="close" size={28} color={theme.text} />
              </TouchableOpacity>
            </View>

            {/* Modal Content */}
            {detailLoading ? (
              <View style={styles.modalLoading}>
                <ActivityIndicator size="large" color={theme.primary} />
                <Text style={[styles.loadingText, { color: theme.text }]}>Yuklanmoqda...</Text>
              </View>
            ) : selectedSubmission ? (
              <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
                {/* Assignment Info */}
                <View style={[styles.infoSection, { backgroundColor: theme.card, borderColor: theme.border }]}>
                  <View style={styles.infoHeader}>
                    <Ionicons name="document-text" size={24} color={theme.primary} />
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>Vazifa</Text>
                  </View>
                  <Text style={[styles.assignmentTitle, { color: theme.text }]}>
                    {selectedSubmission.assignment?.title}
                  </Text>
                  <Text style={[styles.assignmentDescription, { color: theme.text }]}>
                    {selectedSubmission.assignment?.description}
                  </Text>

                  <View style={styles.assignmentMeta}>
                    <View style={styles.metaItem}>
                      <Ionicons name="calendar-outline" size={16} color={theme.text} />
                      <Text style={[styles.metaText, { color: theme.text }]}>Muddat:</Text>
                      <Text style={[styles.metaValue, { color: theme.primary }]}>
                        {new Date(selectedSubmission.assignment?.due_at).toLocaleDateString('uz-UZ', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </Text>
                    </View>
                    <View style={styles.metaItem}>
                      <Ionicons name="star-outline" size={16} color={theme.text} />
                      <Text style={[styles.metaText, { color: theme.text }]}>Maksimal ball:</Text>
                      <Text style={[styles.metaValue, { color: theme.primary }]}>
                        {selectedSubmission.assignment?.max_points}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Course Info */}
                {selectedSubmission.course_type && (
                  <View style={[styles.infoSection, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <View style={styles.infoHeader}>
                      <Ionicons name="book-outline" size={24} color={theme.primary} />
                      <Text style={[styles.sectionTitle, { color: theme.text }]}>Kurs</Text>
                    </View>
                    <Text style={[styles.courseTitle, { color: theme.text }]}>
                      {selectedSubmission.course_type.course_title}
                    </Text>
                    <Text style={[styles.courseMonth, { color: theme.text }]}>
                      {selectedSubmission.course_type.name}
                    </Text>
                  </View>
                )}

                {/* Submission Info */}
                <View style={[styles.infoSection, { backgroundColor: theme.card, borderColor: theme.border }]}>
                  <View style={styles.infoHeader}>
                    <Ionicons name="checkmark-circle-outline" size={24} color={theme.primary} />
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>Yuborilgan Ma'lumot</Text>
                  </View>

                  <View style={styles.submissionMeta}>
                    <View style={styles.metaItem}>
                      <Ionicons name="time-outline" size={16} color={theme.text} />
                      <Text style={[styles.metaText, { color: theme.text }]}>Yuborilgan vaqt:</Text>
                      <Text style={[styles.metaValue, { color: theme.text }]}>
                        {new Date(selectedSubmission.submitted_at).toLocaleString('uz-UZ', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </Text>
                    </View>
                  </View>

                  {selectedSubmission.text_answer && (
                    <View style={styles.answerContainer}>
                      <Text style={[styles.modalLabel, { color: theme.text }]}>Javob matni:</Text>
                      <Text style={[styles.answerText, { color: theme.text, backgroundColor: theme.background }]}>
                        {selectedSubmission.text_answer}
                      </Text>
                    </View>
                  )}

                  {selectedSubmission.external_link && (
                    <View style={styles.linkContainer}>
                      <Text style={[styles.modalLabel, { color: theme.text }]}>Tashqi havola:</Text>
                      <TouchableOpacity
                        style={[styles.linkButton, { backgroundColor: theme.primary + '20', borderColor: theme.primary }]}
                        onPress={() => openExternalLink(selectedSubmission.external_link)}
                      >
                        <Ionicons name="link" size={20} color={theme.primary} />
                        <Text style={[styles.linkText, { color: theme.primary }]} numberOfLines={1}>
                          {selectedSubmission.external_link}
                        </Text>
                        <Ionicons name="open-outline" size={18} color={theme.primary} />
                      </TouchableOpacity>
                    </View>
                  )}

                  {renderAttachment()}
                </View>

                {/* Grade Info */}
                <View style={[styles.infoSection, { backgroundColor: theme.card, borderColor: theme.border }]}>
                  <View style={styles.infoHeader}>
                    <Ionicons
                      name={selectedSubmission.grade !== null ? "trophy" : "hourglass-outline"}
                      size={24}
                      color={selectedSubmission.grade !== null ? (selectedSubmission.grade >= 60 ? '#4CAF50' : '#f44336') : theme.text}
                    />
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>Natija</Text>
                  </View>

                  {selectedSubmission.grade !== null ? (
                    <View style={styles.gradeInfo}>
                      <View style={[styles.gradeBadge, {
                        backgroundColor: selectedSubmission.grade >= 60 ? '#4CAF50' : '#f44336'
                      }]}>
                        <Text style={styles.gradeValue}>{selectedSubmission.grade}</Text>
                        <Text style={styles.gradeLabel}>ball</Text>
                      </View>
                      {selectedSubmission.feedback && (
                        <View style={styles.feedbackContainer}>
                          <Text style={[styles.modalLabel, { color: theme.text }]}>O'qituvchi izohi:</Text>
                          <Text style={[styles.feedbackText, { color: theme.text, backgroundColor: theme.background }]}>
                            {selectedSubmission.feedback}
                          </Text>
                        </View>
                      )}
                    </View>
                  ) : (
                    <View style={styles.pendingContainer}>
                      <Ionicons name="time-outline" size={48} color={theme.text} />
                      <Text style={[styles.pendingText, { color: theme.text }]}>Tekshirilmoqda</Text>
                      <Text style={[styles.pendingtext, { color: theme.text }]}>
                        Vazifangiz o'qituvchi tomonidan tekshirilmoqda
                      </Text>
                    </View>
                  )}
                </View>
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>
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
  listContainer: {
    padding: 16,
  },
  card: {
    flexDirection: 'row',
    padding: 20,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  cardLeft: {
    marginRight: 12,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardRight: {
    flex: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  typeBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  cardInfo: {
    gap: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  infoText: {
    fontSize: 13,
  },
  gradeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  gradeText: {
    fontSize: 14,
    fontWeight: '600',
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    height: '90%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: 4,
  },
  modalLoading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  infoSection: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  assignmentTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  assignmentDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  assignmentMeta: {
    gap: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 13,
  },
  metaValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  courseTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  courseMonth: {
    fontSize: 14,
  },
  submissionMeta: {
    marginBottom: 12,
  },
  answerContainer: {
    marginTop: 12,
  },
  modalLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  answerText: {
    fontSize: 14,
    lineHeight: 20,
    padding: 12,
    borderRadius: 8,
  },
  linkContainer: {
    marginTop: 12,
  },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  linkText: {
    flex: 1,
    fontSize: 14,
  },
  attachmentContainer: {
    marginTop: 12,
  },
  attachmentImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginBottom: 12,
  },
  downloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 8,
  },
  downloadButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  fileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
  },
  fileName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  fileExtension: {
    fontSize: 12,
    textTransform: 'uppercase',
  },
  gradeInfo: {
    alignItems: 'center',
  },
  gradeBadge: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  gradeValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
  },
  gradeLabel: {
    fontSize: 14,
    color: '#fff',
    marginTop: 4,
  },
  feedbackContainer: {
    width: '100%',
    marginTop: 8,
  },
  feedbackText: {
    fontSize: 14,
    lineHeight: 20,
    padding: 12,
    borderRadius: 8,
  },
  pendingContainer: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  pendingText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 12,
    marginBottom: 8,
  },
  pendingtext: {
    fontSize: 14,
    textAlign: 'center',
  },
});
