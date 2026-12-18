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
  RefreshControl,
  Image,
} from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { useTheme } from '../../context/ThemeContext';
import { classroomAPI } from '../../services/apiClassroom';

export default function TeacherClassroomScreen({ navigation }) {
  const { theme } = useTheme();

  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [menuVisible, setMenuVisible] = useState(null);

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
  const [customColor, setCustomColor] = useState('');
  const [showCustomColorInput, setShowCustomColorInput] = useState(false);

  const colors = [
    { name: 'Moviy', value: '#1976d2' },
    { name: 'To\'q sariq', value: '#f57c00' },
    { name: 'Binafsha', value: '#7b1fa2' },
    { name: 'Yashil', value: '#388e3c' },
    { name: 'Qizil', value: '#d32f2f' },
    { name: 'Pushti', value: '#c2185b' },
    { name: 'Och yashil', value: '#00bcd4' },
    { name: 'To\'q ko\'k', value: '#3f51b5' },
    { name: 'Jigarrang', value: '#795548' },
  ];

  const handleCustomColorApply = () => {
    const colorRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
    if (colorRegex.test(customColor)) {
      setNewClassroom({ ...newClassroom, color: customColor });
      setShowCustomColorInput(false);
      setCustomColor('');
    } else {
      Alert.alert('Xato', 'Rang formati noto\'g\'ri. Masalan: #1976d2');
    }
  };

  useEffect(() => {
    loadClassrooms();
  }, []);

  const [refreshing, setRefreshing] = useState(false);

  const loadClassrooms = async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    else setRefreshing(true);
    const result = await classroomAPI.getMyClassrooms('teacher');
    if (result.success) {
      setClassrooms(result.data);
    }
    setLoading(false);
    setRefreshing(false);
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

  const handleMenuAction = (action, classroom) => {
    setMenuVisible(null);

    switch (action) {
      case 'view_code':
        Alert.alert(
          'Sinf kodi',
          `Kod: ${classroom.code}\n${classroom.isPrivate ? `Parol: ${classroom.password}` : 'Ochiq sinf'}`,
          [{ text: 'OK' }]
        );
        break;
      case 'edit':
        Alert.alert('Tahrirlash', 'Bu funksiya tez orada qo\'shiladi');
        break;
      case 'delete':
        Alert.alert(
          'O\'chirish',
          `"${classroom.name}" sinfini o\'chirmoqchimisiz?`,
          [
            { text: 'Bekor qilish', style: 'cancel' },
            {
              text: 'O\'chirish',
              style: 'destructive',
              onPress: () => {
                setClassrooms(classrooms.filter(c => c.id !== classroom.id));
                Alert.alert('Muvaffaqiyatli', 'Sinf o\'chirildi');
              },
            },
          ]
        );
        break;
    }
  };

  const renderClassroomCard = ({ item }) => (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: theme.cardBackground }]}
      onPress={() => navigation.navigate('ClassroomDetail', { classroomId: item.id, role: 'teacher' })}
      activeOpacity={0.7}
    >
      <View style={[styles.cardHeader, { backgroundColor: item.color }]}>
        <View style={styles.cardHeaderContent}>
          <Text style={styles.cardTitle}>{item.name}</Text>
          <Text style={styles.cardSubject}>{item.subject}</Text>
        </View>
        <View style={styles.cardHeaderActions}>
          {item.isPrivate && (
            <Feather name="lock" size={20} color="#fff" style={{ marginRight: 8 }} />
          )}
          <TouchableOpacity
            onPress={(e) => {
              e.stopPropagation();
              setMenuVisible(menuVisible === item.id ? null : item.id);
            }}
            style={styles.menuButton}
          >
            <Feather name="more-vertical" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.cardBody}>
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

      {/* Menu Dropdown */}
      {menuVisible === item.id && (
        <View style={[styles.menuDropdown, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
          <TouchableOpacity
            style={[styles.menuItem, { borderBottomColor: theme.border }]}
            onPress={() => handleMenuAction('view_code', item)}
          >
            <Feather name="eye" size={18} color={theme.text} />
            <Text style={[styles.menuItemText, { color: theme.text }]}>Kod va parolni ko'rish</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.menuItem, { borderBottomColor: theme.border }]}
            onPress={() => handleMenuAction('edit', item)}
          >
            <Feather name="edit-2" size={18} color={theme.text} />
            <Text style={[styles.menuItemText, { color: theme.text }]}>Tahrirlash</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => handleMenuAction('delete', item)}
          >
            <Feather name="trash-2" size={18} color="#d32f2f" />
            <Text style={[styles.menuItemText, { color: '#d32f2f' }]}>O'chirish</Text>
          </TouchableOpacity>
        </View>
      )}
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent, { backgroundColor: theme.background }]}>
        <Image source={require('../../../assets/loading.gif')} style={styles.loadingGif} resizeMode="contain" />
        <Text style={[styles.loadingText, { color: theme.secondaryText }]}>Sinf ma'lumotlari yuklanmoqda...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.cardBackground, borderBottomColor: theme.border }]}>
        <View style={styles.headerLeft}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Mening sinflarim</Text>
          <Text style={[styles.headerSubtitle, { color: theme.secondaryText }]}>
            O'qituvchi
          </Text>
        </View>
      </View>

      {/* Classrooms List */}
      {classrooms.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Feather name="book" size={64} color={theme.secondaryText} />
          <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
            Hali sinflar yaratilmagan
          </Text>
          <Text style={[styles.emptyHint, { color: theme.secondaryText }]}>
            "+" tugmasini bosib yangi sinf yarating
          </Text>
        </View>
      ) : (
        <FlatList
          data={classrooms}
          renderItem={renderClassroomCard}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadClassrooms(true)}
              tintColor={theme.primary}
              colors={[theme.primary]}
            />
          }
        />
      )}

      {/* FAB */}
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: theme.primary }]}
        onPress={() => setCreateModalVisible(true)}
      >
        <Feather name="plus" size={28} color="#fff" />
      </TouchableOpacity>

      {/* Create Classroom Modal */}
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
                      onPress={() => {
                        setNewClassroom({ ...newClassroom, color: color.value });
                        setShowCustomColorInput(false);
                      }}
                    >
                      {newClassroom.color === color.value && (
                        <Feather name="check" size={20} color="#fff" />
                      )}
                    </TouchableOpacity>
                  ))}

                  {/* Custom Color Button */}
                  <TouchableOpacity
                    style={[
                      styles.colorOption,
                      styles.customColorButton,
                      { borderColor: theme.border, backgroundColor: theme.background },
                      showCustomColorInput && { borderColor: theme.primary, borderWidth: 2 },
                    ]}
                    onPress={() => setShowCustomColorInput(!showCustomColorInput)}
                  >
                    <Feather name="edit-2" size={20} color={theme.primary} />
                  </TouchableOpacity>
                </View>

                {/* Custom Color Input */}
                {showCustomColorInput && (
                  <View style={styles.customColorContainer}>
                    <View style={styles.customColorPreview}>
                      <View style={[styles.colorPreviewBox, { backgroundColor: customColor || '#cccccc' }]} />
                      <TextInput
                        style={[styles.customColorInput, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                        placeholder="#1976d2"
                        placeholderTextColor={theme.secondaryText}
                        value={customColor}
                        onChangeText={setCustomColor}
                        autoCapitalize="none"
                        maxLength={7}
                      />
                    </View>
                    <View style={styles.customColorButtons}>
                      <TouchableOpacity
                        style={[styles.customColorBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
                        onPress={() => {
                          setShowCustomColorInput(false);
                          setCustomColor('');
                        }}
                      >
                        <Text style={[styles.customColorBtnText, { color: theme.text }]}>Bekor qilish</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.customColorBtn, styles.customColorBtnPrimary, { backgroundColor: theme.primary }]}
                        onPress={handleCustomColorApply}
                      >
                        <Text style={styles.customColorBtnTextPrimary}>Qo'llash</Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={[styles.hint, { color: theme.secondaryText, marginTop: 8 }]}>
                      Hex rang kodini kiriting (masalan: #1976d2)
                    </Text>
                  </View>
                )}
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
    paddingVertical: 16,
    paddingTop: 50,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
  },
  profileButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  testButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  testButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  listContent: {
    padding: 16,
    paddingBottom: 112,
  },
  card: {
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'visible',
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
  cardHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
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
  menuButton: {
    padding: 4,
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
  menuDropdown: {
    position: 'absolute',
    top: 60,
    right: 16,
    borderRadius: 8,
    borderWidth: 1,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    zIndex: 1000,
    minWidth: 200,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
  },
  menuItemText: {
    fontSize: 14,
    marginLeft: 12,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 16,
  },
  emptyHint: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 98,
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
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
  loadingGif: { width: 100, height: 100 },
  loadingText: { marginTop: 12, fontSize: 16, fontWeight: '700', opacity: 0.9 },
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
  customColorButton: {
    borderWidth: 2,
  },
  customColorContainer: {
    marginTop: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  customColorPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  colorPreviewBox: {
    width: 50,
    height: 50,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#ddd',
  },
  customColorInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    fontFamily: 'monospace',
  },
  customColorButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  customColorBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
  },
  customColorBtnPrimary: {
    borderWidth: 0,
  },
  customColorBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  customColorBtnTextPrimary: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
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
