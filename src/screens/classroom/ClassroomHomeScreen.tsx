// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React from 'react';
import { View, ActivityIndicator, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import TeacherClassroomScreen from './TeacherClassroomScreen';
import StudentClassroomScreen from './StudentClassroomScreen';

export default function ClassroomHomeScreen({ navigation }) {
  const { user, loading } = useAuth();
  const { theme } = useTheme();
  const { t } = useLanguage();

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  if (!user) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background, padding: 20 }]}>
        <Text style={[styles.title, { color: theme.text }]}>{t('classroom.notLogged')}</Text>
        <Text style={[styles.subtitle, { color: theme.secondaryText }]}>
          {t('classroom.notLoggedSub')}
        </Text>
        <TouchableOpacity
          style={[styles.button, { backgroundColor: theme.primary }]}
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={styles.buttonText}>{t('classroom.loginRegister')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Check user role from different possible fields
  // Backend might send: role, user_type, is_teacher, etc.
  let userRole = 'student'; // default

  if (user) {
    // Check various possible role fields
    if (user.role === 'teacher' || user.role === 'Teacher') {
      userRole = 'teacher';
    } else if (user.user_type === 'teacher' || user.user_type === 'Teacher') {
      userRole = 'teacher';
    } else if (user.is_teacher === true) {
      userRole = 'teacher';
    }
    // For testing: if username/email contains 'teacher', make them teacher
    else if (user.username?.toLowerCase().includes('teacher') ||
      user.email?.toLowerCase().includes('teacher')) {
      userRole = 'teacher';
    }
  }

  console.log('ClassroomHomeScreen - User:', user);
  console.log('ClassroomHomeScreen - Detected role:', userRole);

  // Render appropriate screen based on role
  if (userRole === 'teacher') {
    return <TeacherClassroomScreen navigation={navigation} />;
  } else {
    return <StudentClassroomScreen navigation={navigation} />;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 30,
    paddingHorizontal: 20,
  },
  button: {
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 12,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
