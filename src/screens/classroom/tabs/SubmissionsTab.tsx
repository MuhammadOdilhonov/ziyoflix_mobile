// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { useTheme } from '../../../context/ThemeContext';
import { classroomAPI } from '../../../services/apiClassroom';

export default function SubmissionsTabEnhanced({ classroomId, role }) {
  const { theme } = useTheme();
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [grade, setGrade] = useState('');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    loadAllSubmissions();
  }, [classroomId]);

  const loadAllSubmissions = async () => {
    setLoading(true);
    const result = await classroomAPI.getAllSubmissions(classroomId);
    if (result.success) {
      setSubmissions(result.data);
    }
    setLoading(false);
  };

  const handleViewSubmission = (submission) => {
    setSelectedSubmission(submission);
    setGrade(submission.grade?.toString() || '');
    setFeedback(submission.feedback || '');
    setDetailModalVisible(true);
  };

  const handleGradeSubmission = async () => {
    if (!grade.trim()) {
      Alert.alert('Xato', 'Bahoni kiriting');
      return;
    }

    const gradeNum = parseInt(grade);
    if (isNaN(gradeNum) || gradeNum < 0 || gradeNum > selectedSubmission.maxPoints) {
      Alert.alert('Xato', `Baho 0 dan ${selectedSubmission.maxPoints} gacha bo'lishi kerak`);
      return;
    }

    const result = await classroomAPI.gradeSubmission(
      selectedSubmission.id,
      gradeNum,
      feedback
    );

    if (result.success) {
      loadAllSubmissions();
      setDetailModalVisible(false);
      Alert.alert('Muvaffaqiyatli', 'Baho qo\'yildi');
    } else {
      Alert.alert('Xato', result.error);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'graded':
        return '#388e3c';
      case 'submitted':
        return '#f57c00';
      case 'late':
        return '#d32f2f';
      default:
        return '#666';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'graded':
        return 'Baholangan';
      case 'submitted':
        return 'Kutilmoqda';
      case 'late':
        return 'Kechikkan';
      default:
        return 'Topshirilmagan';
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('uz-UZ', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderSubmissionCard = ({ item }) => {
    const statusColor = getStatusColor(item.status);

    return (
      <TouchableOpacity
        style={[styles.submissionCard, { backgroundColor: theme.cardBackground }]}
        onPress={() => handleViewSubmission(item)}
        activeOpacity={0.7}
      >
        <View style={styles.submissionHeader}>
          <View style={styles.studentInfo}>
            <View style={[styles.avatar, { backgroundColor: theme.primary + '20' }]}>
              <Text style={[styles.avatarText, { color: theme.primary }]}>
                {item.studentName.charAt(0)}
              </Text>
            </View>
            <View style={styles.studentDetails}>
              <Text style={[styles.studentName, { color: theme.text }]}>
                {item.studentName}
              </Text>
              <Text style={[styles.assignmentTitle, { color: theme.secondaryText }]}>
                {item.assignmentTitle}
              </Text>
            </View>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusColor + '20' }]}>
            <Text style={[styles.statusText, { color: statusColor }]}>
              {getStatusText(item.status)}
            </Text>
          </View>
        </View>

        <View style={styles.submissionMeta}>
          <View style={styles.metaItem}>
            <Feather name="clock" size={14} color={theme.secondaryText} />
            <Text style={[styles.metaText, { color: theme.secondaryText }]}>
              {formatDate(item.submittedAt)}
            </Text>
          </View>

          {item.status === 'graded' && (
            <View style={styles.metaItem}>
              <Feather name="award" size={14} color="#388e3c" />
              <Text style={[styles.metaText, { color: '#388e3c' }]}>
                {item.grade}/{item.maxPoints}
              </Text>
            </View>
          )}

          {item.hasFile && (
            <View style={styles.metaItem}>
              <Feather name="paperclip" size={14} color={theme.secondaryText} />
              <Text style={[styles.metaText, { color: theme.secondaryText }]}>
                Fayl
              </Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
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
        data={submissions}
        renderItem={renderSubmissionCard}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Feather name="inbox" size={64} color={theme.secondaryText} />
            <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
              Hali topshiriqlar yo'q
            </Text>
          </View>
        }
      />

      {/* Detail Modal */}
      <Modal
        visible={detailModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setDetailModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.cardBackground }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                Topshiriq tafsilotlari
              </Text>
              <TouchableOpacity onPress={() => setDetailModalVisible(false)}>
                <Feather name="x" size={24} color={theme.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              {selectedSubmission && (
                <>
                  {/* Student Info */}
                  <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>O'quvchi</Text>
                    <View style={styles.studentInfoRow}>
                      <View style={[styles.avatarLarge, { backgroundColor: theme.primary + '20' }]}>
                        <Text style={[styles.avatarTextLarge, { color: theme.primary }]}>
                          {selectedSubmission.studentName.charAt(0)}
                        </Text>
                      </View>
                      <View>
                        <Text style={[styles.studentNameLarge, { color: theme.text }]}>
                          {selectedSubmission.studentName}
                        </Text>
                        <Text style={[styles.studentEmail, { color: theme.secondaryText }]}>
                          @{selectedSubmission.studentUsername}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Assignment Info */}
                  <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>Topshiriq</Text>
                    <Text style={[styles.assignmentTitleLarge, { color: theme.text }]}>
                      {selectedSubmission.assignmentTitle}
                    </Text>
                    <View style={styles.infoRow}>
                      <Feather name="calendar" size={16} color={theme.secondaryText} />
                      <Text style={[styles.infoText, { color: theme.secondaryText }]}>
                        Topshirildi: {formatDate(selectedSubmission.submittedAt)}
                      </Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Feather name="award" size={16} color={theme.secondaryText} />
                      <Text style={[styles.infoText, { color: theme.secondaryText }]}>
                        Maksimal ball: {selectedSubmission.maxPoints}
                      </Text>
                    </View>
                  </View>

                  {/* Submission Content */}
                  {selectedSubmission.content && (
                    <View style={styles.section}>
                      <Text style={[styles.sectionTitle, { color: theme.text }]}>Javob</Text>
                      <View style={[styles.contentBox, { backgroundColor: theme.background }]}>
                        <Text style={[styles.contentText, { color: theme.text }]}>
                          {selectedSubmission.content}
                        </Text>
                      </View>
                    </View>
                  )}

                  {/* File Preview */}
                  {selectedSubmission.hasFile && (
                    <View style={styles.section}>
                      <Text style={[styles.sectionTitle, { color: theme.text }]}>Fayl</Text>
                      <TouchableOpacity
                        style={[styles.filePreview, { backgroundColor: theme.background }]}
                        activeOpacity={0.7}
                      >
                        <Feather name="file" size={32} color={theme.primary} />
                        <View style={styles.fileInfo}>
                          <Text style={[styles.fileName, { color: theme.text }]}>
                            {selectedSubmission.fileName || 'topshiriq.pdf'}
                          </Text>
                          <Text style={[styles.fileSize, { color: theme.secondaryText }]}>
                            {selectedSubmission.fileSize || '2.5 MB'}
                          </Text>
                        </View>
                        <Feather name="download" size={20} color={theme.primary} />
                      </TouchableOpacity>
                    </View>
                  )}

                  {/* Grading Section */}
                  <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>Baholash</Text>

                    <View style={styles.inputGroup}>
                      <Text style={[styles.label, { color: theme.text }]}>
                        Ball (0-{selectedSubmission.maxPoints})
                      </Text>
                      <TextInput
                        style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                        placeholder="Baho"
                        placeholderTextColor={theme.secondaryText}
                        value={grade}
                        onChangeText={setGrade}
                        keyboardType="numeric"
                      />
                    </View>

                    <View style={styles.inputGroup}>
                      <Text style={[styles.label, { color: theme.text }]}>Izoh</Text>
                      <TextInput
                        style={[styles.input, styles.textArea, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                        placeholder="O'quvchiga izoh yozing"
                        placeholderTextColor={theme.secondaryText}
                        value={feedback}
                        onChangeText={setFeedback}
                        multiline
                        numberOfLines={4}
                      />
                    </View>
                  </View>
                </>
              )}
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.button, styles.buttonSecondary, { borderColor: theme.border }]}
                onPress={() => setDetailModalVisible(false)}
              >
                <Text style={[styles.buttonText, { color: theme.text }]}>Yopish</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.buttonPrimary, { backgroundColor: theme.primary }]}
                onPress={handleGradeSubmission}
              >
                <Text style={styles.buttonTextPrimary}>Saqlash</Text>
              </TouchableOpacity>
            </View>
          </View>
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
  submissionCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  submissionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  studentInfo: {
    flexDirection: 'row',
    flex: 1,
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
  studentDetails: {
    flex: 1,
  },
  studentName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  assignmentTitle: {
    fontSize: 13,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  submissionMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 64,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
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
  modalBody: {
    padding: 20,
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  studentInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarLarge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  avatarTextLarge: {
    fontSize: 24,
    fontWeight: '600',
  },
  studentNameLarge: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  studentEmail: {
    fontSize: 14,
  },
  assignmentTitleLarge: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
  },
  contentBox: {
    padding: 16,
    borderRadius: 8,
  },
  contentText: {
    fontSize: 14,
    lineHeight: 20,
  },
  filePreview: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    gap: 12,
  },
  fileInfo: {
    flex: 1,
  },
  fileName: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  fileSize: {
    fontSize: 12,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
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
});
