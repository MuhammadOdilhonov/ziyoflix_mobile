// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { useTheme } from '../../../context/ThemeContext';
import { classroomAPI } from '../../../services/apiClassroom';

export default function GradesTabEnhanced({ classroomId, role }) {
  const { theme } = useTheme();
  const [grades, setGrades] = useState([]);
  const [students, setStudents] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    classAverage: 0,
    highestScore: 0,
    totalAssignments: 0,
  });

  useEffect(() => {
    loadGrades();
  }, [classroomId]);

  const loadGrades = async () => {
    setLoading(true);
    const [gradesResult, studentsResult, assignmentsResult] = await Promise.all([
      classroomAPI.getGrades(classroomId),
      classroomAPI.getStudents(classroomId),
      classroomAPI.getAssignments(classroomId),
    ]);

    if (gradesResult.success) {
      setGrades(gradesResult.data);
      calculateStats(gradesResult.data, studentsResult.data);
    }
    if (studentsResult.success) {
      setStudents(studentsResult.data);
    }
    if (assignmentsResult.success) {
      const gradableAssignments = assignmentsResult.data.filter(
        a => a.type === 'assignment' || a.type === 'quiz'
      );
      setAssignments(gradableAssignments);
    }
    setLoading(false);
  };

  const calculateStats = (gradesData, studentsData) => {
    if (gradesData.length === 0 || studentsData.length === 0) {
      return;
    }

    // Calculate student averages
    const studentAverages = studentsData.map(student => {
      const studentGrades = gradesData.filter(g => g.studentId === student.id);
      if (studentGrades.length === 0) return 0;

      const total = studentGrades.reduce((sum, g) => sum + g.grade, 0);
      const maxTotal = studentGrades.reduce((sum, g) => sum + g.maxPoints, 0);
      return maxTotal > 0 ? (total / maxTotal) * 100 : 0;
    });

    const classAverage = studentAverages.reduce((sum, avg) => sum + avg, 0) / studentAverages.length;
    const highestScore = Math.max(...studentAverages);

    setStats({
      classAverage: classAverage.toFixed(1),
      highestScore: highestScore.toFixed(1),
      totalAssignments: assignments.length,
    });
  };

  const getGradeColor = (percentage) => {
    if (percentage >= 90) return '#388e3c'; // A'lo
    if (percentage >= 70) return '#1976d2'; // Yaxshi
    if (percentage >= 50) return '#f57c00'; // O'rtacha
    return '#d32f2f'; // Qoniqarsiz
  };

  const getGradeLabel = (percentage) => {
    if (percentage >= 90) return 'A\'lo';
    if (percentage >= 70) return 'Yaxshi';
    if (percentage >= 50) return 'O\'rtacha';
    return 'Qoniqarsiz';
  };

  const handleExport = () => {
    Alert.alert(
      'Eksport',
      'Baholar jurnalini qaysi formatda eksport qilmoqchisiz?',
      [
        { text: 'Excel', onPress: () => Alert.alert('Excel', 'Excel fayl yuklanmoqda...') },
        { text: 'PDF', onPress: () => Alert.alert('PDF', 'PDF fayl yuklanmoqda...') },
        { text: 'Bekor qilish', style: 'cancel' },
      ]
    );
  };

  const getStudentGrade = (studentId, assignmentId) => {
    const grade = grades.find(g => g.studentId === studentId && g.assignmentId === assignmentId);
    return grade;
  };

  const calculateStudentTotal = (studentId) => {
    const studentGrades = grades.filter(g => g.studentId === studentId);
    const total = studentGrades.reduce((sum, g) => sum + g.grade, 0);
    const maxTotal = studentGrades.reduce((sum, g) => sum + g.maxPoints, 0);
    return { total, maxTotal, percentage: maxTotal > 0 ? (total / maxTotal) * 100 : 0 };
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Baholar jurnali</Text>
          <TouchableOpacity
            style={[styles.exportButton, { backgroundColor: theme.primary }]}
            onPress={handleExport}
          >
            <Feather name="download" size={18} color="#fff" />
            <Text style={styles.exportButtonText}>Eksport</Text>
          </TouchableOpacity>
        </View>

        {/* Stats Cards */}
        <View style={styles.statsContainer}>
          <View style={[styles.statCard, { backgroundColor: theme.cardBackground }]}>
            <View style={[styles.statIcon, { backgroundColor: '#1976d220' }]}>
              <Feather name="users" size={24} color="#1976d2" />
            </View>
            <Text style={[styles.statValue, { color: theme.text }]}>{students.length}</Text>
            <Text style={[styles.statLabel, { color: theme.secondaryText }]}>O'quvchi</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: theme.cardBackground }]}>
            <View style={[styles.statIcon, { backgroundColor: '#388e3c20' }]}>
              <Feather name="trending-up" size={24} color="#388e3c" />
            </View>
            <Text style={[styles.statValue, { color: theme.text }]}>{stats.classAverage}%</Text>
            <Text style={[styles.statLabel, { color: theme.secondaryText }]}>Sinf o'rtachasi</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: theme.cardBackground }]}>
            <View style={[styles.statIcon, { backgroundColor: '#f57c0020' }]}>
              <Feather name="award" size={24} color="#f57c00" />
            </View>
            <Text style={[styles.statValue, { color: theme.text }]}>{stats.highestScore}%</Text>
            <Text style={[styles.statLabel, { color: theme.secondaryText }]}>Eng yuqori ball</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: theme.cardBackground }]}>
            <View style={[styles.statIcon, { backgroundColor: '#7b1fa220' }]}>
              <Feather name="file-text" size={24} color="#7b1fa2" />
            </View>
            <Text style={[styles.statValue, { color: theme.text }]}>{assignments.length}</Text>
            <Text style={[styles.statLabel, { color: theme.secondaryText }]}>Topshiriq</Text>
          </View>
        </View>
      </View>

      {/* Grades Table */}
      <View style={[styles.tableContainer, { backgroundColor: theme.cardBackground }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View>
            {/* Table Header */}
            <View style={[styles.tableHeader, { backgroundColor: theme.background }]}>
              <View style={[styles.studentColumn, styles.headerCell]}>
                <Text style={[styles.headerText, { color: theme.text }]}>O'quvchi</Text>
              </View>
              {assignments.map((assignment, index) => (
                <View key={assignment.id} style={[styles.gradeColumn, styles.headerCell]}>
                  <Text style={[styles.headerText, { color: theme.text }]} numberOfLines={2}>
                    {assignment.title}
                  </Text>
                  <Text style={[styles.headertext, { color: theme.secondaryText }]}>
                    /{assignment.points}
                  </Text>
                </View>
              ))}
              <View style={[styles.totalColumn, styles.headerCell]}>
                <Text style={[styles.headerText, { color: theme.text }]}>Jami</Text>
              </View>
              <View style={[styles.averageColumn, styles.headerCell]}>
                <Text style={[styles.headerText, { color: theme.text }]}>O'rtacha</Text>
              </View>
            </View>

            {/* Table Body */}
            {students.map((student, studentIndex) => {
              const studentTotal = calculateStudentTotal(student.id);
              const gradeColor = getGradeColor(studentTotal.percentage);

              return (
                <View
                  key={student.id}
                  style={[
                    styles.tableRow,
                    studentIndex % 2 === 0 && { backgroundColor: theme.background + '80' },
                  ]}
                >
                  <View style={styles.studentColumn}>
                    <View style={styles.studentCell}>
                      <View style={[styles.avatarSmall, { backgroundColor: theme.primary + '20' }]}>
                        <Text style={[styles.avatarTextSmall, { color: theme.primary }]}>
                          {student.name.charAt(0)}
                        </Text>
                      </View>
                      <View style={styles.studentInfo}>
                        <Text style={[styles.studentName, { color: theme.text }]} numberOfLines={1}>
                          {student.name}
                        </Text>
                        <Text style={[styles.studentUsername, { color: theme.secondaryText }]}>
                          @{student.username}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {assignments.map((assignment) => {
                    const grade = getStudentGrade(student.id, assignment.id);
                    return (
                      <View key={assignment.id} style={styles.gradeColumn}>
                        {grade ? (
                          <View style={styles.gradeCell}>
                            <Text style={[styles.gradeText, { color: getGradeColor((grade.grade / grade.maxPoints) * 100) }]}>
                              {grade.grade}
                            </Text>
                          </View>
                        ) : (
                          <View style={styles.gradeCell}>
                            <Text style={[styles.noGradeText, { color: theme.secondaryText }]}>-</Text>
                          </View>
                        )}
                      </View>
                    );
                  })}

                  <View style={styles.totalColumn}>
                    <View style={styles.totalCell}>
                      <Text style={[styles.totalText, { color: theme.text }]}>
                        {studentTotal.total}/{studentTotal.maxTotal}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.averageColumn}>
                    <View style={[styles.averageCell, { backgroundColor: gradeColor + '20' }]}>
                      <Text style={[styles.averageText, { color: gradeColor }]}>
                        {studentTotal.percentage.toFixed(1)}%
                      </Text>
                      <Text style={[styles.gradeLabel, { color: gradeColor }]}>
                        {getGradeLabel(studentTotal.percentage)}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        </ScrollView>
      </View>

      {/* Legend */}
      <View style={[styles.legend, { backgroundColor: theme.cardBackground }]}>
        <Text style={[styles.legendTitle, { color: theme.text }]}>Ball ranglari:</Text>
        <View style={styles.legendItems}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#388e3c' }]} />
            <Text style={[styles.legendText, { color: theme.text }]}>A'lo (90-100%)</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#1976d2' }]} />
            <Text style={[styles.legendText, { color: theme.text }]}>Yaxshi (70-89%)</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#f57c00' }]} />
            <Text style={[styles.legendText, { color: theme.text }]}>O'rtacha (50-69%)</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#d32f2f' }]} />
            <Text style={[styles.legendText, { color: theme.text }]}>Qoniqarsiz (0-49%)</Text>
          </View>
        </View>
      </View>
    </ScrollView>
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
    padding: 16,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  exportButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    flex: 1,
    minWidth: 150,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  statIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  statValue: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 13,
    textAlign: 'center',
  },
  tableContainer: {
    margin: 16,
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  tableHeader: {
    flexDirection: 'row',
    borderBottomWidth: 2,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.05)',
  },
  headerCell: {
    padding: 12,
    justifyContent: 'center',
  },
  studentColumn: {
    width: 200,
  },
  gradeColumn: {
    width: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  totalColumn: {
    width: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  averageColumn: {
    width: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  headertext: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 2,
  },
  studentCell: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
  },
  avatarSmall: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarTextSmall: {
    fontSize: 16,
    fontWeight: '600',
  },
  studentInfo: {
    flex: 1,
  },
  studentName: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 2,
  },
  studentUsername: {
    fontSize: 12,
  },
  gradeCell: {
    padding: 8,
  },
  gradeText: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  noGradeText: {
    fontSize: 16,
    textAlign: 'center',
  },
  totalCell: {
    padding: 8,
  },
  totalText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  averageCell: {
    padding: 8,
    borderRadius: 8,
    minWidth: 80,
    alignItems: 'center',
  },
  averageText: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 2,
  },
  gradeLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  legend: {
    margin: 16,
    padding: 16,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  legendTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
  },
  legendItems: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 6,
  },
  legendText: {
    fontSize: 13,
  },
});
