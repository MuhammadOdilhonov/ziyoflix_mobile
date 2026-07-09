import React, { useState, useEffect, type RefObject } from 'react';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  NavigationContainer,
  type NavigationContainerRef,
} from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Feather from 'react-native-vector-icons/Feather';
import type { ComponentProps } from 'react';
import AppHeader from '../components/common/AppHeader';

import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import SearchScreen from '../screens/search/SearchScreen';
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
import QRScannerScreen from '../screens/profile/QRScannerScreen';
import CertificatesScreen from '../screens/profile/CertificatesScreen';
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
import { useTheme } from '../context/ThemeContext';
import type { RootStackParamList, MainTabsParamList } from '../types';

type FeatherName = ComponentProps<typeof Feather>['name'];

const Tab = createBottomTabNavigator<MainTabsParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

function Tabs() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

  const iconMap: Record<string, FeatherName> = {
    Home: 'home',
    Reels: 'play-circle',
    Movies: 'film',
    Course: 'book',
    Classroom: 'book-open',
    Channels: 'users',
    Profile: 'user',
  };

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
          borderTopWidth: StyleSheet.hairlineWidth,
          height: 56 + insets.bottom,
          paddingBottom: Math.max(insets.bottom, 6),
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 0,
        },
        tabBarIconStyle: {
          marginBottom: 0,
        },
        tabBarIcon: ({ color, size }) => (
          <Feather name={iconMap[route.name] ?? 'circle'} color={color} size={22} />
        ),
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

interface RootNavigationProps {
  navigationRef: RefObject<NavigationContainerRef<RootStackParamList> | null>;
  onStateChange: () => void;
}

export default function RootNavigation({ navigationRef, onStateChange }: RootNavigationProps) {
  const { theme, isDarkMode } = useTheme();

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
    fonts: {
      regular: { fontFamily: 'System', fontWeight: '400' as const },
      medium: { fontFamily: 'System', fontWeight: '500' as const },
      bold: { fontFamily: 'System', fontWeight: '700' as const },
      heavy: { fontFamily: 'System', fontWeight: '900' as const },
    },
  };

  const [isFirstLaunch, setIsFirstLaunch] = useState<boolean | null>(null);

  useEffect(() => {
    const checkFirstLaunch = async () => {
      try {
        const value = await AsyncStorage.getItem('alreadyLaunched');
        setIsFirstLaunch(value === null);
      } catch (error) {
        console.error('Error checking first launch:', error);
        setIsFirstLaunch(false);
      }
    };
    checkFirstLaunch();
  }, []);

  if (isFirstLaunch === null) {
    return null;
  }

  return (
    <NavigationContainer ref={navigationRef} theme={navigationTheme} onStateChange={onStateChange}>
      <Stack.Navigator
        screenOptions={{ headerShown: false }}
        initialRouteName={isFirstLaunch ? 'Onboarding' : 'MainTabs'}
      >
        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        <Stack.Screen name="MainTabs" component={Tabs} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
        <Stack.Screen name="Search" component={SearchScreen} />
        <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profil' }} />
        <Stack.Screen name="PurchasedCourses" component={PurchasedCoursesScreen} />
        <Stack.Screen name="SavedReels" component={SavedReelsScreen} />
        <Stack.Screen name="LikesComments" component={LikesCommentsScreen} />
        <Stack.Screen name="SubmittedAssignments" component={SubmittedAssignmentsScreen} />
        <Stack.Screen name="TestResults" component={TestResultsScreen} />
        <Stack.Screen name="Wallet" component={WalletScreen} />
        <Stack.Screen name="QRScanner" component={QRScannerScreen} />
        <Stack.Screen name="Certificates" component={CertificatesScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} />
        <Stack.Screen name="MySubscriptions" component={MySubscriptionsScreen} />
        <Stack.Screen name="ChannelProfile" component={ChannelProfileScreen} />
        <Stack.Screen name="ReelsViewer" component={ReelsScreen} />
        <Stack.Screen name="CommentsScreen" component={CommentsScreen as React.ComponentType} />
        <Stack.Screen name="CategoryDetail" component={CategoryDetailScreen} />
        <Stack.Screen name="MovieCategory" component={MovieCategoryScreen} />
        <Stack.Screen name="MovieDetails" component={MovieDetailsScreen} />
        <Stack.Screen name="MovieVideo" component={MovieVideoScreen} />
        <Stack.Screen name="CourseDetail" component={CourseDetailScreen} />
        <Stack.Screen name="VideoPlayer" component={VideoPlayerScreen} />
        <Stack.Screen name="LessonTest" component={TestScreen} />
        <Stack.Screen name="TaskUpload" component={TaskUploadScreen} />
        <Stack.Screen name="MonthlyTest" component={MonthlyTestScreen} />
        <Stack.Screen name="MonthlyAssignment" component={MonthlyAssignmentScreen} />
        <Stack.Screen name="ClassroomList" component={ClassroomListScreen} />
        <Stack.Screen name="TeacherClassroom" component={TeacherClassroomScreen} />
        <Stack.Screen name="StudentClassroom" component={StudentClassroomScreen} />
        <Stack.Screen name="TeacherDashboard" component={TeacherDashboardScreen} />
        <Stack.Screen name="StudentDashboard" component={StudentDashboardScreen} />
        <Stack.Screen name="ClassroomDetail" component={ClassroomDetailScreen} />
        <Stack.Screen name="TeacherProfile" component={TeacherProfileScreen} />
        <Stack.Screen name="ClassroomTest" component={ClassroomTestPage} />
        <Stack.Screen name="ContentTypeSelection" component={ContentTypeSelectionScreen} />
        <Stack.Screen name="CreateMaterial" component={CreateMaterialScreen} />
        <Stack.Screen name="CreateAssignment" component={CreateAssignmentScreen} />
        <Stack.Screen name="CreateTest" component={CreateTestScreen} />
        <Stack.Screen name="CreateQuestion" component={CreateQuestionScreen} />
        <Stack.Screen name="ClassworkDetail" component={ClassworkDetailScreen} />
        <Stack.Screen name="ViewFile" component={ViewFileScreen} />
        <Stack.Screen name="StudentClassroomDetail" component={StudentClassroomDetailScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
