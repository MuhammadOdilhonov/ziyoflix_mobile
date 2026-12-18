import React, { useState, useEffect, type RefObject } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  NavigationContainer,
  type NavigationContainerRef,
} from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';
import AppHeader from '../components/common/AppHeader';

import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import SearchScreen from '../screens/search/SearchScreen';
import HomeScreen from '../screens/home/HomeScreen';
import ReelsScreen from '../screens/reels/ReelsScreen';
import CommentsScreen from '../screens/reels/CommentsScreen';
import PodcastsScreen from '../screens/podcasts/PodcastsScreen';
import PodcastDetailScreen from '../screens/podcasts/PodcastDetailScreen';
import TutorialsScreen from '../screens/tutorials/TutorialsScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import StudentOverviewScreen from '../screens/profile/StudentOverviewScreen';
import ActivityScreen from '../screens/profile/ActivityScreen';
import SkillsScreen from '../screens/profile/SkillsScreen';
import LeaderboardScreen from '../screens/profile/LeaderboardScreen';
import AchievementsScreen from '../screens/profile/AchievementsScreen';
import MarketScreen from '../screens/profile/MarketScreen';
import PlatformNewsScreen from '../screens/profile/PlatformNewsScreen';
import SavedReelsScreen from '../screens/profile/SavedReelsScreen';
import LikesCommentsScreen from '../screens/profile/LikesCommentsScreen';
import SubmittedAssignmentsScreen from '../screens/profile/SubmittedAssignmentsScreen';
import SubmissionDetailScreen from '../screens/profile/SubmissionDetailScreen';
import TestResultsScreen from '../screens/profile/TestResultsScreen';
import TestResultDetailScreen from '../screens/profile/TestResultDetailScreen';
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
import { useLanguage } from '../context/LanguageContext';
import type { RootStackParamList, MainTabsParamList } from '../types';

type FeatherName = ComponentProps<typeof Feather>['name'];

const Tab = createBottomTabNavigator<MainTabsParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

function Tabs() {
  const { theme, isDarkMode } = useTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const iconMap: Record<string, FeatherName> = {
    Home: 'home',
    Reels: 'play-circle',
    Podcasts: 'video',
    Course: 'book-open',
    Classroom: 'layers',
    Channels: 'users',
  };

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: true,
        header: () => <AppHeader transparent />,
        tabBarActiveTintColor: theme.activeTab,
        tabBarInactiveTintColor: theme.inactiveTab,
        tabBarStyle: {
          position: 'absolute',
          bottom: Math.max(insets.bottom, 10) + 8,
          left: 14,
          right: 14,
          height: 64,
          paddingTop: 6,
          paddingBottom: 6,
          paddingHorizontal: 6,
          borderRadius: 28,
          borderTopWidth: 1,
          borderWidth: 1,
          borderColor: isDarkMode ? 'rgba(148, 163, 184, 0.16)' : 'rgba(15, 23, 42, 0.08)',
          backgroundColor: isDarkMode ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.96)',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: isDarkMode ? 0.42 : 0.14,
          shadowRadius: 18,
          elevation: 14,
        },
        tabBarItemStyle: {
          paddingVertical: 2,
        },
        tabBarLabelStyle: {
          fontSize: 10.5,
          fontWeight: '700',
          marginTop: 1,
        },
        tabBarIcon: ({ color, focused }) => (
          <View
            style={[
              styles.tabIconPill,
              focused && {
                backgroundColor: isDarkMode
                  ? 'rgba(6, 182, 212, 0.18)'
                  : 'rgba(16, 185, 129, 0.14)',
              },
            ]}
          >
            <Feather name={iconMap[route.name] ?? 'circle'} color={color} size={19} />
          </View>
        ),
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: t('tabs.home') }} />
      <Tab.Screen name="Reels" component={ReelsScreen} options={{ headerShown: false, title: t('tabs.reels') }} />
      <Tab.Screen name="Podcasts" component={PodcastsScreen} options={{ title: t('tabs.podcasts') }} />
      <Tab.Screen name="Course" component={TutorialsScreen} options={{ title: t('tabs.courses') }} />
      <Tab.Screen name="Classroom" component={ClassroomHomeScreen} options={{ headerShown: false, title: t('tabs.classroom') }} />
      <Tab.Screen name="Channels" component={ChannelsScreen} options={{ title: t('tabs.channels') }} />
    </Tab.Navigator>
  );
}

interface RootNavigationProps {
  navigationRef: RefObject<NavigationContainerRef<RootStackParamList> | null>;
  onStateChange: () => void;
}

export default function RootNavigation({ navigationRef, onStateChange }: RootNavigationProps) {
  const { theme, isDarkMode } = useTheme();
  const { t } = useLanguage();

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
        <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: t('profile.title') }} />
        <Stack.Screen name="StudentOverview" component={StudentOverviewScreen} />
        <Stack.Screen name="Activity" component={ActivityScreen} />
        <Stack.Screen name="Skills" component={SkillsScreen} />
        <Stack.Screen name="Leaderboard" component={LeaderboardScreen} />
        <Stack.Screen name="Achievements" component={AchievementsScreen} />
        <Stack.Screen name="Market" component={MarketScreen} />
        <Stack.Screen name="PlatformNews" component={PlatformNewsScreen} />
        <Stack.Screen name="PurchasedCourses" component={PurchasedCoursesScreen} />
        <Stack.Screen name="SavedReels" component={SavedReelsScreen} />
        <Stack.Screen name="LikesComments" component={LikesCommentsScreen} />
        <Stack.Screen name="SubmittedAssignments" component={SubmittedAssignmentsScreen} />
        <Stack.Screen name="SubmissionDetail" component={SubmissionDetailScreen} />
        <Stack.Screen name="TestResults" component={TestResultsScreen} />
        <Stack.Screen name="TestResultDetail" component={TestResultDetailScreen} />
        <Stack.Screen name="Wallet" component={WalletScreen} />
        <Stack.Screen name="QRScanner" component={QRScannerScreen} />
        <Stack.Screen name="Certificates" component={CertificatesScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} />
        <Stack.Screen name="MySubscriptions" component={MySubscriptionsScreen} />
        <Stack.Screen name="ChannelProfile" component={ChannelProfileScreen} />
        <Stack.Screen name="PodcastDetail" component={PodcastDetailScreen} />
        <Stack.Screen name="ReelsViewer" component={ReelsScreen} />
        <Stack.Screen name="CommentsScreen" component={CommentsScreen as React.ComponentType} />
        <Stack.Screen name="CategoryDetail" component={CategoryDetailScreen} />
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

const styles = StyleSheet.create({
  tabIconPill: {
    width: 40,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
