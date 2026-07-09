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
import { useTheme } from '../../context/ThemeContext';
import { classroomAPI } from '../../services/apiClassroom';

export default function ClassroomListScreen({ navigation, route }) {
  const { theme } = useTheme();
  const { role = 'student' } = route.params || {};

  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [joinModalVisible, setJoinModalVisible] = useState(false);

  // Create classroom form
  const [newClassroom, setNewClassroom] = useState({
    name: '',
    subject: '',
    room: '',
    code: '',
    color: '#1976d2',
    isPrivate: false,
    password: '',
    description: '',
  });

  // Join classroom form
  const [joinCode, setJoinCode] = useState('');
  const [joinPassword, setJoinPassword] = useState('');
  const [showJoinPassword, setShowJoinPassword] = useState(false);

  const colors = [
    { name: 'Moviy', value: '#1976d2' },
    { name: 'To\'q sariq', value: '#f57c00' },
    { name: 'Binafsha', value: '#7b1fa2' },
    { name: 'Yashil', value: '#388e3c' },
    { name: 'Qizil', value: '#d32f2f' },
    { name: 'Pushti', value: '#c2185b' },
  ];

  useEffect(() => {
    loadClassrooms();
  }, [role]);

  const loadClassrooms = async () => {
    setLoading(true);
    const result = await classroomAPI.getMyClassrooms(role);
    if (result.success) {
      setClassrooms(result.data);
    }
    setLoading(false);
  };

  const handleCreateClassroom = async () => {
    if (!newClassroom.name.trim()) {
      Alert.alert('Xato', 'Sinf nomini kiriting');
      return;
    }

    if (!newClassroom.code.trim()) {
      Alert.alert('Xato', 'Sinf kodini kiriting');
      return;
    }

    if (newClassroom.isPrivate && !newClassroom.password.trim()) {
      Alert.alert('Xato', 'Maxfiy sinf uchun parol kiriting');
      return;
    }

    const result = await classroomAPI.createClassroom(newClassroom);

    if (result.success) {
      setClassrooms([result.data, ...classrooms]);
      setCreateModalVisible(false);
      resetCreateForm();
      Alert.alert('Muvaffaqiyatli', 'Sinf yaratildi');
    } else {
      Alert.alert('Xato', result.error);
    }
  };

  const handleJoinClassroom = async () => {
    if (!joinCode.trim()) {
      Alert.alert('Xato', 'Sinf kodini kiriting');
      return;
    }

    const result = await classroomAPI.joinClassroom(
      joinCode,
      showJoinPassword ? joinPassword : null
    );

    if (result.success) {
      setClassrooms([result.data, ...classrooms]);
      setJoinModalVisible(false);
      setJoinCode('');
      setJoinPassword('');
      setShowJoinPassword(false);
      Alert.alert('Muvaffaqiyatli', 'Sinfga qo\'shildingiz');
    } else {
      if (result.error === 'Noto\'g\'ri parol') {
        setShowJoinPassword(true);
      }
      Alert.alert('Xato', result.error);
    }
  };

  const resetCreateForm = () => {
    setNewClassroom({
      name: '',
      subject: '',
      room: '',
      code: '',
      color: '#1976d2',
      isPrivate: false,
      password: '',
      description: '',
    });
  };

  const renderClassroomCard = ({ item }) => (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: theme.cardBackground }]}
      onPress={() => navigation.navigate('ClassroomDetail', { classroomId: item.id, role })}
      activeOpacity={0.7}
    >
      <View style={[styles.cardHeader, { backgroundColor: item.color }]}>
        <View style={styles.cardHeaderContent}>
          <Text style={styles.cardTitle}>{item.name}</Text>
          <Text style={styles.cardSubject}>{item.subject}</Text>
        </View>
        {item.isPrivate && (
          <Feather name="lock" size={20} color="#fff" />
        )}
      </View>

      <View style={styles.cardBody}>
        <View style={styles.cardInfo}>
          <Feather name="user" size={16} color={theme.secondaryText} />
          <Text style={[styles.cardInfoText, { color: theme.secondaryText }]}>
            {item.teacherName}
          </Text>
        </View>

        <View style={styles.cardInfo}>
          <Feather name="users" size={16} color={theme.secondaryText} />
          <Text style={[styles.cardInfoText, { color: theme.secondaryText }]}>
            {item.studentsCount} o'quvchi
          </Text>
        </View>

        <View style={styles.cardInfo}>
          <Feather name="hash" size={16} color={theme.secondaryText} />
          <Text style={[styles.cardInfoText, { color: theme.secondaryText }]}>
            {item.code}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.cardBackground, borderBottomColor: theme.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Feather name="arrow-left" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          {role === 'teacher' ? 'Mening sinflarim' : 'Sinflarim'}
        </Text>
        <TouchableOpacity
          onPress={() => role === 'teacher' ? setCreateModalVisible(true) : setJoinModalVisible(true)}
          style={styles.addButton}
        >
          <Feather name="plus" size={24} color={theme.primary} />
        </TouchableOpacity>
      </View>

      {/* Classrooms List */}
      {classrooms.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Feather name="book" size={64} color={theme.secondaryText} />
          <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
            {role === 'teacher'
              ? 'Hali sinflar yaratilmagan\n"+" tugmasini bosib yangi sinf yarating'
              : 'Hali sinflarga qo\'shilmagansiz\n"+" tugmasini bosib sinfga qo\'shiling'
            }
          </Text>
        </View>
      ) : (
        <FlatList
          data={classrooms}
          renderItem={renderClassroomCard}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Create Classroom Modal (Teacher) */}
      <Modal
        visible={createModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setCreateModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.cardBackground }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Yangi sinf yaratish</Text>
              <TouchableOpacity onPress={() => setCreateModalVisible(false)}>
                <Feather name="x" size={24} color={theme.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              {/* Class Name */}
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.text }]}>Sinf nomi *</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                  placeholder="Masalan: React Native Asoslari"
                  placeholderTextColor={theme.secondaryText}
                  value={newClassroom.name}
                  onChangeText={(text) => setNewClassroom({ ...newClassroom, name: text })}
                />
              </View>

              {/* Subject */}
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.text }]}>Fan</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                  placeholder="Masalan: Dasturlash"
                  placeholderTextColor={theme.secondaryText}
                  value={newClassroom.subject}
                  onChangeText={(text) => setNewClassroom({ ...newClassroom, subject: text })}
                />
              </View>

              {/* Room */}
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.text }]}>Xona</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                  placeholder="Masalan: A-101"
                  placeholderTextColor={theme.secondaryText}
                  value={newClassroom.room}
                  onChangeText={(text) => setNewClassroom({ ...newClassroom, room: text })}
                />
              </View>

              {/* Code */}
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.text }]}>Sinf kodi *</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                  placeholder="Masalan: RN2024A"
                  placeholderTextColor={theme.secondaryText}
                  value={newClassroom.code}
                  onChangeText={(text) => setNewClassroom({ ...newClassroom, code: text.toUpperCase() })}
                  autoCapitalize="characters"
                />
              </View>

              {/* Description */}
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.text }]}>Tavsif</Text>
                <TextInput
                  style={[styles.input, styles.textArea, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                  placeholder="Sinf haqida qisqacha ma'lumot"
                  placeholderTextColor={theme.secondaryText}
                  value={newClassroom.description}
                  onChangeText={(text) => setNewClassroom({ ...newClassroom, description: text })}
                  multiline
                  numberOfLines={3}
                />
              </View>

              {/* Color Selection */}
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.text }]}>Rang tanlang</Text>
                <View style={styles.colorGrid}>
                  {colors.map((color) => (
                    <TouchableOpacity
                      key={color.value}
                      style={[
                        styles.colorOption,
                        { backgroundColor: color.value },
                        newClassroom.color === color.value && styles.colorOptionSelected,
                      ]}
                      onPress={() => setNewClassroom({ ...newClassroom, color: color.value })}
                    >
                      {newClassroom.color === color.value && (
                        <Feather name="check" size={20} color="#fff" />
                      )}
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Privacy */}
              <TouchableOpacity
                style={styles.checkboxContainer}
                onPress={() => setNewClassroom({ ...newClassroom, isPrivate: !newClassroom.isPrivate })}
              >
                <View style={[styles.checkbox, { borderColor: theme.border }]}>
                  {newClassroom.isPrivate && (
                    <Feather name="check" size={16} color={theme.primary} />
                  )}
                </View>
                <View style={styles.checkboxLabel}>
                  <Text style={[styles.label, { color: theme.text }]}>Maxfiy sinf</Text>
                  <Text style={[styles.hint, { color: theme.secondaryText }]}>
                    Parol bilan himoyalangan sinf
                  </Text>
                </View>
              </TouchableOpacity>

              {/* Password (if private) */}
              {newClassroom.isPrivate && (
                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: theme.text }]}>Parol *</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                    placeholder="Sinf paroli"
                    placeholderTextColor={theme.secondaryText}
                    value={newClassroom.password}
                    onChangeText={(text) => setNewClassroom({ ...newClassroom, password: text })}
                    secureTextEntry
                  />
                </View>
              )}
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.button, styles.buttonSecondary, { borderColor: theme.border }]}
                onPress={() => {
                  setCreateModalVisible(false);
                  resetCreateForm();
                }}
              >
                <Text style={[styles.buttonText, { color: theme.text }]}>Bekor qilish</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.buttonPrimary, { backgroundColor: theme.primary }]}
                onPress={handleCreateClassroom}
              >
                <Text style={styles.buttonTextPrimary}>Yaratish</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Join Classroom Modal (Student) */}
      <Modal
        visible={joinModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setJoinModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, styles.modalContentSmall, { backgroundColor: theme.cardBackground }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Sinfga qo'shilish</Text>
              <TouchableOpacity onPress={() => {
                setJoinModalVisible(false);
                setJoinCode('');
                setJoinPassword('');
                setShowJoinPassword(false);
              }}>
                <Feather name="x" size={24} color={theme.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.text }]}>Sinf kodi</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                  placeholder="Masalan: RN2024A"
                  placeholderTextColor={theme.secondaryText}
                  value={joinCode}
                  onChangeText={setJoinCode}
                  autoCapitalize="characters"
                />
                <Text style={[styles.hint, { color: theme.secondaryText }]}>
                  O'qituvchidan sinf kodini so'rang
                </Text>
              </View>

              {showJoinPassword && (
                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: theme.text }]}>Parol</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                    placeholder="Sinf paroli"
                    placeholderTextColor={theme.secondaryText}
                    value={joinPassword}
                    onChangeText={setJoinPassword}
                    secureTextEntry
                  />
                  <Text style={[styles.hint, { color: theme.secondaryText }]}>
                    Bu sinf maxfiy, parolni kiriting
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.button, styles.buttonSecondary, { borderColor: theme.border }]}
                onPress={() => {
                  setJoinModalVisible(false);
                  setJoinCode('');
                  setJoinPassword('');
                  setShowJoinPassword(false);
                }}
              >
                <Text style={[styles.buttonText, { color: theme.text }]}>Bekor qilish</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.buttonPrimary, { backgroundColor: theme.primary }]}
                onPress={handleJoinClassroom}
              >
                <Text style={styles.buttonTextPrimary}>Qo'shilish</Text>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    flex: 1,
    marginLeft: 12,
  },
  addButton: {
    padding: 8,
  },
  listContent: {
    padding: 16,
  },
  card: {
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardHeader: {
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardHeaderContent: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 4,
  },
  cardSubject: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  cardBody: {
    padding: 16,
  },
  cardInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardInfoText: {
    fontSize: 14,
    marginLeft: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 16,
    lineHeight: 24,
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
  modalContentSmall: {
    maxHeight: '60%',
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
    minHeight: 80,
    textAlignVertical: 'top',
  },
  hint: {
    fontSize: 12,
    marginTop: 4,
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  colorOption: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  colorOptionSelected: {
    borderWidth: 3,
    borderColor: '#fff',
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  checkboxLabel: {
    flex: 1,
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
