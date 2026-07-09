// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { useTheme } from '../../context/ThemeContext';
import { classroomAPI } from '../../services/apiClassroom';

// Import tab components
import StreamTab from './tabs/StreamTab';
import ClassworkTab from './tabs/ClassworkTab';
import SubmissionsTab from './tabs/SubmissionsTab';
import QuestionsTab from './tabs/QuestionsTab';
import StudentsTab from './tabs/StudentsTab';
import GradesTab from './tabs/GradesTab';

export default function TeacherDashboardScreen({ navigation, route }) {
  const { classroomId } = route.params;
  const { theme } = useTheme();

  const [classroom, setClassroom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('stream');
  const [menuVisible, setMenuVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    subject: '',
    room: '',
  });

  const tabs = [
    { id: 'stream', label: 'Oqim', icon: 'home' },
    { id: 'classwork', label: 'Darslar', icon: 'book' },
    { id: 'submissions', label: 'Topshirilgan', icon: 'file-text' },
    { id: 'questions', label: 'Savollar', icon: 'help-circle' },
    { id: 'students', label: 'O\'quvchilar', icon: 'users' },
    { id: 'grades', label: 'Baholar', icon: 'award' },
  ];

  useEffect(() => {
    loadClassroom();
  }, [classroomId]);

  const loadClassroom = async () => {
    setLoading(true);
    const result = await classroomAPI.getClassroom(classroomId);
    if (result.success) {
      setClassroom(result.data);
      setEditForm({
        name: result.data.name,
        subject: result.data.subject,
        room: result.data.room,
      });
    }
    setLoading(false);
  };

  const handleShowCode = () => {
    setMenuVisible(false);
    Alert.alert(
      'Sinf kodi',
      `Kod: ${classroom.code}${classroom.isPrivate ? `\nParol: ${classroom.password}` : ''}`,
      [{ text: 'OK' }]
    );
  };

  const handleEdit = () => {
    setMenuVisible(false);
    setEditModalVisible(true);
  };

  const handleSaveEdit = async () => {
    if (!editForm.name.trim() || !editForm.subject.trim()) {
      Alert.alert('Xato', 'Barcha maydonlarni to\'ldiring');
      return;
    }

    const result = await classroomAPI.updateClassroom(classroomId, editForm);
    if (result.success) {
      setClassroom(result.data);
      setEditModalVisible(false);
      Alert.alert('Muvaffaqiyatli', 'Sinf ma\'lumotlari yangilandi');
    } else {
      Alert.alert('Xato', result.error);
    }
  };

  const handleDelete = () => {
    setMenuVisible(false);
    Alert.alert(
      'O\'chirish',
      'Sinfni o\'chirishni xohlaysizmi? Bu amalni qaytarib bo\'lmaydi.',
      [
        { text: 'Bekor qilish', style: 'cancel' },
        {
          text: 'O\'chirish',
          style: 'destructive',
          onPress: async () => {
            const result = await classroomAPI.deleteClassroom(classroomId);
            if (result.success) {
              navigation.goBack();
              Alert.alert('Muvaffaqiyatli', 'Sinf o\'chirildi');
            } else {
              Alert.alert('Xato', result.error);
            }
          },
        },
      ]
    );
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'stream':
        return <StreamTab classroomId={classroomId} role="teacher" />;
      case 'classwork':
        return <ClassworkTab classroomId={classroomId} role="teacher" />;
      case 'submissions':
        return <SubmissionsTab classroomId={classroomId} role="teacher" />;
      case 'questions':
        return <QuestionsTab classroomId={classroomId} role="teacher" />;
      case 'students':
        return <StudentsTab classroomId={classroomId} role="teacher" />;
      case 'grades':
        return <GradesTab classroomId={classroomId} role="teacher" />;
      default:
        return <StreamTab classroomId={classroomId} role="teacher" />;
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  if (!classroom) {
    return (
      <View style={[styles.container, styles.centerContent, { backgroundColor: theme.background }]}>
        <Feather name="alert-circle" size={64} color={theme.secondaryText} />
        <Text style={[styles.errorText, { color: theme.secondaryText }]}>
          Sinf topilmadi
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: classroom.color }]}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Feather name="arrow-left" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={styles.headerInfo}>
            <Text style={styles.headerTitle}>{classroom.name}</Text>
            <Text style={styles.headerSubtitle}>{classroom.subject}</Text>
          </View>
          <TouchableOpacity
            style={styles.menuButton}
            onPress={() => setMenuVisible(true)}
          >
            <Feather name="more-vertical" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.tabsContainer}
          contentContainerStyle={styles.tabsContent}
        >
          {tabs.map((tab) => (
            <TouchableOpacity
              key={tab.id}
              style={[
                styles.tab,
                activeTab === tab.id && styles.tabActive,
              ]}
              onPress={() => setActiveTab(tab.id)}
            >
              <Feather
                name={tab.icon}
                size={18}
                color={activeTab === tab.id ? '#fff' : 'rgba(255, 255, 255, 0.7)'}
              />
              <Text
                style={[
                  styles.tabText,
                  activeTab === tab.id && styles.tabTextActive,
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Tab Content */}
      <View style={styles.content}>
        {renderTabContent()}
      </View>

      {/* Menu Modal */}
      <Modal
        visible={menuVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setMenuVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setMenuVisible(false)}
        >
          <View style={[styles.menuModal, { backgroundColor: theme.cardBackground }]}>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={handleShowCode}
            >
              <Feather name="key" size={20} color={theme.text} />
              <Text style={[styles.menuItemText, { color: theme.text }]}>
                Kod va parolni ko'rish
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              onPress={handleEdit}
            >
              <Feather name="edit" size={20} color={theme.text} />
              <Text style={[styles.menuItemText, { color: theme.text }]}>
                Tahrirlash
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              onPress={handleDelete}
            >
              <Feather name="trash-2" size={20} color="#d32f2f" />
              <Text style={[styles.menuItemText, { color: '#d32f2f' }]}>
                O'chirish
              </Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Edit Modal */}
      <Modal
        visible={editModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.editModal, { backgroundColor: theme.cardBackground }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                Sinfni tahrirlash
              </Text>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <Feather name="x" size={24} color={theme.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.text }]}>Sinf nomi *</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                  placeholder="Masalan: React Native Asoslari"
                  placeholderTextColor={theme.secondaryText}
                  value={editForm.name}
                  onChangeText={(text) => setEditForm({ ...editForm, name: text })}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.text }]}>Fan *</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                  placeholder="Masalan: Dasturlash"
                  placeholderTextColor={theme.secondaryText}
                  value={editForm.subject}
                  onChangeText={(text) => setEditForm({ ...editForm, subject: text })}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.text }]}>Xona</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                  placeholder="Masalan: A-101"
                  placeholderTextColor={theme.secondaryText}
                  value={editForm.room}
                  onChangeText={(text) => setEditForm({ ...editForm, room: text })}
                />
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.button, styles.buttonSecondary, { borderColor: theme.border }]}
                onPress={() => setEditModalVisible(false)}
              >
                <Text style={[styles.buttonText, { color: theme.text }]}>Bekor qilish</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.buttonPrimary, { backgroundColor: theme.primary }]}
                onPress={handleSaveEdit}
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
  header: {
    paddingTop: 40,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    padding: 8,
  },
  headerInfo: {
    flex: 1,
    marginLeft: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  menuButton: {
    padding: 8,
  },
  tabsContainer: {
    marginTop: 8,
  },
  tabsContent: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  tabActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.7)',
    marginLeft: 6,
  },
  tabTextActive: {
    color: '#fff',
  },
  content: {
    flex: 1,
  },
  errorText: {
    fontSize: 16,
    marginTop: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuModal: {
    borderRadius: 12,
    padding: 8,
    minWidth: 250,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    gap: 12,
  },
  menuItemText: {
    fontSize: 16,
    fontWeight: '500',
  },
  editModal: {
    width: '90%',
    maxHeight: '80%',
    borderRadius: 20,
    overflow: 'hidden',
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
