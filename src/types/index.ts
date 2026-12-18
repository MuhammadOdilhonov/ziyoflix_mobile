/**
 * ZiyoFlix — markaziy TypeScript type'lari.
 * Domen modellari, auth, theme va navigatsiya param'lari shu yerda turadi.
 */
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';

// ─────────────────────────────────────────────────────────────
// Domen modellari
// ─────────────────────────────────────────────────────────────

export type UserRole = 'user' | 'student' | 'teacher' | 'admin' | 'director';

export interface User {
  id: number | string;
  email?: string | null;
  phone?: string | null;
  username?: string | null;
  name?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  role?: UserRole;
  avatar?: string | null;
  slug?: string | null;
  [key: string]: unknown;
}

export interface AuthTokens {
  access: string | null;
  refresh: string | null;
}

/** apiLogin / apiRegister / googleAuth qaytaradigan natija shakli */
export interface AuthResult {
  success: boolean;
  data?: unknown;
  user?: User;
  tokens?: AuthTokens;
  created?: boolean;
  message?: string;
  error?: string;
}

export interface LoginCredentials {
  email?: string;
  username?: string;
  phone?: string;
  password: string;
}

export interface RegisterPayload {
  email?: string;
  phone?: string;
  password: string;
  first_name?: string;
  last_name?: string;
  name?: string;
  role?: UserRole;
  [key: string]: unknown;
}

export type MovieType = 'movie' | 'serial';

export interface MovieCategory {
  id: string;
  name: string;
  desc?: string;
  cover?: string;
  banner?: string;
}

export interface Movie {
  id: number | string;
  title: string;
  slug?: string;
  poster?: string;
  release_date?: string;
  duration?: number;
  type?: MovieType;
  rating?: number;
  categoryId?: string;
}

export interface Reel {
  id: string | number;
  title?: string;
  likes?: number;
  url: string;
  [key: string]: unknown;
}

export interface Channel {
  id: number | string;
  title: string;
  slug?: string;
  description?: string;
  avatar?: string;
  banner?: string;
  verified?: boolean;
  created_at?: string;
  subscriber_count?: number;
  videos?: number;
  topic?: string;
}

export interface Banner {
  id: number;
  title: string;
  image: string;
  image_mobile?: string;
  image_tablet?: string;
  alt_text?: string;
  position?: string;
  order?: number;
  start_at?: string | null;
  end_at?: string | null;
  is_active?: boolean;
  target_url?: string;
}

// ─────────────────────────────────────────────────────────────
// Theme
// ─────────────────────────────────────────────────────────────

export interface ThemeColors {
  background: string;
  cardBackground: string;
  cardBackgroundTransparent: string;
  modalBackground: string;
  text: string;
  secondaryText: string;
  placeholderText: string;
  border: string;
  cardBorder: string;
  primary: string;
  primaryText: string;
  secondary: string;
  success: string;
  error: string;
  warning: string;
  inputBackground: string;
  inputBorder: string;
  inputText: string;
  tabBarBackground: string;
  tabBarBorder: string;
  activeTab: string;
  inactiveTab: string;
  headerBackground: string;
  headerText: string;
  overlay: string;
  shadow: string;
}

export interface ThemeContextValue {
  theme: ThemeColors;
  isDarkMode: boolean;
  toggleTheme: () => Promise<void>;
  loading: boolean;
}

export interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  colorScheme: 'dark' | 'light';
  setColorScheme: (scheme: 'dark' | 'light') => void;
  login: (credentials: LoginCredentials) => Promise<AuthResult>;
  register: (userData: RegisterPayload) => Promise<AuthResult>;
  googleAuth: (googleToken: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
}

// ─────────────────────────────────────────────────────────────
// Navigatsiya param'lari
// ─────────────────────────────────────────────────────────────

export type RootStackParamList = {
  Onboarding: undefined;
  MainTabs: undefined;
  Login: undefined;
  Register: undefined;
  Search: { initialQuery?: string } | undefined;
  Profile: undefined;
  PurchasedCourses: undefined;
  SavedReels: undefined;
  LikesComments: undefined;
  SubmittedAssignments: undefined;
  SubmissionDetail: { submissionId: number | string; title?: string; item?: any };
  TestResults: undefined;
  TestResultDetail: { resultId: number | string; title?: string; item?: any };
  Wallet: undefined;
  QRScanner: undefined;
  Certificates: undefined;
  Settings: undefined;
  Notifications: undefined;
  MySubscriptions: undefined;
  ChannelProfile: { channelId?: number | string; slug?: string } | undefined;
  ReelsViewer: { reelId?: string | number } | undefined;
  CommentsScreen: { reelId?: string | number } | undefined;
  CategoryDetail: { categoryId?: string } | undefined;
  PodcastDetail: { slug: string; podcast?: unknown } | undefined;
  StudentOverview: undefined;
  Activity: undefined;
  Skills: undefined;
  Leaderboard: undefined;
  Achievements: undefined;
  Market: undefined;
  PlatformNews: undefined;
  CourseDetail: { courseId?: number | string; courseSlug?: string } | undefined;
  VideoPlayer: { url?: string; title?: string } | undefined;
  LessonTest: { testId?: number | string } | undefined;
  TaskUpload: { taskId?: number | string } | undefined;
  MonthlyTest: { monthId?: string } | undefined;
  MonthlyAssignment: { monthId?: string } | undefined;
  ClassroomList: undefined;
  TeacherClassroom: { classroomId?: number | string } | undefined;
  StudentClassroom: { classroomId?: number | string } | undefined;
  TeacherDashboard: undefined;
  StudentDashboard: undefined;
  ClassroomDetail: { classroomId?: number | string } | undefined;
  TeacherProfile: { teacherId?: number | string } | undefined;
  ClassroomTest: { testId?: number | string } | undefined;
  ContentTypeSelection: { classroomId?: number | string } | undefined;
  CreateMaterial: { classroomId?: number | string } | undefined;
  CreateAssignment: { classroomId?: number | string } | undefined;
  CreateTest: { classroomId?: number | string } | undefined;
  CreateQuestion: { testId?: number | string } | undefined;
  ClassworkDetail: { classworkId?: number | string } | undefined;
  ViewFile: { url?: string; name?: string } | undefined;
  StudentClassroomDetail: { classroomId?: number | string } | undefined;
};

export type MainTabsParamList = {
  Home: undefined;
  Reels: undefined;
  Podcasts: undefined;
  Course: undefined;
  Classroom: undefined;
  Channels: undefined;
  Profile: undefined;
};

/** Stack ekran prop'lari uchun qisqartma */
export type RootStackScreenProps<T extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, T>;

/** Tab ekran prop'lari (root stack bilan kompozit) */
export type MainTabScreenProps<T extends keyof MainTabsParamList> =
  CompositeScreenProps<
    BottomTabScreenProps<MainTabsParamList, T>,
    NativeStackScreenProps<RootStackParamList>
  >;
