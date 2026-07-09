// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useState, useEffect, useMemo } from 'react';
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
  Linking,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTheme } from '../../../context/ThemeContext';
import { classroomAPI } from '../../../services/apiClassroom';

export default function SubmissionsTabEnhanced({ classroomId, role, navigation }) {
  const { theme, isDark } = useTheme();
  const [allSubmissions, setAllSubmissions] = useState([]);
  const [displayedSubmissions, setDisplayedSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filtering states
  const [selectedTopic, setSelectedTopic] = useState('all');
  const [selectedAssignment, setSelectedAssignment] = useState('all');
  const [topics, setTopics] = useState([]);
  const [assignments, setAssignments] = useState([]);

  // Detail Modal states
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [grade, setGrade] = useState('');
  const [feedback, setFeedback] = useState('');

  // Dropdown menu states
  const [menuVisible, setMenuVisible] = useState(false);
  const [activeItem, setActiveItem] = useState(null);
  const [menuPosition, setMenuPosition] = useState({ x: 0, y: 0 });
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    loadData();
  }, [classroomId]);

  useEffect(() => {
    if (selectedAssignment !== 'all') {
      loadSubmissionsForAssignment(selectedAssignment);
    } else if (selectedTopic !== 'all') {
      loadSubmissionsForTopic(selectedTopic);
    } else {
      loadAllSubmissions();
    }
  }, [selectedTopic, selectedAssignment, classroomId]);

  const loadData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Topics for the classroom
      const topicsRes = await classroomAPI.getTopics(classroomId);
      if (!topicsRes.success) {
        console.error("Failed to load topics");
        setLoading(false);
        return;
      }
      const topicsData = topicsRes.data;
      setTopics(topicsData);

      // 2. Fetch Assignments for EACH topic (Iterative hierarchical fetch)
      let allAssigns = [];
      const assignmentPromises = topicsData.map(topic => classroomAPI.getTopicAssignments(topic.id));
      const assignmentResults = await Promise.all(assignmentPromises);

      assignmentResults.forEach((res, index) => {
        if (res.success) {
          const topicId = topicsData[index].id;
          const topicName = topicsData[index].title;
          res.data.forEach(as => {
            allAssigns.push({ ...as, topicId, topicName });
          });
        }
      });
      setAssignments(allAssigns);

      // 3. Fetch Submissions for EACH assignment found
      let allSubsData = [];
      if (allAssigns.length > 0) {
        const submissionPromises = allAssigns.map(as => classroomAPI.getAssignmentSubmissions(as.id));
        const submissionResults = await Promise.all(submissionPromises);

        submissionResults.forEach((res, index) => {
          if (res.success) {
            const assignment = allAssigns[index];
            res.data.forEach(sub => {
              allSubsData.push({
                ...sub,
                assignmentId: assignment.id,
                assignmentTitle: assignment.title,
                topicId: assignment.topicId,
                topicName: assignment.topicName
              });
            });
          }
        });
      }

      setAllSubmissions(allSubsData);
      setDisplayedSubmissions(allSubsData); // Initially display all submissions
    } catch (error) {
      console.error('Error in hierarchical data loading:', error);
      Alert.alert('Xato', 'Ma\'lumotlarni yuklashda xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  const filteredAssignments = useMemo(() => {
    if (selectedTopic === 'all') return assignments;
    return assignments.filter(a => a.topicId === selectedTopic);
  }, [assignments, selectedTopic]);

  const loadSubmissionsForAssignment = async (assignmentId) => {
    setLoading(true);
    try {
      const res = await classroomAPI.getAssignmentSubmissions(assignmentId);
      if (res.success) {
        const assignment = assignments.find(a => a.id === assignmentId);
        const enhancedSubmissions = res.data.map(sub => ({
          ...sub,
          assignmentId: assignmentId,
          assignmentTitle: assignment?.title,
          topicId: assignment?.topicId,
          topicName: assignment?.topicName
        }));
        setDisplayedSubmissions(enhancedSubmissions);
      }
    } catch (e) {
      console.error("Error loading submissions for assignment:", e);
    } finally {
      setLoading(false);
    }
  };

  const loadSubmissionsForTopic = async (topicId) => {
    setLoading(true);
    try {
      const topicAssignments = assignments.filter(a => a.topicId === topicId);
      let allSubs = [];

      const results = await Promise.all(
        topicAssignments.map(a => classroomAPI.getAssignmentSubmissions(a.id))
      );

      results.forEach((res, index) => {
        if (res.success) {
          const assignment = topicAssignments[index];
          res.data.forEach(sub => {
            allSubs.push({
              ...sub,
              topicId: assignment.topicId,
              topicName: assignment.topicName,
              assignmentId: assignment.id,
              assignmentTitle: assignment.title
            });
          });
        }
      });
      setDisplayedSubmissions(allSubs);
    } catch (e) {
      console.error("Error loading submissions for topic:", e);
    } finally {
      setLoading(false);
    }
  };

  const loadAllSubmissions = async () => {
    // We already have allSubmissions from the initial loadData
    setDisplayedSubmissions(allSubmissions);
  };

  const counts = useMemo(() => {
    // If we are looking at specific selection, count those. Otherwise count global.
    const source = (selectedTopic === 'all' && selectedAssignment === 'all') ? allSubmissions : displayedSubmissions;
    const total = source.length;
    const graded = source.filter(s => s.grade !== null && s.grade !== undefined).length;
    const ungraded = total - graded;
    return { total, graded, ungraded };
  }, [allSubmissions, displayedSubmissions, selectedTopic, selectedAssignment]);

  const handleSubmissionsRefresh = () => {
    if (selectedAssignment !== 'all') {
      loadSubmissionsForAssignment(selectedAssignment);
    } else if (selectedTopic !== 'all') {
      loadSubmissionsForTopic(selectedTopic);
    } else {
      loadAllSubmissions();
    }
  };

  const handleViewSubmission = (submission) => {
    setSelectedSubmission(submission);
    setGrade(submission.grade?.toString() || '');
    setFeedback(submission.feedback || '');
    setDetailModalVisible(true);
  };

  const handleOpenMenu = (item, event) => {
    const { pageX, pageY } = event.nativeEvent;
    setMenuPosition({ x: pageX - 150, y: pageY });
    setActiveItem(item);
    setMenuVisible(true);
  };

  const handleGradeSubmission = async () => {
    if (!grade.trim()) {
      Alert.alert('Xato', 'Bahoni kiriting');
      return;
    }
    try {
      const result = await classroomAPI.gradeSubmission(selectedSubmission.assignmentId, {
        submission_id: selectedSubmission.id,
        grade: parseInt(grade),
        feedback
      });

      if (result.success) {
        setDetailModalVisible(false);
        handleSubmissionsRefresh();
        Alert.alert('Muvaffaqiyatli', 'Baho saqlandi');
      } else {
        Alert.alert('Xato', result.error || 'Baholashda xatolik');
      }
    } catch (e) {
      Alert.alert('Xato', 'Tizim xatosi');
    }
  };

  const handleDownload = (item) => {
    if (item.attachment) {
      Linking.openURL(item.attachment);
    } else if (item.files && item.files.length > 0) {
      Linking.openURL(item.files[0].url);
    } else {
      Alert.alert('Eslatma', 'Yuklab olish uchun fayl mavjud emas');
    }
  };

  const renderSubmissionCard = ({ item }) => {
    const isGraded = item.grade !== null && item.grade !== undefined;
    return (
      <View style={[styles.card, { backgroundColor: theme.cardBackground, borderLeftWidth: 5, borderLeftColor: isGraded ? '#10b981' : theme.primary }]}>
        {/* Card Body */}
        <View style={styles.cardBody}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.avatarCircle}>
              <Text style={[styles.avatarText, { color: theme.primary }]}>
                {item.studentName?.charAt(0) || 'U'}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.studentName, { color: theme.text }]}>{item.studentName}</Text>
              <Text style={[styles.studentHandle, { color: theme.secondaryText }]}>@{item.studentUsername || 'user'}</Text>
            </View>
            <View style={styles.statusBadgeContainer}>
              <View style={[styles.statusBadge, { backgroundColor: isGraded ? '#10b98120' : theme.primary + '20' }]}>
                <Text style={[styles.statusBadgeText, { color: isGraded ? '#10b981' : theme.primary }]}>
                  {isGraded ? 'Baholandi' : 'Kutilmoqda'}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.contentDivider} />

          <Text style={[styles.assignmentTitleText, { color: theme.text }]}>{item.assignmentTitle}</Text>
          <Text style={[styles.submissionText, { color: theme.secondaryText }]}>
            {item.textAnswer || "Matnli javob yo'q"}
          </Text>

          {item.attachment && (
            <View style={[styles.attachmentBox, { backgroundColor: theme.background }]}>
              <Feather name="file" size={20} color={theme.primary} />
              <Text style={[styles.attachmentName, { color: theme.text }]} numberOfLines={1}>
                {item.fileName || 'biriktirilgan_fayl.pdf'}
              </Text>
            </View>
          )}

          <View style={styles.metaRow}>
            <View style={styles.metaInfo}>
              <Feather name="clock" size={14} color={theme.secondaryText} />
              <Text style={[styles.metaDateText, { color: theme.secondaryText }]}>
                {new Date(item.submittedAt || item.submitted_at).toLocaleDateString('uz-UZ')} {new Date(item.submittedAt || item.submitted_at).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>
            {isGraded && (
              <View style={styles.gradeDisplay}>
                <Text style={styles.gradeLabelText}>Baho:</Text>
                <Text style={styles.gradeValueText}>{item.grade}/{item.maxPoints}</Text>
              </View>
            )}
          </View>

          {isGraded && item.feedback && (
            <View style={[styles.feedbackBox, { backgroundColor: theme.primary + '10' }]}>
              <Text style={[styles.feedbackLabel, { color: theme.primary }]}>O'qituvchi fikri:</Text>
              <Text style={[styles.feedbackContent, { color: theme.text }]}>{item.feedback}</Text>
            </View>
          )}

          {/* Action Buttons as per User Request */}
          <View style={styles.cardActionsRow}>
            <TouchableOpacity
              style={[styles.actionBtn, styles.downloadBtn, { borderColor: theme.primary }]}
              onPress={() => handleDownload(item)}
            >
              <Feather name="download" size={18} color={theme.primary} />
              <Text style={[styles.actionBtnText, { color: theme.primary }]}>Yuklab ko'rish</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtn, styles.gradeBtn, { backgroundColor: theme.primary }]}
              onPress={() => handleViewSubmission(item)}
            >
              <Feather name="check-circle" size={18} color="#fff" />
              <Text style={[styles.actionBtnText, { color: '#fff' }]}>Baholash</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.pageHeader}>
        <View style={styles.titleRow}>
          <View>
            <Text style={[styles.pageTitle, { color: theme.text }]}>Topshirilgan Vazifalar</Text>
            <Text style={[styles.pageSubtitle, { color: theme.secondaryText }]}>{counts.total} ta topshiriq</Text>
          </View>
          <TouchableOpacity
            style={[styles.filterIconButton, { backgroundColor: showFilters ? theme.primary : theme.cardBackground }]}
            onPress={() => setShowFilters(!showFilters)}
          >
            <Feather name="filter" size={20} color={showFilters ? "#fff" : theme.text} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Counters Pill-style as per Image 1 */}
      {showFilters && (
      <View style={styles.countersBox}>
        <View style={[styles.counterPill, { backgroundColor: theme.primary }]}>
          <Text style={styles.pillLabel}>Topshirilgan</Text>
          <View style={styles.pillValueContainer}>
            <Text style={styles.pillValue}>{counts.total}</Text>
          </View>
        </View>
        <View style={styles.counterPillOutlined}>
          <Text style={[styles.pillLabel, { color: theme.secondaryText }]}>Tekshirilgan</Text>
          <View style={[styles.pillValueContainer, { backgroundColor: theme.cardBackground }]}>
            <Text style={[styles.pillValue, { color: theme.secondaryText }]}>{counts.graded}</Text>
          </View>
        </View>
        <View style={styles.counterPillOutlined}>
          <Text style={[styles.pillLabel, { color: theme.secondaryText }]}>Tekshirilmagan</Text>
          <View style={[styles.pillValueContainer, { backgroundColor: theme.cardBackground }]}>
            <Text style={[styles.pillValue, { color: theme.secondaryText }]}>{counts.ungraded}</Text>
          </View>
        </View>
      </View>
      )}

      {/* Filters (Materials / Assignments) - Collapsible */}
      {showFilters && (
        <View style={styles.filtersSection}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
            <TouchableOpacity
              style={[styles.chip, selectedTopic === 'all' ? styles.chipActive : styles.chipInactive]}
              onPress={() => {
                setSelectedTopic('all');
                setSelectedAssignment('all');
              }}
            >
              <Text style={[styles.chipText, selectedTopic === 'all' ? styles.chipTextActive : styles.chipTextInactive]}>Barcha materiallar</Text>
            </TouchableOpacity>
            {topics.map(t => (
              <TouchableOpacity
                key={t.id}
                style={[styles.chip, selectedTopic === t.id ? styles.chipActive : styles.chipInactive]}
                onPress={() => {
                  setSelectedTopic(t.id);
                  setSelectedAssignment('all');
                }}
              >
                <Text style={[styles.chipText, selectedTopic === t.id ? styles.chipTextActive : styles.chipTextInactive]}>{t.title}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
            <TouchableOpacity
              style={[styles.chip, selectedAssignment === 'all' ? styles.chipActive : styles.chipInactive]}
              onPress={() => setSelectedAssignment('all')}
            >
              <Text style={[styles.chipText, selectedAssignment === 'all' ? styles.chipTextActive : styles.chipTextInactive]}>Barcha vazifalar</Text>
            </TouchableOpacity>
            {filteredAssignments.map(a => (
              <TouchableOpacity
                key={a.id}
                style={[styles.chip, selectedAssignment === a.id ? styles.chipActive : styles.chipInactive]}
                onPress={() => setSelectedAssignment(a.id)}
              >
                <Text style={[styles.chipText, selectedAssignment === a.id ? styles.chipTextActive : styles.chipTextInactive]}>{a.title}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {/* ITEM DROPDOWN MENU */}
      <Modal
        visible={menuVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}
      >
        <TouchableOpacity
          style={styles.menuOverlay}
          activeOpacity={1}
          onPress={() => setMenuVisible(false)}
        >
          <View style={[
            styles.menuContainer,
            {
              backgroundColor: theme.cardBackground,
              top: menuPosition.y,
              left: menuPosition.x,
              shadowColor: isDark ? '#000' : '#888'
            }
          ]}>
            <TouchableOpacity style={styles.menuItem} onPress={() => { setMenuVisible(false); handleViewSubmission(activeItem); }}>
              <Feather name="edit-3" size={18} color={theme.text} />
              <Text style={[styles.menuItemText, { color: theme.text }]}>Baholash</Text>
            </TouchableOpacity>
            <View style={[styles.menuDivider, { backgroundColor: theme.border }]} />
            <TouchableOpacity style={styles.menuItem} onPress={() => { setMenuVisible(false); Alert.alert("Xabar", "Bu funksiya tez kunda qo'shiladi"); }}>
              <Feather name="download" size={18} color={theme.text} />
              <Text style={[styles.menuItemText, { color: theme.text }]}>Yuklab olish</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      ) : (
        <FlatList
          data={displayedSubmissions}
          renderItem={renderSubmissionCard}
          keyExtractor={item => item.id.toString()}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={
            <View style={styles.centered}>
              <Text style={{ color: theme.secondaryText }}>Hech narsa topilmadi</Text>
            </View>
          }
        />
      )}

      {/* Grading Modal */}
      <Modal visible={detailModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.cardBackground, borderTopColor: theme.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Baholash</Text>
              <TouchableOpacity onPress={() => setDetailModalVisible(false)}>
                <Feather name="x" size={24} color={theme.text} />
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              <Text style={[styles.modalLabel, { color: theme.text }]}>Baho (Max: {selectedSubmission?.maxPoints || 100})</Text>
              <TextInput
                style={[styles.modalInput, { color: theme.text, borderColor: theme.border, backgroundColor: theme.background }]}
                placeholder="Ball kiriting"
                placeholderTextColor={theme.secondaryText}
                keyboardType="numeric"
                value={grade}
                onChangeText={setGrade}
              />
              <Text style={[styles.modalLabel, { color: theme.text }]}>Fikr</Text>
              <TextInput
                style={[styles.modalInput, { color: theme.text, borderColor: theme.border, backgroundColor: theme.background, height: 100, textAlignVertical: 'top' }]}
                placeholder="Fikr yozing..."
                placeholderTextColor={theme.secondaryText}
                multiline
                value={feedback}
                onChangeText={setFeedback}
              />
              <TouchableOpacity style={[styles.saveButton, { backgroundColor: theme.primary }]} onPress={handleGradeSubmission}>
                <Text style={styles.saveButtonText}>Saqlash</Text>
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
  pageHeader: {
    padding: 20,
    paddingBottom: 10,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  pageSubtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  filterIconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  countersBox: {
    paddingHorizontal: 20,
    gap: 8,
    marginBottom: 20,
  },
  counterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 30,
  },
  counterPillOutlined: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  pillLabel: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 15,
  },
  pillValueContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pillValue: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  filtersSection: {
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 20,
  },
  filterRow: {
    gap: 10,
    paddingRight: 20,
  },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
  },
  chipActive: {
    backgroundColor: '#3b82f6',
    borderColor: '#3b82f6',
  },
  chipInactive: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderColor: 'rgba(255,255,255,0.1)',
  },
  chipText: {
    fontWeight: '600',
    fontSize: 13,
  },
  chipTextActive: {
    color: '#fff',
  },
  chipTextInactive: {
    color: '#94a3b8',
  },
  listContainer: {
    padding: 16,
    paddingTop: 0,
  },
  card: {
    borderRadius: 16,
    marginBottom: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    borderLeftWidth: 5,
  },
  cardBody: {
    padding: 16,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  studentName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  studentHandle: {
    fontSize: 13,
  },
  statusBadgeContainer: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  contentDivider: {
    height: 1,
    backgroundColor: 'rgba(0,0,0,0.05)',
    marginVertical: 12,
  },
  assignmentTitleText: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 6,
  },
  submissionText: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  attachmentBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    gap: 10,
    marginBottom: 16,
  },
  attachmentName: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  metaInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaDateText: {
    fontSize: 12,
  },
  gradeDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  gradeLabelText: {
    fontSize: 13,
    color: '#94a3b8',
  },
  gradeValueText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#10b981',
  },
  feedbackBox: {
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  feedbackLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  feedbackContent: {
    fontSize: 13,
    lineHeight: 18,
  },
  cardActionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 10,
    gap: 8,
  },
  downloadBtn: {
    borderWidth: 1,
  },
  gradeBtn: {
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  actionBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 40,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 40,
    borderTopWidth: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    borderBottomWidth: 0,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  modalBody: {
    paddingHorizontal: 24,
  },
  modalLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 16,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
  },
  saveButton: {
    marginTop: 32,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  menuOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  menuContainer: {
    position: 'absolute',
    width: 180,
    borderRadius: 12,
    paddingVertical: 8,
    elevation: 10,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    zIndex: 1000,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
  },
  menuItemText: {
    fontSize: 15,
    fontWeight: '600',
  },
  menuDivider: {
    height: 1,
    marginHorizontal: 12,
    opacity: 0.3,
  },
});
