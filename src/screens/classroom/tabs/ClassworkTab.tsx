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
  Animated,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTheme } from '../../../context/ThemeContext';
import { classroomAPI } from '../../../services/apiClassroom';

export default function ClassworkTab({ classroomId, role }) {
  const { theme } = useTheme();
  const [assignments, setAssignments] = useState([]);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedTopics, setExpandedTopics] = useState({});
  const [createMenuVisible, setCreateMenuVisible] = useState(false);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [createType, setCreateType] = useState(null);
  const [fabRotation] = useState(new Animated.Value(0));
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [topicMenuVisible, setTopicMenuVisible] = useState(false);
  const [assignmentMenuVisible, setAssignmentMenuVisible] = useState(false);
  const [topicDetailVisible, setTopicDetailVisible] = useState(false);
  const [assignmentDetailVisible, setAssignmentDetailVisible] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    dueDate: new Date(),
    points: '100',
    topicId: '',
    timeLimit: '30',
    totalQuestions: '20',
    passingScore: '70',
  });

  const [showDatePicker, setShowDatePicker] = useState(false);

  useEffect(() => {
    loadData();
  }, [classroomId]);

  useEffect(() => {
    Animated.timing(fabRotation, {
      toValue: createMenuVisible ? 1 : 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [createMenuVisible]);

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

  const createOptions = [
    {
      type: 'topic',
      icon: '📚',
      title: 'Mavzu',
      description: 'Yangi mavzu yarating',
    },
    {
      type: 'material',
      icon: '📄',
      title: 'Material',
      description: 'Darslik, video yoki havola ulashing',
    },
    {
      type: 'assignment',
      icon: '📝',
      title: 'Topshiriq',
      description: 'O\'quvchilarga vazifa bering',
    },
    {
      type: 'question',
      icon: '❓',
      title: 'Savol',
      description: 'Savol bering va javoblarni oling',
    },
    {
      type: 'quiz',
      icon: '📊',
      title: 'Test',
      description: 'Test yarating va baholang',
    },
  ];

  const handleCreate = (type) => {
    setCreateType(type);
    setCreateMenuVisible(false);

    if (type === 'topic') {
      Alert.prompt(
        'Yangi mavzu',
        'Mavzu nomini kiriting',
        async (text) => {
          if (text && text.trim()) {
            const result = await classroomAPI.createTopic(classroomId, text.trim());
            if (result.success) {
              setTopics([...topics, result.data]);
              Alert.alert('Muvaffaqiyatli', 'Mavzu yaratildi');
            }
          }
        }
      );
    } else {
      setCreateModalVisible(true);
    }
  };

  const handleSubmit = async () => {
    if (!formData.title.trim()) {
      Alert.alert('Xato', 'Sarlavha kiriting');
      return;
    }

    const data = {
      type: createType,
      title: formData.title,
      description: formData.description,
      topicId: formData.topicId,
    };

    if (createType === 'assignment' || createType === 'quiz') {
      data.dueDate = formData.dueDate.toISOString();
      data.points = parseInt(formData.points);
    }

    if (createType === 'quiz') {
      data.timeLimit = parseInt(formData.timeLimit);
      data.totalQuestions = parseInt(formData.totalQuestions);
      data.passingScore = parseInt(formData.passingScore);
    }

    const result = await classroomAPI.createAssignment(classroomId, data);

    if (result.success) {
      setAssignments([result.data, ...assignments]);
      setCreateModalVisible(false);
      resetForm();
      Alert.alert('Muvaffaqiyatli', 'Yaratildi');
    } else {
      Alert.alert('Xato', result.error);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      dueDate: new Date(),
      points: '100',
      topicId: '',
      timeLimit: '30',
      totalQuestions: '20',
      passingScore: '70',
    });
  };

  const getItemIcon = (type) => {
    switch (type) {
      case 'material':
        return { icon: 'file-text', color: '#1976d2' };
      case 'assignment':
        return { icon: 'clipboard', color: '#388e3c' };
      case 'question':
        return { icon: 'help-circle', color: '#f57c00' };
      case 'quiz':
        return { icon: 'check-circle', color: '#7b1fa2' };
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

  const toggleTopic = (topicId) => {
    setExpandedTopics(prev => ({
      ...prev,
      [topicId]: !prev[topicId]
    }));
  };

  const handleTopicMenu = (topic) => {
    setSelectedTopic(topic);
    setTopicMenuVisible(true);
  };

  const handleAssignmentMenu = (assignment) => {
    setSelectedAssignment(assignment);
    setAssignmentMenuVisible(true);
  };

  const handleViewTopic = () => {
    setTopicMenuVisible(false);
    setTopicDetailVisible(true);
  };

  const handleViewAssignment = (assignment) => {
    setSelectedAssignment(assignment);
    setAssignmentDetailVisible(true);
  };

  const handleDeleteTopic = () => {
    setTopicMenuVisible(false);
    Alert.alert(
      'O\'chirish',
      'Mavzuni o\'chirishni xohlaysizmi?',
      [
        { text: 'Bekor qilish', style: 'cancel' },
        {
          text: 'O\'chirish',
          style: 'destructive',
          onPress: async () => {
            const result = await classroomAPI.deleteTopic(selectedTopic.id);
            if (result.success) {
              loadData();
              Alert.alert('Muvaffaqiyatli', 'Mavzu o\'chirildi');
            }
          },
        },
      ]
    );
  };

  const handleDeleteAssignment = () => {
    setAssignmentMenuVisible(false);
    Alert.alert(
      'O\'chirish',
      'Topshiriqni o\'chirishni xohlaysizmi?',
      [
        { text: 'Bekor qilish', style: 'cancel' },
        {
          text: 'O\'chirish',
          style: 'destructive',
          onPress: async () => {
            const result = await classroomAPI.deleteAssignment(selectedAssignment.id);
            if (result.success) {
              loadData();
              Alert.alert('Muvaffaqiyatli', 'Topshiriq o\'chirildi');
            }
          },
        },
      ]
    );
  };

  const renderTopic = ({ item }) => {
    const topicAssignments = assignments.filter(a => a.topicId === item.id);
    const isExpanded = expandedTopics[item.id];

    return (
      <View style={[styles.topicCard, { backgroundColor: theme.cardBackground }]}>
        <View style={styles.topicHeader}>
          <TouchableOpacity
            style={styles.topicHeaderLeft}
            onPress={() => toggleTopic(item.id)}
            activeOpacity={0.7}
          >
            <View style={[styles.topicIcon, { backgroundColor: theme.primary + '20' }]}>
              <Text style={[styles.topicNumber, { color: theme.primary }]}>{item.order}</Text>
            </View>
            <Text style={[styles.topicTitle, { color: theme.text }]}>{item.name}</Text>
            <Text style={[styles.topicCount, { color: theme.secondaryText }]}>
              {topicAssignments.length}
            </Text>
            <Feather
              name={isExpanded ? "chevron-up" : "chevron-down"}
              size={20}
              color={theme.secondaryText}
              style={{ marginLeft: 8 }}
            />
          </TouchableOpacity>
          {role === 'teacher' && (
            <TouchableOpacity
              style={styles.menuButton}
              onPress={() => handleTopicMenu(item)}
            >
              <Feather name="more-vertical" size={20} color={theme.secondaryText} />
            </TouchableOpacity>
          )}
        </View>

        {isExpanded && topicAssignments.length > 0 && (
          <View style={styles.topicAssignments}>
            {topicAssignments.map((assignment) => {
              const iconData = getItemIcon(assignment.type);
              const dueInfo = assignment.dueDate ? formatDueDate(assignment.dueDate) : null;

              return (
                <View key={assignment.id} style={[styles.assignmentItem, { backgroundColor: theme.background }]}>
                  <TouchableOpacity
                    style={styles.assignmentItemContent}
                    onPress={() => handleViewAssignment(assignment)}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.assignmentIconSmall, { backgroundColor: iconData.color + '20' }]}>
                      <Feather name={iconData.icon} size={18} color={iconData.color} />
                    </View>
                    <View style={styles.assignmentItemInfo}>
                      <Text style={[styles.assignmentItemTitle, { color: theme.text }]} numberOfLines={1}>
                        {assignment.title}
                      </Text>
                      {dueInfo && (
                        <View style={styles.assignmentItemMeta}>
                          <Feather
                            name="clock"
                            size={12}
                            color={dueInfo.isOverdue ? '#d32f2f' : theme.secondaryText}
                          />
                          <Text style={[
                            styles.assignmentItemMetaText,
                            { color: dueInfo.isOverdue ? '#d32f2f' : theme.secondaryText }
                          ]}>
                            {dueInfo.formatted}
                          </Text>
                          {assignment.points && (
                            <>
                              <Feather name="award" size={12} color={theme.secondaryText} style={{ marginLeft: 12 }} />
                              <Text style={[styles.assignmentItemMetaText, { color: theme.secondaryText }]}>
                                {assignment.points} ball
                              </Text>
                            </>
                          )}
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>
                  {role === 'teacher' && (
                    <TouchableOpacity
                      style={styles.assignmentMenuButton}
                      onPress={() => handleAssignmentMenu(assignment)}
                    >
                      <Feather name="more-vertical" size={16} color={theme.secondaryText} />
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </View>
    );
  };

  const renderAssignment = ({ item }) => {
    const iconData = getItemIcon(item.type);
    const dueInfo = item.dueDate ? formatDueDate(item.dueDate) : null;

    return (
      <TouchableOpacity
        style={[styles.assignmentCard, { backgroundColor: theme.cardBackground }]}
        activeOpacity={0.7}
      >
        <View style={styles.assignmentHeader}>
          <View style={[styles.iconContainer, { backgroundColor: iconData.color + '20' }]}>
            <Feather name={iconData.icon} size={24} color={iconData.color} />
          </View>
          <View style={styles.assignmentInfo}>
            <Text style={[styles.assignmentTitle, { color: theme.text }]} numberOfLines={2}>
              {item.title}
            </Text>
            {item.topicName && (
              <Text style={[styles.topicName, { color: theme.secondaryText }]}>
                {item.topicName}
              </Text>
            )}
          </View>
        </View>

        {item.description && (
          <Text style={[styles.assignmentDescription, { color: theme.secondaryText }]} numberOfLines={2}>
            {item.description}
          </Text>
        )}

        <View style={styles.assignmentFooter}>
          {dueInfo && (
            <View style={styles.footerItem}>
              <Feather
                name="clock"
                size={14}
                color={dueInfo.isOverdue ? '#d32f2f' : theme.secondaryText}
              />
              <Text
                style={[
                  styles.footerText,
                  { color: dueInfo.isOverdue ? '#d32f2f' : theme.secondaryText },
                ]}
              >
                {dueInfo.formatted}
              </Text>
            </View>
          )}

          {item.points && (
            <View style={styles.footerItem}>
              <Feather name="award" size={14} color={theme.secondaryText} />
              <Text style={[styles.footerText, { color: theme.secondaryText }]}>
                {item.points} ball
              </Text>
            </View>
          )}

          {role === 'teacher' && item.submittedCount !== undefined && (
            <View style={styles.footerItem}>
              <Feather name="users" size={14} color={theme.secondaryText} />
              <Text style={[styles.footerText, { color: theme.secondaryText }]}>
                {item.submittedCount}/{item.totalStudents}
              </Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const fabRotate = fabRotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '45deg'],
  });

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Content - Only Topics with nested assignments */}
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

      {role === 'teacher' && (
        <>
          {/* FAB */}
          <TouchableOpacity
            style={[styles.fab, { backgroundColor: theme.primary }]}
            onPress={() => setCreateMenuVisible(!createMenuVisible)}
          >
            <Animated.View style={{ transform: [{ rotate: fabRotate }] }}>
              <Feather name="plus" size={24} color="#fff" />
            </Animated.View>
          </TouchableOpacity>

          {/* Create Menu */}
          {createMenuVisible && (
            <View style={[styles.createMenu, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
              {createOptions.map((option, index) => (
                <TouchableOpacity
                  key={option.type}
                  style={[
                    styles.createMenuItem,
                    index < createOptions.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.border },
                  ]}
                  onPress={() => handleCreate(option.type)}
                >
                  <Text style={styles.menuOptionIcon}>{option.icon}</Text>
                  <View style={styles.menuOptionInfo}>
                    <Text style={[styles.menuOptionTitle, { color: theme.text }]}>
                      {option.title}
                    </Text>
                    <Text style={[styles.menuOptionDescription, { color: theme.secondaryText }]}>
                      {option.description}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </>
      )}

      {/* Create Form Modal */}
      <Modal
        visible={createModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setCreateModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.cardBackground }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {createOptions.find(o => o.type === createType)?.title} yaratish
              </Text>
              <TouchableOpacity onPress={() => setCreateModalVisible(false)}>
                <Feather name="x" size={24} color={theme.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              {/* Title */}
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.text }]}>Sarlavha *</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                  placeholder="Sarlavha kiriting"
                  placeholderTextColor={theme.secondaryText}
                  value={formData.title}
                  onChangeText={(text) => setFormData({ ...formData, title: text })}
                />
              </View>

              {/* Description */}
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.text }]}>Tavsif</Text>
                <TextInput
                  style={[styles.input, styles.textArea, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                  placeholder="Batafsil ma'lumot"
                  placeholderTextColor={theme.secondaryText}
                  value={formData.description}
                  onChangeText={(text) => setFormData({ ...formData, description: text })}
                  multiline
                  numberOfLines={4}
                />
              </View>

              {/* Topic */}
              {topics.length > 0 && (
                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: theme.text }]}>Mavzu</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.topicsList}>
                    {topics.map((topic) => (
                      <TouchableOpacity
                        key={topic.id}
                        style={[
                          styles.topicChip,
                          { borderColor: theme.border },
                          formData.topicId === topic.id && { backgroundColor: theme.primary, borderColor: theme.primary },
                        ]}
                        onPress={() => setFormData({ ...formData, topicId: topic.id })}
                      >
                        <Text
                          style={[
                            styles.topicChipText,
                            { color: theme.text },
                            formData.topicId === topic.id && { color: '#fff' },
                          ]}
                        >
                          {topic.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}

              {/* Due Date (for assignment and quiz) */}
              {(createType === 'assignment' || createType === 'quiz') && (
                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: theme.text }]}>Topshirish muddati</Text>
                  <TouchableOpacity
                    style={[styles.input, { backgroundColor: theme.background, borderColor: theme.border, justifyContent: 'center' }]}
                    onPress={() => setShowDatePicker(true)}
                  >
                    <Text style={{ color: theme.text }}>
                      {formData.dueDate.toLocaleDateString('uz-UZ', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Text>
                  </TouchableOpacity>
                  {showDatePicker && (
                    <DateTimePicker
                      value={formData.dueDate}
                      mode="datetime"
                      display="default"
                      onChange={(event, selectedDate) => {
                        setShowDatePicker(false);
                        if (selectedDate) {
                          setFormData({ ...formData, dueDate: selectedDate });
                        }
                      }}
                    />
                  )}
                </View>
              )}

              {/* Points */}
              {(createType === 'assignment' || createType === 'quiz') && (
                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: theme.text }]}>Ball</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                    placeholder="100"
                    placeholderTextColor={theme.secondaryText}
                    value={formData.points}
                    onChangeText={(text) => setFormData({ ...formData, points: text })}
                    keyboardType="numeric"
                  />
                </View>
              )}

              {/* Quiz specific fields */}
              {createType === 'quiz' && (
                <>
                  <View style={styles.inputGroup}>
                    <Text style={[styles.label, { color: theme.text }]}>Vaqt chegarasi (daqiqa)</Text>
                    <TextInput
                      style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                      placeholder="30"
                      placeholderTextColor={theme.secondaryText}
                      value={formData.timeLimit}
                      onChangeText={(text) => setFormData({ ...formData, timeLimit: text })}
                      keyboardType="numeric"
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={[styles.label, { color: theme.text }]}>Savollar soni</Text>
                    <TextInput
                      style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                      placeholder="20"
                      placeholderTextColor={theme.secondaryText}
                      value={formData.totalQuestions}
                      onChangeText={(text) => setFormData({ ...formData, totalQuestions: text })}
                      keyboardType="numeric"
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={[styles.label, { color: theme.text }]}>O'tish balli (%)</Text>
                    <TextInput
                      style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                      placeholder="70"
                      placeholderTextColor={theme.secondaryText}
                      value={formData.passingScore}
                      onChangeText={(text) => setFormData({ ...formData, passingScore: text })}
                      keyboardType="numeric"
                    />
                  </View>
                </>
              )}
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.button, styles.buttonSecondary, { borderColor: theme.border }]}
                onPress={() => {
                  setCreateModalVisible(false);
                  resetForm();
                }}
              >
                <Text style={[styles.buttonText, { color: theme.text }]}>Bekor qilish</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.buttonPrimary, { backgroundColor: theme.primary }]}
                onPress={handleSubmit}
              >
                <Text style={styles.buttonTextPrimary}>Yaratish</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Topic Menu Modal */}
      <Modal
        visible={topicMenuVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setTopicMenuVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setTopicMenuVisible(false)}
        >
          <View style={[styles.menuModal, { backgroundColor: theme.cardBackground }]}>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={handleViewTopic}
            >
              <Feather name="eye" size={20} color={theme.text} />
              <Text style={[styles.menuItemText, { color: theme.text }]}>
                Ko'rish
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => {
                setTopicMenuVisible(false);
                // TODO: Open edit modal
              }}
            >
              <Feather name="edit" size={20} color={theme.text} />
              <Text style={[styles.menuItemText, { color: theme.text }]}>
                Tahrirlash
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              onPress={handleDeleteTopic}
            >
              <Feather name="trash-2" size={20} color="#d32f2f" />
              <Text style={[styles.menuItemText, { color: '#d32f2f' }]}>
                O'chirish
              </Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Assignment Menu Modal */}
      <Modal
        visible={assignmentMenuVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setAssignmentMenuVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setAssignmentMenuVisible(false)}
        >
          <View style={[styles.menuModal, { backgroundColor: theme.cardBackground }]}>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => {
                setAssignmentMenuVisible(false);
                handleViewAssignment(selectedAssignment);
              }}
            >
              <Feather name="eye" size={20} color={theme.text} />
              <Text style={[styles.menuItemText, { color: theme.text }]}>
                Ko'rish
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => {
                setAssignmentMenuVisible(false);
                // TODO: Open edit modal
              }}
            >
              <Feather name="edit" size={20} color={theme.text} />
              <Text style={[styles.menuItemText, { color: theme.text }]}>
                Tahrirlash
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              onPress={handleDeleteAssignment}
            >
              <Feather name="trash-2" size={20} color="#d32f2f" />
              <Text style={[styles.menuItemText, { color: '#d32f2f' }]}>
                O'chirish
              </Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Topic Detail Modal */}
      <Modal
        visible={topicDetailVisible}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setTopicDetailVisible(false)}
      >
        <View style={[styles.detailModal, { backgroundColor: theme.background }]}>
          <View style={[styles.detailHeader, { backgroundColor: theme.cardBackground, borderBottomColor: theme.border }]}>
            <TouchableOpacity onPress={() => setTopicDetailVisible(false)}>
              <Feather name="arrow-left" size={24} color={theme.text} />
            </TouchableOpacity>
            <Text style={[styles.detailTitle, { color: theme.text }]}>
              Mavzu tafsilotlari
            </Text>
            <View style={{ width: 24 }} />
          </View>

          {selectedTopic && (
            <ScrollView style={styles.detailContent}>
              <View style={[styles.detailCard, { backgroundColor: theme.cardBackground }]}>
                <View style={styles.detailRow}>
                  <Feather name="folder" size={20} color={theme.primary} />
                  <Text style={[styles.detailLabel, { color: theme.secondaryText }]}>
                    Mavzu nomi
                  </Text>
                </View>
                <Text style={[styles.detailValue, { color: theme.text }]}>
                  {selectedTopic.name}
                </Text>
              </View>

              <View style={[styles.detailCard, { backgroundColor: theme.cardBackground }]}>
                <View style={styles.detailRow}>
                  <Feather name="hash" size={20} color={theme.primary} />
                  <Text style={[styles.detailLabel, { color: theme.secondaryText }]}>
                    Tartib raqami
                  </Text>
                </View>
                <Text style={[styles.detailValue, { color: theme.text }]}>
                  {selectedTopic.order}
                </Text>
              </View>

              <View style={[styles.detailCard, { backgroundColor: theme.cardBackground }]}>
                <View style={styles.detailRow}>
                  <Feather name="list" size={20} color={theme.primary} />
                  <Text style={[styles.detailLabel, { color: theme.secondaryText }]}>
                    Topshiriqlar soni
                  </Text>
                </View>
                <Text style={[styles.detailValue, { color: theme.text }]}>
                  {assignments.filter(a => a.topicId === selectedTopic.id).length}
                </Text>
              </View>
            </ScrollView>
          )}
        </View>
      </Modal>

      {/* Assignment Detail Modal */}
      <Modal
        visible={assignmentDetailVisible}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setAssignmentDetailVisible(false)}
      >
        <View style={[styles.detailModal, { backgroundColor: theme.background }]}>
          <View style={[styles.detailHeader, { backgroundColor: theme.cardBackground, borderBottomColor: theme.border }]}>
            <TouchableOpacity onPress={() => setAssignmentDetailVisible(false)}>
              <Feather name="arrow-left" size={24} color={theme.text} />
            </TouchableOpacity>
            <Text style={[styles.detailTitle, { color: theme.text }]}>
              Topshiriq tafsilotlari
            </Text>
            <View style={{ width: 24 }} />
          </View>

          {selectedAssignment && (
            <ScrollView style={styles.detailContent}>
              {/* Type Badge */}
              <View style={[styles.detailCard, { backgroundColor: theme.cardBackground }]}>
                <View style={styles.typeContainer}>
                  <View style={[styles.typeBadge, { backgroundColor: getItemIcon(selectedAssignment.type).color + '20' }]}>
                    <Feather
                      name={getItemIcon(selectedAssignment.type).icon}
                      size={24}
                      color={getItemIcon(selectedAssignment.type).color}
                    />
                    <Text style={[styles.typeText, { color: getItemIcon(selectedAssignment.type).color }]}>
                      {selectedAssignment.type === 'assignment' ? 'Vazifa' :
                        selectedAssignment.type === 'quiz' ? 'Test' :
                          selectedAssignment.type === 'material' ? 'Material' : 'Savol'}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Title */}
              <View style={[styles.detailCard, { backgroundColor: theme.cardBackground }]}>
                <View style={styles.detailRow}>
                  <Feather name="file-text" size={20} color={theme.primary} />
                  <Text style={[styles.detailLabel, { color: theme.secondaryText }]}>
                    Sarlavha
                  </Text>
                </View>
                <Text style={[styles.detailValue, { color: theme.text }]}>
                  {selectedAssignment.title}
                </Text>
              </View>

              {/* Description */}
              {selectedAssignment.description && (
                <View style={[styles.detailCard, { backgroundColor: theme.cardBackground }]}>
                  <View style={styles.detailRow}>
                    <Feather name="align-left" size={20} color={theme.primary} />
                    <Text style={[styles.detailLabel, { color: theme.secondaryText }]}>
                      Tavsif
                    </Text>
                  </View>
                  <Text style={[styles.detailValue, { color: theme.text }]}>
                    {selectedAssignment.description}
                  </Text>
                </View>
              )}

              {/* Due Date */}
              {selectedAssignment.dueDate && (
                <View style={[styles.detailCard, { backgroundColor: theme.cardBackground }]}>
                  <View style={styles.detailRow}>
                    <Feather name="clock" size={20} color={theme.primary} />
                    <Text style={[styles.detailLabel, { color: theme.secondaryText }]}>
                      Topshirish muddati
                    </Text>
                  </View>
                  <Text style={[styles.detailValue, { color: theme.text }]}>
                    {formatDueDate(selectedAssignment.dueDate).formatted}
                  </Text>
                </View>
              )}

              {/* Points */}
              {selectedAssignment.points && (
                <View style={[styles.detailCard, { backgroundColor: theme.cardBackground }]}>
                  <View style={styles.detailRow}>
                    <Feather name="award" size={20} color={theme.primary} />
                    <Text style={[styles.detailLabel, { color: theme.secondaryText }]}>
                      Ball
                    </Text>
                  </View>
                  <Text style={[styles.detailValue, { color: theme.text }]}>
                    {selectedAssignment.points}
                  </Text>
                </View>
              )}

              {/* Topic */}
              {selectedAssignment.topicName && (
                <View style={[styles.detailCard, { backgroundColor: theme.cardBackground }]}>
                  <View style={styles.detailRow}>
                    <Feather name="folder" size={20} color={theme.primary} />
                    <Text style={[styles.detailLabel, { color: theme.secondaryText }]}>
                      Mavzu
                    </Text>
                  </View>
                  <Text style={[styles.detailValue, { color: theme.text }]}>
                    {selectedAssignment.topicName}
                  </Text>
                </View>
              )}

              {/* Submissions (for teacher) */}
              {role === 'teacher' && selectedAssignment.submittedCount !== undefined && (
                <View style={[styles.detailCard, { backgroundColor: theme.cardBackground }]}>
                  <View style={styles.detailRow}>
                    <Feather name="users" size={20} color={theme.primary} />
                    <Text style={[styles.detailLabel, { color: theme.secondaryText }]}>
                      Topshirganlar
                    </Text>
                  </View>
                  <Text style={[styles.detailValue, { color: theme.text }]}>
                    {selectedAssignment.submittedCount} / {selectedAssignment.totalStudents}
                  </Text>
                </View>
              )}
            </ScrollView>
          )}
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
    justifyContent: 'space-between',
  },
  topicHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  menuButton: {
    padding: 8,
  },
  topicIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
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
  },
  assignmentItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  assignmentMenuButton: {
    padding: 4,
  },
  assignmentIconSmall: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  assignmentItemInfo: {
    flex: 1,
  },
  assignmentItemTitle: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  assignmentItemMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  assignmentItemMetaText: {
    fontSize: 11,
  },
  assignmentCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  assignmentHeader: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  assignmentInfo: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  assignmentTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  topicName: {
    fontSize: 12,
  },
  assignmentDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  assignmentFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  footerItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    marginLeft: 4,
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
  createMenu: {
    position: 'absolute',
    right: 16,
    bottom: 84,
    borderRadius: 12,
    borderWidth: 1,
    minWidth: 250,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  createMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  menuOptionIcon: {
    fontSize: 28,
    marginRight: 12,
  },
  menuOptionInfo: {
    flex: 1,
  },
  menuOptionTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  menuOptionDescription: {
    fontSize: 12,
  },
  menuOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  menuContent: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 16,
    overflow: 'hidden',
  },
  menuTitle: {
    fontSize: 18,
    fontWeight: '600',
    padding: 20,
    paddingBottom: 12,
  },
  menuOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  menuOptionIcon: {
    fontSize: 32,
    marginRight: 16,
  },
  menuOptionInfo: {
    flex: 1,
  },
  menuOptionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  menuOptionDescription: {
    fontSize: 13,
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
  inputGroup: {
    marginBottom: 20,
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
  topicsList: {
    marginTop: 8,
  },
  topicChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 8,
  },
  topicChipText: {
    fontSize: 14,
    fontWeight: '500',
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
  menuModal: {
    borderRadius: 12,
    padding: 8,
    minWidth: 200,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 12,
  },
  menuItemText: {
    fontSize: 15,
    fontWeight: '500',
  },
  detailModal: {
    flex: 1,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
  },
  detailTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  detailContent: {
    flex: 1,
    padding: 16,
  },
  detailCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  detailLabel: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  detailValue: {
    fontSize: 16,
    lineHeight: 24,
  },
  typeContainer: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  typeText: {
    fontSize: 18,
    fontWeight: '600',
  },
});
