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
import { useNavigation } from '@react-navigation/native';
import Feather from 'react-native-vector-icons/Feather';
import { useTheme } from '../../../context/ThemeContext';
import { classroomAPI } from '../../../services/apiClassroom';

export default function StudentClassworkTab({ classroomId }) {
  const navigation = useNavigation();
  const { theme } = useTheme();
  const [assignments, setAssignments] = useState([]);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedTopics, setExpandedTopics] = useState({});
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    loadData();
  }, [classroomId]);

  const loadData = async () => {
    setLoading(true);
    const [assignmentsResult, topicsResult] = await Promise.all([
      classroomAPI.getAssignments(classroomId),
      classroomAPI.getTopics(classroomId),
    ]);

    if (assignmentsResult.success) {
      setAssignments(assignmentsResult.data);
    }
    if (topicsResult.success) {
      setTopics(topicsResult.data);
    }
    setLoading(false);
  };

  const toggleTopic = (topicId) => {
    setExpandedTopics(prev => ({
      ...prev,
      [topicId]: !prev[topicId]
    }));
  };

  const getItemIcon = (type) => {
    switch (type) {
      case 'assignment':
        return { icon: 'clipboard', color: '#f57c00' };
      case 'quiz':
      case 'test':
        return { icon: 'help-circle', color: '#7b1fa2' };
      case 'material':
        return { icon: 'file-text', color: '#388e3c' };
      case 'question':
        return { icon: 'message-circle', color: '#1976d2' };
      default:
        return { icon: 'file', color: '#666' };
    }
  };

  const formatDueDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const isOverdue = date < now;

    const formatted = date.toLocaleDateString('uz-UZ', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });

    return { formatted, isOverdue };
  };

  const getCountdownText = (targetDate) => {
    const target = new Date(targetDate);
    const diff = target - now;
    if (diff <= 0) return null;

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const handleAssignmentPress = (assignment) => {
    navigation.navigate('ClassworkDetail', {
      itemId: assignment.id,
      itemType: assignment.type,
      topicId: assignment.topicId,
      role: 'student',
      classroomId: classroomId
    });
  };

  const handleSubmitAssignment = async () => {
    if (!submissionText.trim()) {
      Alert.alert('Xato', 'Javobni kiriting');
      return;
    }

    const result = await classroomAPI.submitAssignment(selectedAssignment.id, {
      text: submissionText,
    });

    if (result.success) {
      setAssignmentModalVisible(false);
      setSubmissionText('');
      Alert.alert('Muvaffaqiyatli', 'Vazifa topshirildi');
      loadData();
    } else {
      Alert.alert('Xato', result.error);
    }
  };

  const handleSubmitTest = async () => {
    const answeredCount = Object.keys(testAnswers).length;
    if (answeredCount < testQuestions.length) {
      Alert.alert('Xato', 'Barcha savollarga javob bering');
      return;
    }

    const result = await classroomAPI.submitTest(selectedAssignment.id, testAnswers);

    if (result.success) {
      setTestModalVisible(false);
      setTestAnswers({});
      Alert.alert(
        'Test yakunlandi',
        `Natija: ${result.data.earnedPoints}/${result.data.totalPoints}\nFoiz: ${result.data.percentage.toFixed(1)}%`
      );
      loadData();
    } else {
      Alert.alert('Xato', result.error);
    }
  };

  const handleDownloadMaterial = () => {
    Alert.alert('Yuklab olish', 'Material yuklab olinmoqda...');
    setMaterialModalVisible(false);
  };

  const handleSubmitQuestion = async () => {
    if (!submissionText.trim()) {
      Alert.alert('Xato', 'Javobni kiriting');
      return;
    }

    const result = await classroomAPI.submitQuestionAnswer(selectedAssignment.id, submissionText);

    if (result.success) {
      setQuestionModalVisible(false);
      setSubmissionText('');
      Alert.alert('Muvaffaqiyatli', 'Javob yuborildi');
      loadData();
    } else {
      Alert.alert('Xato', result.error);
    }
  };

  const renderTopic = ({ item }) => {
    const allItems = [
      ...(item.materials || []),
      ...(item.assignments || []),
      ...(item.questions || []),
      ...(item.tests || [])
    ];

    const isExpanded = expandedTopics[item.id];

    return (
      <View style={[styles.topicCard, { backgroundColor: theme.cardBackground }]}>
        <TouchableOpacity
          style={styles.topicHeader}
          onPress={() => toggleTopic(item.id)}
          activeOpacity={0.7}
        >
          <View style={[styles.topicIcon, { backgroundColor: theme.primary + '20' }]}>
            <Text style={[styles.topicNumber, { color: theme.primary }]}>{item.order}</Text>
          </View>
          <Text style={[styles.topicTitle, { color: theme.text }]}>{item.name}</Text>
          <Text style={[styles.topicCount, { color: theme.secondaryText }]}>
            {allItems.length}
          </Text>
          <Feather
            name={isExpanded ? "chevron-up" : "chevron-down"}
            size={20}
            color={theme.secondaryText}
            style={{ marginLeft: 8 }}
          />
        </TouchableOpacity>

        {isExpanded && allItems.length > 0 && (
          <View style={styles.topicAssignments}>
            {allItems.map((assignment) => {
              const iconData = getItemIcon(assignment.type);
              const dueInfo = assignment.dueDate ? formatDueDate(assignment.dueDate) : null;
              const isSubmitted = assignment.isSubmitted;

              // Time logic for tests
              const isQuiz = assignment.type === 'test' || assignment.type === 'quiz';
              const startDate = assignment.startDate ? new Date(assignment.startDate) : null;
              const endDate = assignment.endDate ? new Date(assignment.endDate) : null;

              const isNotStarted = isQuiz && startDate && now < startDate;
              const isEnded = isQuiz && endDate && now > endDate;

              // Time logic for assignments
              const isOverdue = assignment.type === 'assignment' && dueInfo?.isOverdue && !isSubmitted;

              const isLocked = isNotStarted || isEnded || isOverdue;

              return (
                <TouchableOpacity
                  key={`${assignment.type}-${assignment.id}`}
                  style={[
                    styles.assignmentItem,
                    { backgroundColor: theme.background },
                    isLocked && { opacity: 0.7, borderColor: theme.border, borderWidth: 1, borderStyle: 'dotted' }
                  ]}
                  onPress={() => handleAssignmentPress(assignment)}
                  activeOpacity={0.7}
                >
                  <View style={[
                    styles.assignmentIcon,
                    { backgroundColor: isLocked ? '#f1f5f9' : iconData.color + '15' }
                  ]}>
                    <Feather
                      name={isNotStarted ? 'clock' : (isEnded || isOverdue ? 'lock' : iconData.icon)}
                      size={18}
                      color={isLocked ? '#94a3b8' : iconData.color}
                    />
                  </View>
                  <View style={styles.assignmentInfo}>
                    <Text style={[
                      styles.assignmentTitle,
                      { color: theme.text },
                      isLocked && { color: theme.secondaryText }
                    ]} numberOfLines={1}>
                      {assignment.title}
                    </Text>
                    <View style={styles.assignmentMeta}>
                      {isNotStarted ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Text style={{ fontSize: 11, color: theme.primary, fontWeight: '700' }}>
                            {getCountdownText(assignment.startDate)}
                          </Text>
                          <Text style={{ fontSize: 10, color: '#94a3b8' }}>qoldi</Text>
                        </View>
                      ) : isEnded || isOverdue ? (
                        <Text style={{ fontSize: 11, color: '#ef4444', fontWeight: 'bold' }}>
                          Vaqt tugagan
                        </Text>
                      ) : (
                        <>
                          {dueInfo && (
                            <>
                              <Feather
                                name="clock"
                                size={12}
                                color={dueInfo.isOverdue ? '#d32f2f' : theme.secondaryText}
                              />
                              <Text style={[
                                styles.metaText,
                                { color: dueInfo.isOverdue ? '#d32f2f' : theme.secondaryText }
                              ]}>
                                {dueInfo.formatted}
                              </Text>
                            </>
                          )}
                          {assignment.points && (
                            <>
                              <Feather name="award" size={12} color={theme.secondaryText} style={{ marginLeft: 12 }} />
                              <Text style={[styles.metaText, { color: theme.secondaryText }]}>
                                {assignment.points} ball
                              </Text>
                            </>
                          )}
                        </>
                      )}
                    </View>
                  </View>
                  {isSubmitted ? (
                    <View style={[styles.statusBadge, { backgroundColor: '#388e3c15' }]}>
                      <Feather name="check" size={14} color="#388e3c" />
                    </View>
                  ) : (
                    <Feather name="chevron-right" size={18} color={isLocked ? '#cbd5e1' : theme.secondaryText} />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}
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
        data={topics}
        renderItem={renderTopic}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Feather name="book-open" size={64} color={theme.secondaryText} />
            <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
              Hali darslar yo'q
            </Text>
          </View>
        }
      />

      {/* Assignment Modal - Vazifa */}
      <Modal
        visible={assignmentModalVisible}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setAssignmentModalVisible(false)}
      >
        <View style={[styles.modalContainer, { backgroundColor: theme.background }]}>
          <View style={[styles.modalHeader, { backgroundColor: theme.cardBackground, borderBottomColor: theme.border }]}>
            <TouchableOpacity onPress={() => setAssignmentModalVisible(false)}>
              <Feather name="arrow-left" size={24} color={theme.text} />
            </TouchableOpacity>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Vazifa topshirish</Text>
            <View style={{ width: 24 }} />
          </View>

          <ScrollView style={styles.modalContent}>
            {selectedAssignment && (
              <>
                <View style={[styles.infoCard, { backgroundColor: theme.cardBackground }]}>
                  <View style={[styles.typeIconLarge, { backgroundColor: '#f57c0020' }]}>
                    <Feather name="clipboard" size={32} color="#f57c00" />
                  </View>
                  <Text style={[styles.assignmentTitleLarge, { color: theme.text }]}>
                    {selectedAssignment.title}
                  </Text>
                  {selectedAssignment.description && (
                    <Text style={[styles.description, { color: theme.secondaryText }]}>
                      {selectedAssignment.description}
                    </Text>
                  )}
                  {selectedAssignment.points && (
                    <View style={styles.pointsBadge}>
                      <Feather name="award" size={16} color={theme.primary} />
                      <Text style={[styles.pointsText, { color: theme.primary }]}>
                        {selectedAssignment.points} ball
                      </Text>
                    </View>
                  )}
                </View>

                <View style={[styles.inputCard, { backgroundColor: theme.cardBackground }]}>
                  <Text style={[styles.label, { color: theme.text }]}>Javobingiz</Text>
                  <TextInput
                    style={[styles.textArea, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                    placeholder="Javobingizni yozing..."
                    placeholderTextColor={theme.secondaryText}
                    value={submissionText}
                    onChangeText={setSubmissionText}
                    multiline
                    numberOfLines={8}
                  />
                </View>
              </>
            )}
          </ScrollView>

          <View style={[styles.modalFooter, { backgroundColor: theme.cardBackground, borderTopColor: theme.border }]}>
            <TouchableOpacity
              style={[styles.button, styles.buttonSecondary, { borderColor: theme.border }]}
              onPress={() => setAssignmentModalVisible(false)}
            >
              <Text style={[styles.buttonText, { color: theme.text }]}>Bekor qilish</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.buttonPrimary, { backgroundColor: theme.primary }]}
              onPress={handleSubmitAssignment}
            >
              <Text style={styles.buttonTextPrimary}>Topshirish</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Test Modal */}
      <Modal
        visible={testModalVisible}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setTestModalVisible(false)}
      >
        <View style={[styles.modalContainer, { backgroundColor: theme.background }]}>
          <View style={[styles.modalHeader, { backgroundColor: theme.cardBackground, borderBottomColor: theme.border }]}>
            <TouchableOpacity onPress={() => setTestModalVisible(false)}>
              <Feather name="arrow-left" size={24} color={theme.text} />
            </TouchableOpacity>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Test</Text>
            <View style={{ width: 24 }} />
          </View>

          <ScrollView style={styles.modalContent}>
            {selectedAssignment && (
              <>
                <View style={[styles.infoCard, { backgroundColor: theme.cardBackground }]}>
                  <View style={[styles.typeIconLarge, { backgroundColor: '#7b1fa220' }]}>
                    <Feather name="help-circle" size={32} color="#7b1fa2" />
                  </View>
                  <Text style={[styles.assignmentTitleLarge, { color: theme.text }]}>
                    {selectedAssignment.title}
                  </Text>
                  <View style={styles.testInfo}>
                    <View style={styles.testInfoItem}>
                      <Feather name="list" size={16} color={theme.primary} />
                      <Text style={[styles.testInfoText, { color: theme.secondaryText }]}>
                        {testQuestions.length} ta savol
                      </Text>
                    </View>
                    <View style={styles.testInfoItem}>
                      <Feather name="award" size={16} color={theme.primary} />
                      <Text style={[styles.testInfoText, { color: theme.secondaryText }]}>
                        {selectedAssignment.points} ball
                      </Text>
                    </View>
                  </View>
                </View>

                {testQuestions.map((question, index) => (
                  <View key={question.id} style={[styles.questionCard, { backgroundColor: theme.cardBackground }]}>
                    <View style={styles.questionHeader}>
                      <View style={[styles.questionNumber, { backgroundColor: theme.primary }]}>
                        <Text style={styles.questionNumberText}>{index + 1}</Text>
                      </View>
                      <Text style={[styles.questionText, { color: theme.text }]}>
                        {question.question}
                      </Text>
                    </View>

                    <View style={styles.optionsContainer}>
                      {question.options.map((option, optIndex) => (
                        <TouchableOpacity
                          key={optIndex}
                          style={[
                            styles.option,
                            { backgroundColor: theme.background, borderColor: theme.border },
                            testAnswers[question.id] === optIndex && {
                              backgroundColor: theme.primary + '20',
                              borderColor: theme.primary
                            }
                          ]}
                          onPress={() => setTestAnswers({ ...testAnswers, [question.id]: optIndex })}
                        >
                          <View style={[
                            styles.radio,
                            { borderColor: theme.border },
                            testAnswers[question.id] === optIndex && {
                              backgroundColor: theme.primary,
                              borderColor: theme.primary
                            }
                          ]}>
                            {testAnswers[question.id] === optIndex && (
                              <Feather name="check" size={14} color="#fff" />
                            )}
                          </View>
                          <Text style={[styles.optionText, { color: theme.text }]}>
                            {option}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                ))}
              </>
            )}
          </ScrollView>

          <View style={[styles.modalFooter, { backgroundColor: theme.cardBackground, borderTopColor: theme.border }]}>
            <TouchableOpacity
              style={[styles.button, styles.buttonSecondary, { borderColor: theme.border }]}
              onPress={() => setTestModalVisible(false)}
            >
              <Text style={[styles.buttonText, { color: theme.text }]}>Bekor qilish</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.buttonPrimary, { backgroundColor: theme.primary }]}
              onPress={handleSubmitTest}
            >
              <Text style={styles.buttonTextPrimary}>Yakunlash</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Material Modal */}
      <Modal
        visible={materialModalVisible}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setMaterialModalVisible(false)}
      >
        <View style={[styles.modalContainer, { backgroundColor: theme.background }]}>
          <View style={[styles.modalHeader, { backgroundColor: theme.cardBackground, borderBottomColor: theme.border }]}>
            <TouchableOpacity onPress={() => setMaterialModalVisible(false)}>
              <Feather name="arrow-left" size={24} color={theme.text} />
            </TouchableOpacity>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Material</Text>
            <View style={{ width: 24 }} />
          </View>

          <ScrollView style={styles.modalContent}>
            {selectedAssignment && (
              <>
                <View style={[styles.infoCard, { backgroundColor: theme.cardBackground }]}>
                  <View style={[styles.typeIconLarge, { backgroundColor: '#388e3c20' }]}>
                    <Feather name="file-text" size={48} color="#388e3c" />
                  </View>
                  <Text style={[styles.assignmentTitleLarge, { color: theme.text }]}>
                    {selectedAssignment.title}
                  </Text>
                  {selectedAssignment.description && (
                    <Text style={[styles.description, { color: theme.secondaryText }]}>
                      {selectedAssignment.description}
                    </Text>
                  )}
                </View>

                <TouchableOpacity
                  style={[styles.downloadButton, { backgroundColor: theme.primary }]}
                  onPress={handleDownloadMaterial}
                >
                  <Feather name="download" size={20} color="#fff" />
                  <Text style={styles.downloadButtonText}>Yuklab olish</Text>
                </TouchableOpacity>

                <View style={[styles.infoBox, { backgroundColor: theme.cardBackground }]}>
                  <Feather name="info" size={20} color={theme.primary} />
                  <Text style={[styles.infoText, { color: theme.secondaryText }]}>
                    Materialni yuklab olib o'rganishingiz mumkin
                  </Text>
                </View>
              </>
            )}
          </ScrollView>
        </View>
      </Modal>

      {/* Question Modal */}
      <Modal
        visible={questionModalVisible}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setQuestionModalVisible(false)}
      >
        <View style={[styles.modalContainer, { backgroundColor: theme.background }]}>
          <View style={[styles.modalHeader, { backgroundColor: theme.cardBackground, borderBottomColor: theme.border }]}>
            <TouchableOpacity onPress={() => setQuestionModalVisible(false)}>
              <Feather name="arrow-left" size={24} color={theme.text} />
            </TouchableOpacity>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Savolga javob</Text>
            <View style={{ width: 24 }} />
          </View>

          <ScrollView style={styles.modalContent}>
            {selectedAssignment && (
              <>
                <View style={[styles.infoCard, { backgroundColor: theme.cardBackground }]}>
                  <View style={[styles.typeIconLarge, { backgroundColor: '#1976d220' }]}>
                    <Feather name="message-circle" size={32} color="#1976d2" />
                  </View>
                  <Text style={[styles.assignmentTitleLarge, { color: theme.text }]}>
                    {selectedAssignment.title}
                  </Text>
                  {selectedAssignment.description && (
                    <Text style={[styles.description, { color: theme.secondaryText }]}>
                      {selectedAssignment.description}
                    </Text>
                  )}
                </View>

                <View style={[styles.inputCard, { backgroundColor: theme.cardBackground }]}>
                  <Text style={[styles.label, { color: theme.text }]}>Javobingiz</Text>
                  <TextInput
                    style={[styles.textArea, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                    placeholder="Javobingizni yozing..."
                    placeholderTextColor={theme.secondaryText}
                    value={submissionText}
                    onChangeText={setSubmissionText}
                    multiline
                    numberOfLines={8}
                  />
                </View>
              </>
            )}
          </ScrollView>

          <View style={[styles.modalFooter, { backgroundColor: theme.cardBackground, borderTopColor: theme.border }]}>
            <TouchableOpacity
              style={[styles.button, styles.buttonSecondary, { borderColor: theme.border }]}
              onPress={() => setQuestionModalVisible(false)}
            >
              <Text style={[styles.buttonText, { color: theme.text }]}>Bekor qilish</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.buttonPrimary, { backgroundColor: theme.primary }]}
              onPress={handleSubmitQuestion}
            >
              <Text style={styles.buttonTextPrimary}>Yuborish</Text>
            </TouchableOpacity>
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
  topicCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  topicHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  topicIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  topicNumber: {
    fontSize: 16,
    fontWeight: '700',
  },
  topicTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
  },
  topicCount: {
    fontSize: 14,
    fontWeight: '600',
  },
  topicAssignments: {
    marginTop: 12,
    gap: 8,
  },
  assignmentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 12,
  },
  assignmentIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  assignmentInfo: {
    flex: 1,
  },
  assignmentTitle: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  assignmentMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 11,
  },
  statusBadge: {
    padding: 8,
    borderRadius: 20,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 64,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 16,
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
    borderTopWidth: 1,
  },
  infoCard: {
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
    alignItems: 'center',
  },
  typeIconLarge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  assignmentTitleLarge: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
    textAlign: 'center',
  },
  pointsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  pointsText: {
    fontSize: 14,
    fontWeight: '600',
  },
  inputCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    minHeight: 150,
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
  testInfo: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 8,
  },
  testInfoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  testInfoText: {
    fontSize: 13,
  },
  questionCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  questionHeader: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  questionNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  questionNumberText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  questionText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
  },
  optionsContainer: {
    gap: 10,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 2,
    gap: 12,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  optionText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  downloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
    marginBottom: 16,
  },
  downloadButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  infoBox: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
});
