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
  ActivityIndicator,
  Alert,
  RefreshControl,
  Image,
} from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { useTheme } from '../../context/ThemeContext';
import { classroomAPI } from '../../services/apiClassroom';

export default function StudentClassroomScreen({ navigation }) {
  const { theme } = useTheme();

  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [joinModalVisible, setJoinModalVisible] = useState(false);

  // Join classroom form
  const [joinCode, setJoinCode] = useState('');
  const [joinPassword, setJoinPassword] = useState('');
  const [showJoinPassword, setShowJoinPassword] = useState(false);

  useEffect(() => {
    loadClassrooms();
  }, []);

  const [refreshing, setRefreshing] = useState(false);

  const loadClassrooms = async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    else setRefreshing(true);
    const result = await classroomAPI.getMyClassrooms('student');
    if (result.success) {
      setClassrooms(result.data);
    }
    setLoading(false);
    setRefreshing(false);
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

  const renderClassroomCard = ({ item }) => (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: theme.cardBackground }]}
      onPress={() => navigation.navigate('ClassroomDetail', { classroomId: item.id, role: 'student' })}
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
      </View>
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
            O'quvchi
          </Text>
        </View>
      </View>

      {/* Classrooms List */}
      {classrooms.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Feather name="book-open" size={64} color={theme.secondaryText} />
          <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
            Hali sinflarga qo'shilmagansiz
          </Text>
          <Text style={[styles.emptyHint, { color: theme.secondaryText }]}>
            "+" tugmasini bosib sinfga qo'shiling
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
        onPress={() => setJoinModalVisible(true)}
      >
        <Feather name="plus" size={28} color="#fff" />
      </TouchableOpacity>

      {/* Join Classroom Modal */}
      <Modal
        visible={joinModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setJoinModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.cardBackground }]}>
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
  profileButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 16,
    paddingBottom: 112,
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
  hint: {
    fontSize: 12,
    marginTop: 4,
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
  loadingGif: { width: 100, height: 100 },
  loadingText: { marginTop: 12, fontSize: 16, fontWeight: '700', opacity: 0.9 },
});
