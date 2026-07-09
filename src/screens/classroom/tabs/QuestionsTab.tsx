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
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { useTheme } from '../../../context/ThemeContext';
import { classroomAPI } from '../../../services/apiClassroom';

export default function QuestionsTabEnhanced({ classroomId, role }) {
  const { theme } = useTheme();
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [askModalVisible, setAskModalVisible] = useState(false);
  const [answerModalVisible, setAnswerModalVisible] = useState(false);
  const [selectedQuestion, setSelectedQuestion] = useState(null);
  const [questionText, setQuestionText] = useState('');
  const [answerText, setAnswerText] = useState('');

  useEffect(() => {
    loadQuestions();
  }, [classroomId]);

  const loadQuestions = async () => {
    setLoading(true);
    const result = await classroomAPI.getQuestions(classroomId);
    if (result.success) {
      setQuestions(result.data);
    }
    setLoading(false);
  };

  const handleAskQuestion = async () => {
    if (!questionText.trim()) {
      Alert.alert('Xato', 'Savolni kiriting');
      return;
    }

    const result = await classroomAPI.askQuestion(classroomId, questionText);

    if (result.success) {
      setQuestions([result.data, ...questions]);
      setAskModalVisible(false);
      setQuestionText('');
      Alert.alert('Muvaffaqiyatli', 'Savol yuborildi');
    } else {
      Alert.alert('Xato', result.error);
    }
  };

  const handleAnswerQuestion = async () => {
    if (!answerText.trim()) {
      Alert.alert('Xato', 'Javobni kiriting');
      return;
    }

    const result = await classroomAPI.answerQuestion(selectedQuestion.id, answerText);

    if (result.success) {
      loadQuestions();
      setAnswerModalVisible(false);
      setAnswerText('');
      Alert.alert('Muvaffaqiyatli', 'Javob yuborildi');
    } else {
      Alert.alert('Xato', result.error);
    }
  };

  const handleQuestionPress = (question) => {
    if (role === 'teacher' && !question.answer) {
      setSelectedQuestion(question);
      setAnswerModalVisible(true);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Hozir';
    if (diffMins < 60) return `${diffMins} daqiqa oldin`;
    if (diffHours < 24) return `${diffHours} soat oldin`;
    if (diffDays < 7) return `${diffDays} kun oldin`;

    return date.toLocaleDateString('uz-UZ', {
      day: 'numeric',
      month: 'short',
    });
  };

  const renderQuestion = ({ item }) => {
    const hasAnswer = !!item.answer;

    return (
      <TouchableOpacity
        style={[styles.questionCard, { backgroundColor: theme.cardBackground }]}
        onPress={() => handleQuestionPress(item)}
        activeOpacity={0.7}
      >
        {/* Question Header */}
        <View style={styles.questionHeader}>
          <View style={styles.studentInfo}>
            <View style={[styles.avatar, { backgroundColor: theme.primary + '20' }]}>
              <Text style={[styles.avatarText, { color: theme.primary }]}>
                {(item.studentName || '?').charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.studentDetails}>
              <Text style={[styles.studentName, { color: theme.text }]}>
                {item.studentName}
              </Text>
              <Text style={[styles.timeText, { color: theme.secondaryText }]}>
                {formatDate(item.createdAt)}
              </Text>
            </View>
          </View>
          <View style={[
            styles.statusBadge,
            { backgroundColor: hasAnswer ? '#388e3c20' : '#f57c0020' }
          ]}>
            <Feather
              name={hasAnswer ? "check-circle" : "clock"}
              size={14}
              color={hasAnswer ? '#388e3c' : '#f57c00'}
            />
            <Text style={[
              styles.statusText,
              { color: hasAnswer ? '#388e3c' : '#f57c00' }
            ]}>
              {hasAnswer ? 'Javoblangan' : 'Kutilmoqda'}
            </Text>
          </View>
        </View>

        {/* Question Text */}
        <View style={[styles.questionContent, { backgroundColor: theme.background }]}>
          <Feather name="help-circle" size={18} color={theme.primary} style={{ marginRight: 8 }} />
          <Text style={[styles.questionText, { color: theme.text }]}>
            {item.question}
          </Text>
        </View>

        {/* Answer */}
        {hasAnswer && (
          <View style={styles.answerSection}>
            <View style={styles.answerHeader}>
              <View style={[styles.teacherBadge, { backgroundColor: theme.primary + '20' }]}>
                <Feather name="user-check" size={14} color={theme.primary} />
                <Text style={[styles.teacherBadgeText, { color: theme.primary }]}>
                  O'qituvchi
                </Text>
              </View>
              <Text style={[styles.answerTime, { color: theme.secondaryText }]}>
                {formatDate(item.answeredAt)}
              </Text>
            </View>
            <Text style={[styles.answerText, { color: theme.text }]}>
              {item.answer}
            </Text>
          </View>
        )}

        {/* Action for Teacher */}
        {role === 'teacher' && !hasAnswer && (
          <View style={styles.actionHint}>
            <Feather name="message-circle" size={14} color={theme.primary} />
            <Text style={[styles.actionHintText, { color: theme.primary }]}>
              Javob berish uchun bosing
            </Text>
          </View>
        )}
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
        data={questions}
        renderItem={renderQuestion}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Feather name="message-circle" size={64} color={theme.secondaryText} />
            <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
              Hali savollar yo'q
            </Text>
            {role === 'student' && (
              <Text style={[styles.emptyHint, { color: theme.secondaryText }]}>
                "+" tugmasini bosib savol bering
              </Text>
            )}
          </View>
        }
      />

      {/* FAB for Students */}
      {role === 'student' && (
        <TouchableOpacity
          style={[styles.fab, { backgroundColor: theme.primary }]}
          onPress={() => setAskModalVisible(true)}
        >
          <Feather name="plus" size={24} color="#fff" />
        </TouchableOpacity>
      )}

      {/* Ask Question Modal */}
      <Modal
        visible={askModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setAskModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.cardBackground }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                Savol berish
              </Text>
              <TouchableOpacity onPress={() => setAskModalVisible(false)}>
                <Feather name="x" size={24} color={theme.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.text }]}>
                  Savolingizni yozing
                </Text>
                <TextInput
                  style={[styles.textArea, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                  placeholder="O'qituvchidan nimani so'ramoqchisiz?"
                  placeholderTextColor={theme.secondaryText}
                  value={questionText}
                  onChangeText={setQuestionText}
                  multiline
                  numberOfLines={6}
                />
                <Text style={[styles.hint, { color: theme.secondaryText }]}>
                  Savolingiz barcha sinfdoshlarga ko'rinadi
                </Text>
              </View>
            </View>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.button, styles.buttonSecondary, { borderColor: theme.border }]}
                onPress={() => setAskModalVisible(false)}
              >
                <Text style={[styles.buttonText, { color: theme.text }]}>Bekor qilish</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.buttonPrimary, { backgroundColor: theme.primary }]}
                onPress={handleAskQuestion}
              >
                <Text style={styles.buttonTextPrimary}>Yuborish</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Answer Modal */}
      <Modal
        visible={answerModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setAnswerModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.cardBackground }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                Javob berish
              </Text>
              <TouchableOpacity onPress={() => setAnswerModalVisible(false)}>
                <Feather name="x" size={24} color={theme.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              {selectedQuestion && (
                <>
                  {/* Original Question */}
                  <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>SAVOL</Text>
                    <View style={[styles.originalQuestion, { backgroundColor: theme.background }]}>
                      <View style={styles.questionerInfo}>
                        <View style={[styles.avatarSmall, { backgroundColor: theme.primary + '20' }]}>
                          <Text style={[styles.avatarTextSmall, { color: theme.primary }]}>
                            {(selectedQuestion.studentName || '?').charAt(0).toUpperCase()}
                          </Text>
                        </View>
                        <Text style={[styles.questionerName, { color: theme.text }]}>
                          {selectedQuestion.studentName}
                        </Text>
                      </View>
                      <Text style={[styles.originalQuestionText, { color: theme.text }]}>
                        {selectedQuestion.question}
                      </Text>
                    </View>
                  </View>

                  {/* Answer Input */}
                  <View style={styles.inputGroup}>
                    <Text style={[styles.label, { color: theme.text }]}>
                      Javobingiz
                    </Text>
                    <TextInput
                      style={[styles.textArea, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                      placeholder="Javobingizni yozing..."
                      placeholderTextColor={theme.secondaryText}
                      value={answerText}
                      onChangeText={setAnswerText}
                      multiline
                      numberOfLines={6}
                    />
                  </View>
                </>
              )}
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.button, styles.buttonSecondary, { borderColor: theme.border }]}
                onPress={() => setAnswerModalVisible(false)}
              >
                <Text style={[styles.buttonText, { color: theme.text }]}>Bekor qilish</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.buttonPrimary, { backgroundColor: theme.primary }]}
                onPress={handleAnswerQuestion}
              >
                <Text style={styles.buttonTextPrimary}>Javob berish</Text>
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
  questionCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  questionHeader: {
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
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  timeText: {
    fontSize: 12,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  questionContent: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  questionText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
  },
  answerSection: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
    paddingTop: 12,
  },
  answerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  teacherBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  teacherBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  answerTime: {
    fontSize: 11,
  },
  answerText: {
    fontSize: 14,
    lineHeight: 20,
  },
  actionHint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
    gap: 6,
  },
  actionHintText: {
    fontSize: 13,
    fontWeight: '500',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 64,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 16,
  },
  emptyHint: {
    fontSize: 14,
    marginTop: 8,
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
  modalContent: {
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
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  originalQuestion: {
    padding: 12,
    borderRadius: 8,
  },
  questionerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  avatarSmall: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  avatarTextSmall: {
    fontSize: 14,
    fontWeight: '600',
  },
  questionerName: {
    fontSize: 13,
    fontWeight: '500',
  },
  originalQuestionText: {
    fontSize: 14,
    lineHeight: 20,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    minHeight: 120,
    textAlignVertical: 'top',
  },
  hint: {
    fontSize: 12,
    marginTop: 6,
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
