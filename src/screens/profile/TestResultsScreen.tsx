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
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../context/ThemeContext';
import { useNavigation } from '@react-navigation/native';
import { getTestResults, getTestResultDetail } from '../../services/apiProfile';

export default function TestResultsScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation();
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedResult, setSelectedResult] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await getTestResults();
      console.log('📊 TEST RESULTS:', JSON.stringify(data, null, 2));
      setResults(data.results || []);
    } catch (error) {
      console.error('❌ Error loading test results:', error);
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

  const openTestDetail = async (resultId) => {
    try {
      setDetailLoading(true);
      setModalVisible(true);
      const detail = await getTestResultDetail(resultId);
      console.log('📊 TEST DETAIL:', JSON.stringify(detail, null, 2));
      setSelectedResult(detail);
    } catch (error) {
      console.error('❌ Error loading test detail:', error);
      Alert.alert('Xato', 'Test natijalarini yuklashda xatolik yuz berdi');
      setModalVisible(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const closeModal = () => {
    setModalVisible(false);
    setSelectedResult(null);
  };

  const renderTestCard = ({ item }) => {
    const isPassed = item.is_passed;
    const statusColor = isPassed ? '#4CAF50' : '#f44336';
    const statusIcon = isPassed ? 'checkmark-circle' : 'close-circle';

    return (
      <TouchableOpacity
        style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}
        onPress={() => openTestDetail(item.result_id)}
        activeOpacity={0.7}
      >
        <View style={styles.cardLeft}>
          <View style={[styles.iconContainer, { backgroundColor: statusColor + '20' }]}>
            <Ionicons name={statusIcon} size={32} color={statusColor} />
          </View>
        </View>

        <View style={styles.cardRight}>
          <View style={styles.cardHeader}>
            <Text style={[styles.testId, { color: theme.text }]}>
              Test #{item.test_id}
            </Text>
            <View style={[styles.typeBadge, { backgroundColor: item.type === 'video' ? '#2196F3' : '#9C27B0' }]}>
              <Text style={styles.typeBadgeText}>
                {item.type === 'video' ? 'Video' : 'Kurs'}
              </Text>
            </View>
          </View>

          <View style={styles.scoreContainer}>
            <View style={styles.scoreRow}>
              <Text style={[styles.scoreLabel, { color: theme.text }]}>Ball:</Text>
              <Text style={[styles.scoreValue, { color: statusColor }]}>
                {item.score} / 100
              </Text>
            </View>
            <View style={styles.scoreRow}>
              <Text style={[styles.scoreLabel, { color: theme.text }]}>O'tish bali:</Text>
              <Text style={[styles.scoreValue, { color: theme.text }]}>
                {item.pass_score}
              </Text>
            </View>
          </View>

          <View style={styles.cardInfo}>
            <View style={styles.infoRow}>
              <Ionicons name="repeat-outline" size={14} color={theme.text} />
              <Text style={[styles.infoText, { color: theme.text }]}>
                {item.attempt}-urinish
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="calendar-outline" size={14} color={theme.text} />
              <Text style={[styles.infoText, { color: theme.text }]}>
                {new Date(item.completed_at).toLocaleDateString('uz-UZ', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </Text>
            </View>
          </View>

          <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
            <Text style={styles.statusText}>
              {isPassed ? '✓ O\'tdi' : '✗ O\'tmadi'}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="clipboard-outline" size={64} color={theme.text} />
      <Text style={[styles.emptyText, { color: theme.text }]}>
        Test natijalari yo'q
      </Text>
      <Text style={[styles.emptytext, { color: theme.text }]}>
        Testlarni bajaring va natijalarni ko'ring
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
            Test Natijalari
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
          Test Natijalari
        </Text>
        <View style={styles.backButton} />
      </View>

      {/* List */}
      <FlatList
        data={results}
        renderItem={renderTestCard}
        keyExtractor={(item) => `${item.type}-${item.result_id}`}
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
              <Text style={[styles.modalTitle, { color: theme.text }]}>Test Natijalari</Text>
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
            ) : selectedResult ? (
              <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
                {/* Test Info */}
                <View style={[styles.infoSection, { backgroundColor: theme.card, borderColor: theme.border }]}>
                  <View style={styles.infoHeader}>
                    <Ionicons
                      name={selectedResult.score >= 70 ? "trophy" : "ribbon"}
                      size={24}
                      color={selectedResult.score >= 70 ? '#FFD700' : theme.primary}
                    />
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>Test Ma'lumotlari</Text>
                  </View>

                  <Text style={[styles.testTitle, { color: theme.text }]}>
                    {selectedResult.test_title}
                  </Text>

                  {selectedResult.course_video && (
                    <View style={[styles.videoInfo, { backgroundColor: theme.background }]}>
                      <Ionicons name="play-circle-outline" size={20} color={theme.primary} />
                      <Text style={[styles.videoTitle, { color: theme.text }]}>
                        {selectedResult.course_video.title}
                      </Text>
                    </View>
                  )}

                  <View style={styles.testMeta}>
                    <View style={styles.metaRow}>
                      <Ionicons name="time-outline" size={16} color={theme.text} />
                      <Text style={[styles.metaLabel, { color: theme.text }]}>Boshlangan:</Text>
                      <Text style={[styles.metaValue, { color: theme.text }]}>
                        {new Date(selectedResult.started_at).toLocaleString('uz-UZ', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </Text>
                    </View>
                    <View style={styles.metaRow}>
                      <Ionicons name="checkmark-done-outline" size={16} color={theme.text} />
                      <Text style={[styles.metaLabel, { color: theme.text }]}>Tugatilgan:</Text>
                      <Text style={[styles.metaValue, { color: theme.text }]}>
                        {new Date(selectedResult.completed_at).toLocaleString('uz-UZ', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </Text>
                    </View>
                    <View style={styles.metaRow}>
                      <Ionicons name="repeat-outline" size={16} color={theme.text} />
                      <Text style={[styles.metaLabel, { color: theme.text }]}>Urinish:</Text>
                      <Text style={[styles.metaValue, { color: theme.primary }]}>
                        {selectedResult.attempt}-urinish
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Score Section */}
                <View style={[styles.infoSection, { backgroundColor: theme.card, borderColor: theme.border }]}>
                  <View style={styles.scoreHeader}>
                    <View style={[styles.scoreBadge, {
                      backgroundColor: selectedResult.score >= 70 ? '#4CAF50' : selectedResult.score >= 50 ? '#FF9800' : '#f44336'
                    }]}>
                      <Text style={styles.ModalscoreValue}>{selectedResult.score}</Text>
                      <Text style={styles.ModalscoreLabel}>ball</Text>
                    </View>
                    <View style={styles.scoreStats}>
                      <View style={styles.statItem}>
                        <Text style={[styles.statLabel, { color: theme.text }]}>Jami savollar</Text>
                        <Text style={[styles.statValue, { color: theme.text }]}>
                          {selectedResult.questions?.length || 0}
                        </Text>
                      </View>
                      <View style={styles.statItem}>
                        <Text style={[styles.statLabel, { color: theme.text }]}>To'g'ri javoblar</Text>
                        <Text style={[styles.statValue, { color: '#4CAF50' }]}>
                          {selectedResult.questions?.filter(q => q.is_correct).length || 0}
                        </Text>
                      </View>
                      <View style={styles.statItem}>
                        <Text style={[styles.statLabel, { color: theme.text }]}>Noto'g'ri javoblar</Text>
                        <Text style={[styles.statValue, { color: '#f44336' }]}>
                          {selectedResult.questions?.filter(q => !q.is_correct).length || 0}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>

                {/* Questions Section */}
                <View style={[styles.infoSection, { backgroundColor: theme.card, borderColor: theme.border }]}>
                  <View style={styles.infoHeader}>
                    <Ionicons name="list-outline" size={24} color={theme.primary} />
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>Savollar va Javoblar</Text>
                  </View>

                  {selectedResult.questions?.map((question, index) => (
                    <View
                      key={question.question_id}
                      style={[styles.questionCard, {
                        backgroundColor: theme.background,
                        borderColor: question.is_correct ? '#4CAF50' : '#f44336',
                      }]}
                    >
                      {/* Question Header */}
                      <View style={styles.questionHeader}>
                        <View style={styles.questionNumber}>
                          <Text style={[styles.questionNumberText, { color: theme.text }]}>
                            {question.order}
                          </Text>
                        </View>
                        <View style={[styles.questionStatus, {
                          backgroundColor: question.is_correct ? '#4CAF50' : '#f44336'
                        }]}>
                          <Ionicons
                            name={question.is_correct ? "checkmark" : "close"}
                            size={16}
                            color="#fff"
                          />
                        </View>
                      </View>

                      {/* Question Text */}
                      <Text style={[styles.questionText, { color: theme.text }]}>
                        {question.text}
                      </Text>

                      {/* Options */}
                      <View style={styles.optionsContainer}>
                        {question.options?.map((option) => {
                          const isSelected = option.is_selected;
                          const isCorrect = option.is_correct;

                          let optionStyle = styles.option;
                          let optionBgColor = theme.card;
                          let optionBorderColor = theme.border;
                          let iconName = 'ellipse-outline';
                          let iconColor = theme.text;

                          if (isSelected && isCorrect) {
                            // Selected and correct
                            optionBgColor = '#4CAF50' + '20';
                            optionBorderColor = '#4CAF50';
                            iconName = 'checkmark-circle';
                            iconColor = '#4CAF50';
                          } else if (isSelected && !isCorrect) {
                            // Selected but wrong
                            optionBgColor = '#f44336' + '20';
                            optionBorderColor = '#f44336';
                            iconName = 'close-circle';
                            iconColor = '#f44336';
                          } else if (!isSelected && isCorrect) {
                            // Not selected but correct answer
                            optionBgColor = '#4CAF50' + '10';
                            optionBorderColor = '#4CAF50';
                            iconName = 'checkmark-circle-outline';
                            iconColor = '#4CAF50';
                          }

                          return (
                            <View
                              key={option.id}
                              style={[
                                styles.option,
                                {
                                  backgroundColor: optionBgColor,
                                  borderColor: optionBorderColor,
                                }
                              ]}
                            >
                              <Ionicons name={iconName} size={20} color={iconColor} />
                              <Text style={[styles.optionText, { color: theme.text }]}>
                                {option.text}
                              </Text>
                            </View>
                          );
                        })}
                      </View>
                    </View>
                  ))}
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
    height: 190,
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
  testId: {
    fontSize: 16,
    fontWeight: '600',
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
  scoreContainer: {
    marginBottom: 8,
    gap: 4,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  scoreLabel: {
    fontSize: 13,
  },
  scoreValue: {
    fontSize: 15,
    fontWeight: '700',
  },
  cardInfo: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  infoText: {
    fontSize: 12,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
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
  testTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  videoInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  videoTitle: {
    fontSize: 14,
    flex: 1,
  },
  testMeta: {
    gap: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaLabel: {
    fontSize: 13,
  },
  metaValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  scoreHeader: {
    flexDirection: 'row',
    gap: 16,
  },
  scoreBadge: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ModalscoreValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
  },
  ModalscoreLabel: {
    fontSize: 14,
    color: '#fff',
    marginTop: 4,
  },
  scoreStats: {
    flex: 1,
    justifyContent: 'space-around',
  },
  statItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 13,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  questionCard: {
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderWidth: 2,
  },
  questionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  questionNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  questionNumberText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  questionStatus: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  questionText: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 12,
    lineHeight: 22,
  },
  optionsContainer: {
    gap: 8,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 8,
    borderWidth: 2,
  },
  optionText: {
    fontSize: 14,
    flex: 1,
    lineHeight: 20,
  },
});
