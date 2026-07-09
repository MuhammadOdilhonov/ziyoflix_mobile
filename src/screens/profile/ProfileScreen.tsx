// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Animated,
  Dimensions,
  Modal,
  ActivityIndicator,
  Platform
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { devicesAPI } from '../../services/apiDevices';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useNavigation } from '@react-navigation/native';
import { BaseUrlReels } from '../../services/apiService';

const { width } = Dimensions.get('window');

export default function ProfileScreen() {
  const { user, logout, isAuthenticated } = useAuth();
  const { theme, isDarkMode, toggleTheme } = useTheme();
  const navigation = useNavigation();
  const scrollY = useRef(new Animated.Value(0)).current;
  const [isLoading, setIsLoading] = useState(false);

  const handleLogout = async () => {
    setIsLoading(true);
    try {
      // 1. Get current device ID (calls /devices/)
      const deviceId = await devicesAPI.getCurrentDeviceDbId();
      console.log('Logout Sequence: Device ID detected:', deviceId);

      // 2. Logout device (calls /devices/{id}/logout/)
      if (deviceId) {
        await devicesAPI.logoutDevice(deviceId);
        console.log('Logout Sequence: Server logout successful');
      } else {
        console.log('Logout Sequence: No device ID found, skipping server logout');
      }
    } catch (error) {
      console.error('Logout Sequence Error (Ignored):', error);
    } finally {
      // 3. Clear AsyncStorage (Preserve Onboarding & Theme)
      const keys = await AsyncStorage.getAllKeys();
      const keysToKeep = ['alreadyLaunched', 'theme_preference'];
      const keysToRemove = keys.filter(key => !keysToKeep.includes(key));

      if (keysToRemove.length > 0) {
        await AsyncStorage.multiRemove(keysToRemove);
      }
      console.log('Logout Sequence: Local storage cleared (preserved settings)');

      // 4. Exit (Navigate to Login)
      setIsLoading(false);
      logout();
    }
  };


  const insets = useSafeAreaInsets();

  const STATUS_BAR_HEIGHT = insets.top;
  const HEADER_HEIGHT = 60; // Height of the navbar part
  const TOTAL_HEADER_HEIGHT = STATUS_BAR_HEIGHT + HEADER_HEIGHT;

  const headerBgOpacity = scrollY.interpolate({
    inputRange: [50, 150],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const stickyContentOpacity = scrollY.interpolate({
    inputRange: [150, 200],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const stickyTranslateY = scrollY.interpolate({
    inputRange: [150, 200],
    outputRange: [20, 0],
    extrapolate: 'clamp',
  });

  const mainProfileOpacity = scrollY.interpolate({
    inputRange: [50, 150],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const mainProfileScale = scrollY.interpolate({
    inputRange: [50, 150],
    outputRange: [1, 0.8],
    extrapolate: 'clamp',
  });

  const menuItems = [
    { title: 'Umumiy analiz', icon: 'bar-chart', iconType: 'Ionicons', onPress: () => { } },
    { title: 'Mening obunalarim', icon: 'people', iconType: 'Ionicons', onPress: () => navigation.navigate('MySubscriptions') },
    { title: 'Video darsliklari', icon: 'play-circle', iconType: 'Ionicons', onPress: () => navigation.navigate('PurchasedCourses') },
    { title: 'Saqlangan Reels', icon: 'film', iconType: 'Ionicons', onPress: () => navigation.navigate('SavedReels') },
    { title: 'Yuborgan vazifalar', icon: 'document-text', iconType: 'Ionicons', onPress: () => navigation.navigate('SubmittedAssignments') },
    { title: 'Testlar', icon: 'clipboard', iconType: 'Ionicons', onPress: () => navigation.navigate('TestResults') },
    { title: 'Olgan sertifikatlar', icon: 'trophy', iconType: 'Ionicons', onPress: () => navigation.navigate('Certificates') },
    { title: 'Like & Comment', icon: 'heart', iconType: 'Ionicons', onPress: () => navigation.navigate('LikesComments') },
    { title: 'Hamyon', icon: 'wallet', iconType: 'Ionicons', onPress: () => navigation.navigate('Wallet') },
    { title: 'QR-kod skaneri', icon: 'qr-code', iconType: 'Ionicons', onPress: () => navigation.navigate('QRScanner') },
    { title: 'Sozlamalar', icon: 'settings', iconType: 'Ionicons', onPress: () => navigation.navigate('Settings') },
    { title: 'Chiqish', icon: 'log-out', iconType: 'Ionicons', onPress: handleLogout, isLogout: true },
  ];


  // Show login screen if not authenticated
  if (!isAuthenticated) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        {/* Theme Toggle Button */}
        <TouchableOpacity
          style={[styles.themeToggle, { backgroundColor: theme.cardBackground, top: STATUS_BAR_HEIGHT + 10 }]}
          onPress={toggleTheme}
        >
          <Text style={styles.themeIcon}>{isDarkMode ? '☀️' : '🌙'}</Text>
        </TouchableOpacity>

        <View style={styles.loginContainer}>
          <View style={styles.loginCard}>
            <Ionicons name="person-circle" size={80} color={theme.text} style={styles.loginIcon} />
            <Text style={[styles.loginTitle, { color: theme.text }]}>Hisobingizga kiring</Text>
            <Text style={[styles.loginSubtitle, { color: theme.secondaryText }]}>
              Profilingizni ko'rish va barcha imkoniyatlardan foydalanish uchun tizimga kiring
            </Text>

            <TouchableOpacity
              style={[styles.loginButton, { backgroundColor: '#0ea5e9' }]}
              onPress={() => navigation.navigate('Login')}
            >
              <Text style={styles.loginButtonText}>Kirish</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.registerButton, { borderColor: theme.border }]}
              onPress={() => navigation.navigate('Register')}
            >
              <Text style={[styles.registerButtonText, { color: theme.text }]}>Ro'yxatdan o'tish</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>

      {/* STICKY HEADER BACKGROUND */}
      <Animated.View
        style={[
          styles.stickyHeaderBackground,
          {
            height: TOTAL_HEADER_HEIGHT,
            backgroundColor: theme.cardBackground,
            opacity: headerBgOpacity,
            borderBottomWidth: 1,
            borderBottomColor: theme.border
          }
        ]}
      />

      {/* STICKY HEADER CONTENT */}
      <View style={[styles.stickyHeaderContainer, { height: TOTAL_HEADER_HEIGHT, paddingTop: STATUS_BAR_HEIGHT }]}>
        <View style={styles.stickyLeft}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => navigation.canGoBack() && navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color={theme.text} />
          </TouchableOpacity>

          <Animated.View style={[
            styles.stickyInfo,
            {
              opacity: stickyContentOpacity,
              transform: [{ translateY: stickyTranslateY }]
            }
          ]}>
            <Image
              source={{ uri: BaseUrlReels + user?.avatar || 'https://via.placeholder.com/120x120/4F46E5/FFFFFF?text=U' }}
              style={[styles.stickyAvatar, { borderColor: theme.border }]}
            />
            <View style={styles.stickyTextContainer}>
              <Text style={[styles.stickyName, { color: theme.text }]} numberOfLines={1}>{user?.name}</Text>
              <Text style={[styles.stickyUsername, { color: theme.secondaryText }]} numberOfLines={1}>@{user?.username}</Text>
            </View>
          </Animated.View>
        </View>

        <TouchableOpacity style={styles.headerButton} onPress={toggleTheme}>
          <Text style={{ fontSize: 20 }}>{isDarkMode ? '☀️' : '🌙'}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingTop: TOTAL_HEADER_HEIGHT + 20 }}
      >
        {/* Profile Header */}
        <Animated.View
          style={[
            styles.profileHeader,
            {
              opacity: mainProfileOpacity,
              transform: [{ scale: mainProfileScale }]
            }
          ]}
        >
          <View style={[styles.imageContainer, { borderColor: theme.border }]}>
            <Image
              source={{
                uri: BaseUrlReels + user?.avatar || 'https://via.placeholder.com/120x120/4F46E5/FFFFFF?text=U'
              }}
              style={styles.profileImage}
            />
          </View>
          <Text style={[styles.userName, { color: theme.text }]}>
            {user?.first_name || 'Foydalanuvchi'}
          </Text>
          <Text style={[styles.userNickname, { color: theme.secondaryText }]}>
            @{user?.username || 'username'}
          </Text>
        </Animated.View>

        {/* Menu Items */}
        <View style={styles.menuContainer}>
          {menuItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.menuItem,
                {
                  backgroundColor: theme.cardBackground,
                  borderBottomColor: theme.border,
                  borderBottomWidth: index < menuItems.length - 1 ? 0.5 : 0,
                  marginBottom: 20
                }
              ]}
              onPress={item.onPress}
            >
              <View style={styles.menuItemLeft}>
                <Ionicons
                  name={item.icon}
                  size={22}
                  color={item.isLogout ? '#ef4444' : theme.text}
                  style={styles.menuIcon}
                />
                <Text
                  style={[
                    styles.menuTitle,
                    {
                      color: item.isLogout ? '#ef4444' : theme.text
                    }
                  ]}
                >
                  {item.title}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={theme.secondaryText}
              />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <Modal
        transparent={true}
        animationType="fade"
        visible={isLoading}
        onRequestClose={() => { }}
      >
        <View style={styles.modalBackground}>
          <View style={[styles.activityIndicatorWrapper, { backgroundColor: theme.cardBackground }]}>
            <ActivityIndicator size="large" color="#0ea5e9" />
            <Text style={[styles.loadingText, { color: theme.text }]}>Chiqilmoqda...</Text>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const darkTheme = {
  background: '#0b1220',
  cardBackground: '#111827',
  text: '#e5e7eb',
  secondaryText: '#94a3b8',
  border: '#1f2937',
};

const lightTheme = {
  background: '#f8fafc',
  cardBackground: '#ffffff',
  text: '#1e293b',
  secondaryText: '#64748b',
  border: '#e2e8f0',
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  themeToggle: {
    position: 'absolute',
    top: 50,
    right: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  themeIcon: {
    fontSize: 20,
  },
  profileHeader: {
    alignItems: 'center',
    paddingBottom: 30,
    paddingHorizontal: 20,
  },
  stickyHeaderBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  stickyHeaderContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  stickyLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
  },
  stickyInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
    flex: 1,
  },
  stickyAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    marginRight: 10,
  },
  stickyTextContainer: {
    flex: 1,
  },
  stickyName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  stickyUsername: {
    fontSize: 12,
  },
  imageContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 4,
    padding: 4,
    marginBottom: 16,
  },
  profileImage: {
    width: '100%',
    height: '100%',
    borderRadius: 56,
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  userNickname: {
    fontSize: 16,
    fontWeight: '500',
  },
  menuContainer: {
    marginHorizontal: 20,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 30,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  menuIcon: {
    marginRight: 16,
    width: 24,
    textAlign: 'center',
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: '500',
    flex: 1,
  },
  arrow: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  loginContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  loginCard: {
    width: '100%',
    maxWidth: 350,
    alignItems: 'center',
    padding: 30,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  loginIcon: {
    marginBottom: 20,
  },
  loginTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  loginSubtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 22,
  },
  loginButton: {
    width: '100%',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 16,
  },
  loginButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  registerButton: {
    width: '100%',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  registerButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  modalBackground: {
    flex: 1,
    alignItems: 'center',
    flexDirection: 'column',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  activityIndicatorWrapper: {
    padding: 20,
    borderRadius: 12,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 150,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: '500',
  },
});
