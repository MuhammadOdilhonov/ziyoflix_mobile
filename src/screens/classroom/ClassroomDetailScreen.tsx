// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { useTheme } from '../../context/ThemeContext';
import { classroomAPI } from '../../services/apiClassroom';

// Import enhanced tab components
import StreamTabEnhanced from './tabs/StreamTabEnhanced';
import ClassworkTabEnhanced from './tabs/ClassworkTabEnhanced';
import SubmissionsTabEnhanced from './tabs/SubmissionsTabEnhanced';
import QuestionsTabEnhanced from './tabs/QuestionsTabEnhanced';
import StudentsTab from './tabs/StudentsTab';
import GradesTabEnhanced from './tabs/GradesTabEnhanced';

const { width } = Dimensions.get('window');

export default function ClassroomDetailScreen({ navigation, route }) {
  const { classroomId, role = 'student' } = route.params;
  const { theme } = useTheme();

  const [classroom, setClassroom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('stream');

  // Define tabs based on role
  const teacherTabs = [
    { id: 'stream', label: 'Oqim', icon: 'home' },
    { id: 'classwork', label: 'Darslar', icon: 'book' },
    { id: 'submissions', label: 'Topshirilgan', icon: 'file-text' },
    { id: 'questions', label: 'Savollar', icon: 'help-circle' },
    { id: 'students', label: 'O\'quvchilar', icon: 'users' },
    { id: 'grades', label: 'Baholar', icon: 'award' },
  ];

  const studentTabs = [
    { id: 'stream', label: 'Oqim', icon: 'home' },
    { id: 'classwork', label: 'Darslar', icon: 'book' },
    { id: 'questions', label: 'Savollar', icon: 'help-circle' },
  ];

  const tabs = role === 'teacher' ? teacherTabs : studentTabs;

  useEffect(() => {
    console.log('ClassroomDetailScreen - classroomId:', classroomId);
    loadClassroom();
  }, [classroomId]);

  const loadClassroom = async () => {
    setLoading(true);
    console.log('loadClassroom - fetching classroom data:', classroomId);
    const result = await classroomAPI.getClassroom(classroomId);
    console.log('loadClassroom - result:', result);
    if (result.success) {
      setClassroom(result.data);
    } else {
      console.error('Failed to load classroom:', result.error);
    }
    setLoading(false);
  };

  const renderTabContent = () => {
    console.log('renderTabContent - activeTab:', activeTab, 'role:', role, 'classroomId:', classroomId);
    switch (activeTab) {
      case 'stream':
        return <StreamTabEnhanced classroomId={classroomId} role={role} navigation={navigation} />;
      case 'classwork':
        return role === 'teacher' ?
          <ClassworkTabEnhanced classroomId={classroomId} role={role} navigation={navigation} /> :
          <ClassworkTabEnhanced classroomId={classroomId} role={role} navigation={navigation} />;
      case 'submissions':
        return <SubmissionsTabEnhanced classroomId={classroomId} role={role} navigation={navigation} />;
      case 'questions':
        return <QuestionsTabEnhanced classroomId={classroomId} role={role} navigation={navigation} />;
      case 'students':
        return <StudentsTab classroomId={classroomId} role={role} navigation={navigation} />;
      case 'grades':
        return <GradesTabEnhanced classroomId={classroomId} role={role} navigation={navigation} />;
      default:
        return <StreamTabEnhanced classroomId={classroomId} role={role} navigation={navigation} />;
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
          <TouchableOpacity style={styles.menuButton}>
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
});
