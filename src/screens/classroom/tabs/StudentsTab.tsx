// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Share,
  Alert,
  Image
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { useTheme } from '../../../context/ThemeContext';
import { classroomAPI } from '../../../services/apiClassroom';

export default function StudentsTab({ classroomId, role, navigation }) {
  const { theme } = useTheme();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [classroom, setClassroom] = useState(null);

  useEffect(() => {
    loadStudents();
    loadClassroomInfo();
  }, [classroomId]);

  const loadStudents = async () => {
    setLoading(true);
    // Note: getStudents should now return statistics in the new format
    const result = await classroomAPI.getStudents(classroomId);
    if (result.success) {
      setStudents(result.data);
    }
    setLoading(false);
  };

  const loadClassroomInfo = async () => {
    const result = await classroomAPI.getClassroom(classroomId);
    if (result.success) {
      setClassroom(result.data);
    }
  };

  const handleInvite = async () => {
    // Logic to invite students (Share code or link)
    const code = classroom?.code || '';
    try {
      await Share.share({
        message: `Ziyo-Flix sinfiga qo'shiling! Kod: ${code}`,
      });
    } catch (error) {
      Alert.alert("Xato", "Ulashishda xatolik");
    }
  };

  const handleViewStudent = (student) => {
    // Navigate to the full detail screen
    navigation.navigate('StudentClassroomDetail', {
      classroomId,
      studentId: student.id,
      studentName: student.name || student.full_name
    });
  };

  const renderStudent = ({ item }) => {
    // Safe access to statistics with fallbacks
    const stats = item.statistics || {};
    const totalAssignments = stats.total_assignments || stats.totalAssignments || 2;
    const completedAssignments = stats.completed_assignments || stats.completedAssignments || 0;
    // Handle different possible field names for average
    const avgRaw = stats.overall_average || stats.average_score || stats.averageGrade || 0;
    const averageScore = Math.round(Number(avgRaw)); // ensure number

    return (
      <View style={[styles.studentCard, { backgroundColor: theme.cardBackground }]}>
        <View style={[styles.avatarContainer, { backgroundColor: theme.primary }]}>
          {item.avatar ? (
            <Image source={{ uri: item.avatar }} style={styles.avatarImage} />
          ) : (
            <Text style={styles.avatarText}>
              {(item.name || item.full_name || '?').charAt(0).toUpperCase()}
            </Text>
          )}
        </View>

        <Text style={[styles.studentName, { color: theme.text }]}>
          {item.name || item.full_name || 'Anonim'}
        </Text>
        <Text style={[styles.studentHandle, { color: theme.primary }]}>
          @{item.username}
        </Text>
        <Text style={[styles.studentEmail, { color: theme.secondaryText }]}>
          {item.email}
        </Text>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: theme.secondaryText }]}>Topshiriqlar</Text>
            <Text style={[styles.statValue, { color: theme.text }]}>
              {completedAssignments}/{totalAssignments}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: theme.secondaryText }]}>O'rtacha ball</Text>
            <Text style={[styles.statValue, { color: theme.text }]}>
              {averageScore}%
            </Text>
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: theme.border }]} />

        <View style={styles.cardFooter}>
          <View style={styles.dateInfo}>
            <Feather name="calendar" size={14} color={theme.secondaryText} />
            <Text style={[styles.dateText, { color: theme.secondaryText }]}>
              {item.joinedAt ? new Date(item.joinedAt).toLocaleDateString('uz-UZ', { year: 'numeric', month: 'short', day: 'numeric' }) : 'Yaqinda qo\'shildi'}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.viewButton, { backgroundColor: theme.primary }]}
            onPress={() => handleViewStudent(item)}
          >
            <Feather name="eye" size={16} color="#fff" />
            <Text style={styles.viewButtonText}>Ko'rish</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: theme.text }]}>O'quvchilar</Text>
        <Text style={[styles.headerSubtitle, { color: theme.secondaryText }]}>{students.length} ta o'quvchi</Text>
      </View>

      <View style={styles.inviteContainer}>
        <TouchableOpacity
          style={[styles.inviteButton, { backgroundColor: '#2196f3' }]}
          onPress={handleInvite}
        >
          <Feather name="mail" size={20} color="#fff" />
          <Text style={styles.inviteButtonText}>Taklif qilish</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={students}
        renderItem={renderStudent}
        keyExtractor={(item) => item.id?.toString() || Math.random().toString()}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Feather name="users" size={64} color={theme.secondaryText} />
            <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
              Hali o'quvchilar yo'q
            </Text>
          </View>
        }
      />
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
    flex: 1
  },
  header: {
    padding: 16,
    paddingBottom: 8,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
  },
  inviteContainer: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  inviteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12, // Increased border radius
    gap: 8,
  },
  inviteButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  listContent: {
    padding: 16,
    paddingTop: 0,
  },
  studentCard: {
    borderRadius: 16,
    padding: 24,
    marginBottom: 16,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  avatarContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarImage: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  avatarText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  studentName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
    textAlign: 'center'
  },
  studentHandle: {
    fontSize: 14,
    marginBottom: 4,
  },
  studentEmail: {
    fontSize: 14,
    marginBottom: 20,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    paddingHorizontal: 10,
    marginBottom: 20,
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    marginBottom: 6,
    fontWeight: '500'
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  divider: {
    height: 1,
    width: '100%',
    marginBottom: 16,
    opacity: 0.5
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  },
  dateInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateText: {
    fontSize: 12,
  },
  viewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 8,
    gap: 6,
  },
  viewButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 64,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 16,
    textAlign: 'center',
  }
});
