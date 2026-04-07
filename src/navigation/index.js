import React, { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';
import AppHeader from '../components/common/AppHeader';

import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import HomeScreen from '../screens/home/HomeScreen';
import ReelsScreen from '../screens/reels/ReelsScreen';
import CommentsScreen from '../screens/reels/CommentsScreen';
import MoviesScreen from '../screens/movies/MoviesScreen';
import TutorialsScreen from '../screens/tutorials/TutorialsScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import SavedReelsScreen from '../screens/profile/SavedReelsScreen';
import LikesCommentsScreen from '../screens/profile/LikesCommentsScreen';
import SubmittedAssignmentsScreen from '../screens/profile/SubmittedAssignmentsScreen';
import TestResultsScreen from '../screens/profile/TestResultsScreen';
import WalletScreen from '../screens/profile/WalletScreen';
import SettingsScreen from '../screens/profile/SettingsScreen';
import PurchasedCoursesScreen from '../screens/profile/PurchasedCoursesScreen';
import ChannelsScreen from '../screens/channels/ChannelsScreen';
import ChannelProfileScreen from '../screens/channels/ChannelProfileScreen';
import MySubscriptionsScreen from '../screens/profile/MySubscriptionsScreen';
import NotificationsScreen from '../screens/notifications/NotificationsScreen';
import OnboardingScreen from '../screens/onboarding/OnboardingScreen';
import CategoryDetailScreen from '../screens/tutorials/CategoryDetailScreen';
import MovieCategoryScreen from '../screens/movies/MovieCategoryScreen';
import MovieDetailsScreen from '../screens/movies/MovieDetailsScreen';
import MovieVideoScreen from '../screens/movies/MovieVideoScreen';
import CourseDetailScreen from '../screens/tutorials/CourseDetailScreen';
import VideoPlayerScreen from '../screens/tutorials/VideoPlayerScreen';
import TestScreen from '../screens/tutorials/TestScreen';
import TaskUploadScreen from '../screens/tutorials/TaskUploadScreen';
import MonthlyTestScreen from '../screens/tutorials/MonthlyTestScreen';
import MonthlyAssignmentScreen from '../screens/tutorials/MonthlyAssignmentScreen';
import ClassroomHomeScreen from '../screens/classroom/ClassroomHomeScreen';
import ClassroomListScreen from '../screens/classroom/ClassroomListScreen';
import TeacherClassroomScreen from '../screens/classroom/TeacherClassroomScreen';
import StudentClassroomScreen from '../screens/classroom/StudentClassroomScreen';
import TeacherDashboardScreen from '../screens/classroom/TeacherDashboardScreen';
import StudentDashboardScreen from '../screens/classroom/StudentDashboardScreen';
import ClassroomDetailScreen from '../screens/classroom/ClassroomDetailScreen';
import TeacherProfileScreen from '../screens/classroom/TeacherProfileScreen';
import ClassroomTestPage from '../screens/classroom/ClassroomTestPage';
import ContentTypeSelectionScreen from '../screens/classroom/ContentTypeSelectionScreen';
import CreateMaterialScreen from '../screens/classroom/CreateMaterialScreen';
import CreateAssignmentScreen from '../screens/classroom/CreateAssignmentScreen';
import CreateTestScreen from '../screens/classroom/CreateTestScreen';
import CreateQuestionScreen from '../screens/classroom/CreateQuestionScreen';
import ClassworkDetailScreen from '../screens/classroom/ClassworkDetailScreen';
import ViewFileScreen from '../screens/classroom/ViewFileScreen';
import StudentClassroomDetailScreen from '../screens/classroom/StudentClassroomDetailScreen';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function Tabs() {
  const { theme } = useTheme();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: true,
        header: () => <AppHeader transparent />,
        tabBarActiveTintColor: theme.activeTab,
        tabBarInactiveTintColor: theme.inactiveTab,
        tabBarStyle: {
          backgroundColor: theme.tabBarBackground,
          borderTopColor: theme.tabBarBorder,
        },
        tabBarIcon: ({ color, size }) => {
          const map = {
            Home: 'home',
            Reels: 'play-circle',
            Movies: 'film',
            Course: 'book',
            Classroom: 'book-open',
            Channels: 'users',
            Profile: 'user',
          };
          return <Feather name={map[route.name] || 'circle'} color={color} size={size} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: 'Bosh sahifa' }} />
      <Tab.Screen name="Reels" component={ReelsScreen} options={{ headerShown: false, title: 'Reels' }} />
      <Tab.Screen name="Movies" component={MoviesScreen} options={{ title: 'Kinolar' }} />
      <Tab.Screen name="Course" component={TutorialsScreen} options={{ title: 'Kurslar' }} />
      <Tab.Screen name="Classroom" component={ClassroomHomeScreen} options={{ headerShown: false, title: 'Sinflar' }} />
      <Tab.Screen name="Channels" component={ChannelsScreen} options={{ title: 'Kanallar' }} />
    </Tab.Navigator>
  );
}

function AuthStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Create account' }} />
    </Stack.Navigator>
  );
}

export default function RootNavigation({ navigationRef, onStateChange }) {
  const { theme, isDarkMode } = useTheme();

  // Create custom navigation theme based on our theme
  const navigationTheme = {
    dark: isDarkMode,
    colors: {
      primary: theme.primary,
      background: theme.background,
      card: theme.cardBackground,
      text: theme.text,
      border: theme.border,
      notification: theme.primary,
    },
  };

  const [isFirstLaunch, setIsFirstLaunch] = useState(null);

  useEffect(() => {
    const checkFirstLaunch = async () => {
      try {
        const value = await AsyncStorage.getItem('alreadyLaunched');
        // If value is null, it's the first launch
        setIsFirstLaunch(value === null);
      } catch (error) {
        console.error('Error checking first launch:', error);
        setIsFirstLaunch(false); // Fallback to main app
      }
    };
    checkFirstLaunch();
  }, []);

  if (isFirstLaunch === null) {
    return null;
  }

  return (
    <NavigationContainer
      ref={navigationRef}
      theme={navigationTheme}
      onStateChange={onStateChange}
    >
      <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName={isFirstLaunch ? 'Onboarding' : 'MainTabs'}>
        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        <Stack.Screen name="MainTabs" component={Tabs} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
        <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profil' }} />
        <Stack.Screen name="PurchasedCourses" component={PurchasedCoursesScreen} options={{ headerShown: false }} />
        <Stack.Screen name="SavedReels" component={SavedReelsScreen} options={{ headerShown: false }} />
        <Stack.Screen name="LikesComments" component={LikesCommentsScreen} options={{ headerShown: false }} />
        <Stack.Screen name="SubmittedAssignments" component={SubmittedAssignmentsScreen} options={{ headerShown: false }} />
        <Stack.Screen name="TestResults" component={TestResultsScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Wallet" component={WalletScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Settings" component={SettingsScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} />
        <Stack.Screen name="MySubscriptions" component={MySubscriptionsScreen} options={{ headerShown: false }} />
        <Stack.Screen name="ChannelProfile" component={ChannelProfileScreen} options={{ headerShown: false }} />
        <Stack.Screen name="ReelsViewer" component={ReelsScreen} options={{ headerShown: false }} />
        <Stack.Screen name="CommentsScreen" component={CommentsScreen} options={{ headerShown: false }} />
        <Stack.Screen name="CategoryDetail" component={CategoryDetailScreen} />
        <Stack.Screen name="MovieCategory" component={MovieCategoryScreen} />
        <Stack.Screen name="MovieDetails" component={MovieDetailsScreen} options={{ headerShown: false }} />
        <Stack.Screen name="MovieVideo" component={MovieVideoScreen} options={{ headerShown: false }} />
        <Stack.Screen name="CourseDetail" component={CourseDetailScreen} />
        <Stack.Screen name="VideoPlayer" component={VideoPlayerScreen} />
        <Stack.Screen name="LessonTest" component={TestScreen} />
        <Stack.Screen name="TaskUpload" component={TaskUploadScreen} />
        <Stack.Screen name="MonthlyTest" component={MonthlyTestScreen} />
        <Stack.Screen name="MonthlyAssignment" component={MonthlyAssignmentScreen} />
        <Stack.Screen name="ClassroomList" component={ClassroomListScreen} options={{ headerShown: false }} />
        <Stack.Screen name="TeacherClassroom" component={TeacherClassroomScreen} options={{ headerShown: false }} />
        <Stack.Screen name="StudentClassroom" component={StudentClassroomScreen} options={{ headerShown: false }} />
        <Stack.Screen name="TeacherDashboard" component={TeacherDashboardScreen} options={{ headerShown: false }} />
        <Stack.Screen name="StudentDashboard" component={StudentDashboardScreen} options={{ headerShown: false }} />
        <Stack.Screen name="ClassroomDetail" component={ClassroomDetailScreen} options={{ headerShown: false }} />
        <Stack.Screen name="TeacherProfile" component={TeacherProfileScreen} options={{ headerShown: false }} />
        <Stack.Screen name="ClassroomTest" component={ClassroomTestPage} options={{ headerShown: false }} />
        <Stack.Screen name="ContentTypeSelection" component={ContentTypeSelectionScreen} options={{ headerShown: false }} />
        <Stack.Screen name="CreateMaterial" component={CreateMaterialScreen} options={{ headerShown: false }} />
        <Stack.Screen name="CreateAssignment" component={CreateAssignmentScreen} options={{ headerShown: false }} />
        <Stack.Screen name="CreateTest" component={CreateTestScreen} options={{ headerShown: false }} />
        <Stack.Screen name="CreateQuestion" component={CreateQuestionScreen} options={{ headerShown: false }} />
        <Stack.Screen name="ClassworkDetail" component={ClassworkDetailScreen} options={{ headerShown: false }} />
        <Stack.Screen name="ViewFile" component={ViewFileScreen} options={{ headerShown: false }} />
        <Stack.Screen name="StudentClassroomDetail" component={StudentClassroomDetailScreen} options={{ headerShown: false }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
