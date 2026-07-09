// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Dimensions,
  RefreshControl
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTheme } from '../../../context/ThemeContext';
import { classroomAPI } from '../../../services/apiClassroom';

const { width } = Dimensions.get('window');

export default function GradesTabEnhanced({ classroomId, role, navigation }) {
  const { theme, isDark } = useTheme();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [data, setData] = useState(null);

  useEffect(() => {
    loadGrades();
  }, [classroomId]);

  const loadGrades = async () => {
    setLoading(true);
    try {
      const result = await classroomAPI.getClassroomGrades(classroomId);
      if (result.success) {
        setData(result.data);
      } else {
        // Fallback or error
        console.error("Grades load failed:", result.error);
      }
    } catch (error) {
      console.error('Error loading grades:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadGrades();
  };

  const getScoreColor = (percentage) => {
    if (percentage >= 90) return '#10b981'; // Green
    if (percentage >= 70) return '#3b82f6'; // Blue
    if (percentage >= 50) return '#f59e0b'; // Amber
    return '#ef4444'; // Red
  };

  const handleExport = () => {
    Alert.alert('Eksport', 'Baholar jurnalini yuklab olishni xohlaysizmi?', [
      { text: 'Bekor qilish', style: 'cancel' },
      { text: 'Excel', onPress: () => Alert.alert('Xabar', 'Fayl tayyorlanmoqda...') },
      { text: 'PDF', onPress: () => Alert.alert('Xabar', 'Fayl tayyorlanmoqda...') }
    ]);
  };

  if (loading && !refreshing) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  const summary = data?.summary || {
    total_students: 0,
    total_assignments: 0,
    total_questions: 0,
    total_tests: 0,
    class_average: 0
  };

  const students = data?.students || [];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.primary]} />}
    >
      <View style={styles.header}>
        <View>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Baholar jurnali</Text>
          <Text style={[styles.headerSubtitle, { color: theme.secondaryText }]}>{summary.total_students} ta o'quvchi</Text>
        </View>
        <TouchableOpacity style={[styles.exportBtn, { backgroundColor: theme.primary }]} onPress={handleExport}>
          <Feather name="download" size={18} color="#fff" />
          <Text style={styles.exportBtnText}>Eksport</Text>
        </TouchableOpacity>
      </View>

      {/* Summary Stats Grid */}
      <View style={styles.statsGrid}>
        <View style={[styles.statItem, { backgroundColor: theme.cardBackground }]}>
          <View style={[styles.statIconCircle, { backgroundColor: '#3b82f620' }]}>
            <Feather name="users" size={20} color="#3b82f6" />
          </View>
          <Text style={[styles.statValue, { color: theme.text }]}>{summary.total_students}</Text>
          <Text style={[styles.statLabel, { color: theme.secondaryText }]}>O'quvchilar</Text>
        </View>
        <View style={[styles.statItem, { backgroundColor: theme.cardBackground }]}>
          <View style={[styles.statIconCircle, { backgroundColor: '#10b98120' }]}>
            <Feather name="trending-up" size={20} color="#10b981" />
          </View>
          <Text style={[styles.statValue, { color: theme.text }]}>{Math.round(summary.class_average)}%</Text>
          <Text style={[styles.statLabel, { color: theme.secondaryText }]}>O'rtacha ball</Text>
        </View>
        <View style={[styles.statItem, { backgroundColor: theme.cardBackground }]}>
          <View style={[styles.statIconCircle, { backgroundColor: '#f59e0b20' }]}>
            <Feather name="clipboard" size={20} color="#f59e0b" />
          </View>
          <Text style={[styles.statValue, { color: theme.text }]}>{summary.total_assignments}</Text>
          <Text style={[styles.statLabel, { color: theme.secondaryText }]}>Topshiriqlar</Text>
        </View>
        <View style={[styles.statItem, { backgroundColor: theme.cardBackground }]}>
          <View style={[styles.statIconCircle, { backgroundColor: '#8b5cf620' }]}>
            <Feather name="check-square" size={20} color="#8b5cf6" />
          </View>
          <Text style={[styles.statValue, { color: theme.text }]}>{summary.total_tests}</Text>
          <Text style={[styles.statLabel, { color: theme.secondaryText }]}>Testlar</Text>
        </View>
      </View>

      {/* Students List */}
      <View style={styles.listSection}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>O'quvchilar natijalari</Text>
        {students.length === 0 ? (
          <View style={styles.emptyBox}>
            <Feather name="info" size={40} color={theme.secondaryText} />
            <Text style={{ color: theme.secondaryText, marginTop: 10 }}>Hali baholar mavjud emas</Text>
          </View>
        ) : (
          students.map((item, index) => {
            const color = getScoreColor(item.overall_average);
            return (
              <TouchableOpacity
                key={index}
                style={[styles.studentCard, { backgroundColor: theme.cardBackground }]}
                onPress={() => navigation.navigate('StudentClassroomDetail', { studentId: item.student.id, classroomId })}
              >
                <View style={styles.cardMain}>
                  <View style={styles.studentInfo}>
                    <View style={[styles.avatar, { backgroundColor: theme.primary + '20' }]}>
                      <Text style={[styles.avatarText, { color: theme.primary }]}>
                        {(item.student.first_name || item.student.username || '?').charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View>
                      <Text style={[styles.studentName, { color: theme.text }]}>
                        {item.student.first_name ? `${item.student.first_name} ${item.student.last_name || ''}` : item.student.username}
                      </Text>
                      <Text style={[styles.studentHandle, { color: theme.secondaryText }]}>@{item.student.username}</Text>
                    </View>
                  </View>
                  <View style={styles.scoreBox}>
                    <Text style={[styles.scorePercent, { color: color }]}>{Math.round(item.overall_average)}%</Text>
                    <View style={[styles.scoreBarBg, { backgroundColor: isDark ? '#1e293b' : '#f1f5f9' }]}>
                      <View style={[styles.scoreBarFill, { width: `${item.overall_average}%`, backgroundColor: color }]} />
                    </View>
                  </View>
                </View>

                <View style={[styles.cardFooter, { borderTopColor: isDark ? '#1e293b' : '#f1f5f9' }]}>
                  <View style={styles.footerStat}>
                    <Feather name="file-text" size={14} color={theme.secondaryText} />
                    <Text style={[styles.footerStatText, { color: theme.secondaryText }]}>
                      {item.completed_assignments}/{item.total_assignments} vazifa
                    </Text>
                  </View>
                  <View style={styles.footerStat}>
                    <Feather name="check-circle" size={14} color={theme.secondaryText} />
                    <Text style={[styles.footerStatText, { color: theme.secondaryText }]}>
                      {item.completed_tests}/{item.total_tests} test
                    </Text>
                  </View>
                  <Feather name="chevron-right" size={18} color={theme.secondaryText} />
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </View>
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    fontSize: 14,
    marginTop: 2,
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 10,
    gap: 8,
  },
  exportBtnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 12,
  },
  statItem: {
    width: (width - 32 - 12) / 2,
    padding: 16,
    borderRadius: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  statIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  statValue: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  listSection: {
    padding: 20,
    marginTop: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  studentCard: {
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardMain: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  studentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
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
    fontSize: 12,
  },
  scoreBox: {
    alignItems: 'flex-end',
    width: 80,
  },
  scorePercent: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  scoreBarBg: {
    width: '100%',
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  scoreBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 16,
  },
  footerStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  footerStatText: {
    fontSize: 12,
    fontWeight: '500',
  },
});
