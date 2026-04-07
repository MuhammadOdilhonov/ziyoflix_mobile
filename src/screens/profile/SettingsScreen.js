import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
  Switch,
  Alert,
  Image,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { profileSettingsAPI } from '../../services/apiProfileSettings';
import * as ImagePicker from 'expo-image-picker';
import { devicesAPI } from '../../services/apiDevices';
import apiService from '../../services/apiService';

// Helper function to parse device information
const parseDeviceInfo = (device) => {
  const { device_name, os, location } = device;

  // If device_name contains bullet points, it's already formatted
  // Format: "browser • os • location"
  if (device_name && device_name.includes('•')) {
    const parts = device_name.split('•').map(p => p.trim());

    // If we have 3 parts, device_name is complete
    if (parts.length === 3) {
      return {
        displayName: parts[0], // browser/app name
        displayOS: parts[1],   // OS info
        displayLocation: parts[2], // location
      };
    }
    // If we have 2 parts, check what's missing
    else if (parts.length === 2) {
      // Usually: "browser • os" or "browser • location"
      return {
        displayName: parts[0],
        displayOS: parts[1],
        displayLocation: location && location !== 'Unknown' ? location : '',
      };
    }
  }

  // Fallback: use individual fields, but clean them
  const displayOS = os && os !== device_name ? os : '';
  const displayLocation = location && location !== 'Unknown' ? location : '';

  return {
    displayName: device_name || 'Unknown Device',
    displayOS,
    displayLocation,
  };
};

export default function SettingsScreen() {
  const { theme, toggleTheme, isDarkMode } = useTheme();
  const navigation = useNavigation();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');

  const [profileData, setProfileData] = useState({
    firstName: '',
    lastName: '',
    slug: '',
    email: '',
    phone: '',
    location: '',
    birthDate: '',
    website: '',
    bio: '',
    avatar: '',
  });

  const [slugInfo, setSlugInfo] = useState({ slug: '', available: null, loading: false });
  const [slugManual, setSlugManual] = useState(false);
  const [slugEditMode, setSlugEditMode] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [originalProfileData, setOriginalProfileData] = useState(null);
  const [devices, setDevices] = useState([]);
  const [devicesLoading, setDevicesLoading] = useState(false);

  // Modal State
  const [logoutModalVisible, setLogoutModalVisible] = useState(false);
  const [logoutType, setLogoutType] = useState(null); // 'single' | 'all'
  const [targetDeviceId, setTargetDeviceId] = useState(null);
  const [targetDeviceName, setTargetDeviceName] = useState('');
  const [logoutLoading, setLogoutLoading] = useState(false);

  const [settings, setSettings] = useState({
    twoFactorAuth: false,
    studentNotifications: true,
    taskNotifications: true,
    courseNotifications: true,
    financialNotifications: true,
    systemNotifications: true,
    emailNotifications: true,
    language: 'O\'zbekcha',
    timezone: 'Toshkent (UTC+5)',
    currency: 'USD ($)',
    dateFormat: 'DD/MM/YYYY',
    profileVisibility: 'Ommaviy',
    emailVisibility: false,
    phoneVisibility: false,
    locationVisibility: true,
  });

  useEffect(() => {
    loadUserData();
    if (activeTab === 'devices') {
      loadDevices();
    }
  }, [user, activeTab]);

  useEffect(() => {
    if (!slugEditMode) return;
    const name = `${profileData.firstName} ${profileData.lastName}`.trim();
    let cancelled = false;
    if (name) {
      setSlugInfo((s) => ({ ...s, loading: true }));
      const timer = setTimeout(async () => {
        try {
          const res = await profileSettingsAPI.generateSlug(name);
          if (!cancelled) {
            if (res.success && res.data) {
              setSlugInfo({
                slug: res.data.slug,
                available: !!res.data.available,
                loading: false,
                message: res.data.message || '',
                original_slug: res.data.original_slug || ''
              });
              if (!slugManual) {
                setProfileData((prev) => ({ ...prev, slug: res.data.slug }));
              }
            } else {
              setSlugInfo((s) => ({ ...s, loading: false }));
            }
          }
        } catch (e) {
          if (!cancelled) setSlugInfo((s) => ({ ...s, loading: false }));
        }
      }, 400);
      return () => { cancelled = true; clearTimeout(timer); };
    } else {
      setSlugInfo({ slug: '', available: null, loading: false, message: '', original_slug: '' });
    }
  }, [profileData.firstName, profileData.lastName, slugManual, slugEditMode]);

  // Validate manual slug edits with the same API (using provided text)
  useEffect(() => {
    if (!slugManual || !slugEditMode) return;
    const val = (profileData.slug || '').trim();
    let cancelled = false;
    if (val) {
      setSlugInfo((s) => ({ ...s, loading: true }));
      const timer = setTimeout(async () => {
        try {
          const res = await profileSettingsAPI.generateSlug(val);
          if (!cancelled) {
            setSlugInfo({
              slug: res.data?.slug || val,
              available: !!res.data?.available,
              loading: false,
              message: res.data?.message || '',
              original_slug: res.data?.original_slug || ''
            });
          }
        } catch (e) {
          if (!cancelled) setSlugInfo((s) => ({ ...s, loading: false }));
        }
      }, 400);
      return () => { cancelled = true; clearTimeout(timer); };
    } else {
      setSlugInfo({ slug: '', available: null, loading: false });
    }
  }, [profileData.slug, slugManual, slugEditMode]);

  const loadUserData = async () => {
    try {
      const res = await profileSettingsAPI.getProfile();
      if (res.success && res.data) {
        const d = res.data;
        const data = {
          firstName: d.first_name || '',
          lastName: d.last_name || '',
          slug: d.username || '',
          email: d.email || '',
          phone: d.phone || '',
          location: d.location || '',
          birthDate: d.birth_date || '',
          website: '',
          bio: '',
          avatar: d.avatar || '',
        };
        setProfileData(data);
        setOriginalProfileData(data);
        return;
      }
      const storedUser = await AsyncStorage.getItem('user');
      if (storedUser) {
        const userData = JSON.parse(storedUser);
        const data = {
          firstName: userData.first_name || '',
          lastName: userData.last_name || '',
          slug: userData.username || userData.slug || '',
          email: userData.email || '',
          phone: userData.phone || '',
          location: userData.location || '',
          birthDate: userData.birth_date || '',
          website: userData.website || '',
          bio: userData.bio || '',
          avatar: userData.avatar || '',
        };
        setProfileData(data);
        setOriginalProfileData(data);
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const loadDevices = async () => {
    try {
      setDevicesLoading(true);
      const res = await devicesAPI.getAllDevices();

      // Get current persistent UUID logic
      const currentUuid = await devicesAPI.getOrCreateDeviceId();

      if (res.success && res.data) {
        let list = [];
        if (Array.isArray(res.data)) {
          list = res.data;
        } else if (res.data?.results) {
          list = res.data.results;
        }

        // --- Robust "Current Device" Identification ---
        // 1. Find by UUID
        let currentDevice = list.find(d => d.device_id === currentUuid);

        // 2. Fallback: Find by Name (if UUID match failed)
        if (!currentDevice) {
          try {
            // We need to fetch local device info to compare names
            const localInfo = await devicesAPI.getDeviceInfo();
            if (localInfo && localInfo.device_name) {
              currentDevice = list.find(d => d.device_name === localInfo.device_name);
            }
          } catch (e) {
            console.log('Error getting local info for Settings device match:', e);
          }
        }

        // 3. Fallback: Find by 'is_current' flag from server
        if (!currentDevice) {
          currentDevice = list.find(d => d.is_current === true);
        }

        // 4. Fallback: Single device
        if (!currentDevice && list.length === 1) {
          currentDevice = list[0];
        }

        console.log('SettingsScreen: Loaded Devices:', list.length);
        if (currentDevice) {
          console.log('SettingsScreen: Current Device Found:', currentDevice.id, currentDevice.device_name);
        } else {
          console.log('SettingsScreen: Current Device NOT found in list.');
        }

        // Mark the found device properly in the list
        list = list.map(d => ({
          ...d,
          pk: d.id, // Ensure primary key is clear
          id: d.id,
          // If we found a specific "currentDevice", mark it. Otherwise fallback to existing flag.
          is_current: currentDevice ? (d.id === currentDevice.id) : !!d.is_current
        }));

        // Sort: current first, then active/created
        list.sort((a, b) => {
          if (a.is_current && !b.is_current) return -1;
          if (!a.is_current && b.is_current) return 1;
          return new Date(b.last_active || b.created_at || 0) - new Date(a.last_active || a.created_at || 0);
        });

        setDevices(list);
      }
    } catch (error) {
      console.error('Error loading devices:', error);
    } finally {
      setDevicesLoading(false);
    }
  };

  // --- Custom Logout Modal Logic ---

  const handleLogoutDevice = (deviceDbId, deviceName, isCurrent) => {
    console.log('Logout device clicked:', { deviceDbId, deviceName, isCurrent });
    setTargetDeviceId(deviceDbId);
    setTargetDeviceName(deviceName);

    if (isCurrent) {
      setLogoutType('current');
    } else {
      setLogoutType('single');
    }

    setLogoutModalVisible(true);
  };

  const handleLogoutAllDevices = () => {
    setLogoutType('all');
    setLogoutModalVisible(true);
  };

  const confirmLogout = async () => {
    setLogoutLoading(true);

    try {
      if (logoutType === 'single' && targetDeviceId) {
        // Single device logout
        console.log('Logout single device:', targetDeviceId);
        const res = await devicesAPI.logoutDevice(targetDeviceId);

        if (res.success) {
          setLogoutModalVisible(false);
          setLogoutLoading(false);
          setTimeout(() => {
            loadDevices();
            Alert.alert('Muvaffaqiyatli', res.data?.detail || 'Qurilmadan chiqildi');
          }, 300);
        } else {
          setLogoutLoading(false);
          Alert.alert('Xato', res.error || 'Qurilmadan chiqishda xatolik');
        }
      } else if (logoutType === 'all') {
        // Logout all except current
        const currentDevice = devices.find(d => d.is_current);
        const payload = currentDevice?.id ? { current_device_id: currentDevice.id } : {};
        const response = await apiService.post('/devices/logout-all/', payload);

        setLogoutModalVisible(false);
        setLogoutLoading(false);
        setTimeout(() => {
          loadDevices();
          Alert.alert('Muvaffaqiyatli', response.data?.detail || 'Barcha qurilmalardan chiqildi');
        }, 300);
      } else if (logoutType === 'current') {
        // CURRENT DEVICE LOGOUT (App Logout)
        console.log('Processing App Logout Sequence...');

        // 1. Loading Start (Modal must persist)
        setLogoutLoading(true);

        try {
          // 2. "/devices/ keladi" - Explicitly fetch devices first
          console.log('Step 1: Fetching all devices...');
          const devicesRes = await devicesAPI.getAllDevices();

          let targetDbId = null;
          if (devicesRes.success && devicesRes.data?.results) {
            const localUuid = await devicesAPI.getOrCreateDeviceId();
            const match = devicesRes.data.results.find(d => d.device_id === localUuid);
            if (match) targetDbId = match.id;
          }

          // 3. "logoutDevice bo'lsin" - Server Delete (Wait)
          if (targetDbId) {
            console.log('Step 2: Deleting device from server:', targetDbId);
            try {
              const logoutRes = await devicesAPI.logoutDevice(targetDbId);
              if (!logoutRes.success) {
                console.warn('Server logout warning:', logoutRes.error);
              }
            } catch (e) {
              console.warn('Backend delete failed, continuing logic:', e);
            }
          } else {
            console.log('Device ID not found on server, skipping delete.');
          }

          // 4. "AsyncStorage bu o'chirilsin" - Clear Storage
          console.log('Step 3: Cleaning Local Storage...');
          const isDarkMode = await AsyncStorage.getItem('isDarkMode');
          const themePreference = await AsyncStorage.getItem('themePreference');
          const introSeen = await AsyncStorage.getItem('intro_seen');

          await AsyncStorage.clear();

          // Restore settings
          if (isDarkMode !== null) await AsyncStorage.setItem('isDarkMode', isDarkMode);
          if (themePreference !== null) await AsyncStorage.setItem('themePreference', themePreference);
          if (introSeen !== null) await AsyncStorage.setItem('intro_seen', introSeen);

          // 5. "Chiqsin" - Navigation
          console.log('Step 4: Navigating...');
          setLogoutLoading(false);
          setLogoutModalVisible(false);

          navigation.reset({
            index: 0,
            routes: [{ name: 'Login' }],
          });

          setTimeout(() => {
            Alert.alert('Muvaffaqiyat', 'Siz muvaffaqiyatli chiqdiz');
          }, 500);

        } catch (err) {
          console.error('Logout Sequence Critical Error:', err);
          // Fallback
          setLogoutLoading(false);
          setLogoutModalVisible(false);
          await AsyncStorage.clear();
          navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
        }
      }
    } catch (error) {
      console.error('Logout error:', error);
      setLogoutLoading(false);
      setLogoutModalVisible(false);
      // Fallback cleanup if something catastrophic happens
      await AsyncStorage.clear();
      navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
    }
  };

  const renderLogoutModal = () => {
    const isSingle = logoutType === 'single';
    const isAll = logoutType === 'all';
    const isCurrent = logoutType === 'current';

    let title, desc, iconName;

    if (isSingle) {
      title = 'Qurilmadan chiqish';
      desc = `Siz rostan ham "${targetDeviceName}" qurilmasidan chiqmoqchimisiz?`;
      iconName = 'log-out-outline';
    } else if (isAll) {
      title = 'Barcha qurilmalardan chiqish';
      desc = 'Joriy qurilmadan tashqari barcha qurilmalar tizimdan chiqariladi. Davom etasizmi?';
      iconName = 'warning-outline';
    } else if (isCurrent) {
      title = 'Ilovadan chiqish';
      desc = 'Siz rostan ham ilovadan chiqmoqchimisiz? Barcha ma\'lumotlaringiz o\'chiriladi.';
      iconName = 'exit-outline';
    }

    const iconColor = '#ef4444';

    return (
      <Modal
        animationType="fade"
        transparent={true}
        visible={logoutModalVisible}
        onRequestClose={() => !logoutLoading && setLogoutModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalContainer, { backgroundColor: theme.cardBackground || '#1e293b', borderColor: theme.border }]}>
            <View style={[styles.modalIconContainer, { backgroundColor: '#fee2e2' }]}>
              <Ionicons name={iconName} size={32} color={iconColor} />
            </View>

            <Text style={[styles.modalTitle, { color: theme.text }]}>{title}</Text>
            <Text style={[styles.modalDesc, { color: theme.secondaryText }]}>{desc}</Text>

            {logoutLoading ? (
              <View style={styles.modalLoadingContainer}>
                <ActivityIndicator size="large" color={theme.primary} />
                <Text style={[styles.modalLoadingText, { color: theme.secondaryText }]}>
                  Chiqilmoqda...
                </Text>
              </View>
            ) : (
              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalCancelButton, { borderColor: theme.border }]}
                  onPress={() => setLogoutModalVisible(false)}
                >
                  <Text style={[styles.modalButtonText, { color: theme.text }]}>Bekor qilish</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modalButton, styles.modalConfirmButton]}
                  onPress={confirmLogout}
                >
                  <Text style={[styles.modalButtonText, { color: '#fff' }]}>Chiqish</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    );
  };

  const pickImage = async () => {
    if (!isEditMode) {
      Alert.alert('Xabar', 'Rasmni o\'zgartirish uchun avval "Tahrirlash" tugmasini bosing.');
      return;
    }

    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      Alert.alert('Ruxsat kerak', 'Rasmlarni tanlash uchun ruxsat bering.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setProfileData({ ...profileData, avatar: result.assets[0].uri });
    }
  };

  const toggleEditMode = () => {
    if (isEditMode) {
      // Cancel - revert to original data
      if (originalProfileData) {
        setProfileData({ ...originalProfileData });
      }
      setSlugEditMode(false);
      setSlugManual(false);
      setSlugInfo({ slug: '', available: null, loading: false, message: '', original_slug: '' });
    } else {
      // Enter edit mode
      setSlugEditMode(true);
    }
    setIsEditMode(!isEditMode);
  };

  const handleSave = async () => {
    try {
      // Optional simple validation
      if (!profileData.firstName?.trim() || !profileData.lastName?.trim() || !profileData.email?.trim() || !profileData.slug?.trim()) {
        Alert.alert('Xato', 'Ism, familiya, slug va email majburiy.');
        return;
      }
      if (slugInfo.available === false) {
        Alert.alert('Xato', 'Ushbu slug band. Iltimos, boshqasini tanlang.');
        return;
      }

      const res = await profileSettingsAPI.updateProfile({
        first_name: profileData.firstName,
        last_name: profileData.lastName,
        username: profileData.slug,
        email: profileData.email,
        phone: profileData.phone,
        location: profileData.location,
        birth_date: profileData.birthDate || undefined,
        slug_profile_name: `${profileData.firstName} ${profileData.lastName}`.trim() || undefined,
        avatar: profileData.avatar || undefined,
      });

      if (res.success) {
        Alert.alert('Muvaffaqiyatli', 'Profil yangilandi');
        setOriginalProfileData({ ...profileData });
        setIsEditMode(false);
        setSlugEditMode(false);
        setSlugManual(false);
        setSlugInfo({ slug: '', available: null, loading: false, message: '', original_slug: '' });
      } else {
        Alert.alert('Xato', res.error || 'Profilni yangilashda xatolik');
      }
    } catch (e) {
      Alert.alert('Xato', e.message || 'Profilni yangilashda xatolik');
    }
  };

  const renderTabBar = () => (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabBar}>
      {[
        { key: 'profile', icon: 'person', label: 'Profil' },
        { key: 'account', icon: 'lock-closed', label: 'Hisob' },
        { key: 'devices', icon: 'phone-portrait', label: 'Qurilmalar' },
        { key: 'notifications', icon: 'notifications', label: 'Bildirishnoma' },
        { key: 'general', icon: 'settings', label: 'Umumiy' },
        { key: 'privacy', icon: 'shield-checkmark', label: 'Maxfiylik' },
      ].map((tab) => (
        <TouchableOpacity
          key={tab.key}
          style={[styles.tab, activeTab === tab.key && { backgroundColor: theme.primary }]}
          onPress={() => setActiveTab(tab.key)}
        >
          <Ionicons name={tab.icon} size={16} color={activeTab === tab.key ? '#fff' : theme.text} />
          <Text style={[styles.tabText, { color: activeTab === tab.key ? '#fff' : theme.text }]}>
            {tab.label}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  const renderInput = (label, value, onChange, props = {}) => (
    <View style={styles.inputGroup}>
      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
      <TextInput
        style={[styles.input, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
        value={value}
        onChangeText={onChange}
        placeholderTextColor={theme.text}
        {...props}
      />
    </View>
  );

  const renderSwitch = (title, subtitle, value, onChange) => (
    <View style={styles.settingRow}>
      <View style={styles.settingInfo}>
        <Text style={[styles.settingLabel, { color: theme.text }]}>{title}</Text>
        {subtitle && <Text style={[styles.settingtext, { color: theme.text }]}>{subtitle}</Text>}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: theme.border, true: theme.primary }}
        thumbColor="#fff"
      />
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Sozlamalar</Text>
        <View style={styles.backButton} />
      </View>

      {renderTabBar()}

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {activeTab === 'profile' && (
          <View style={styles.tabContent}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Profil ma'lumotlari</Text>
              <TouchableOpacity
                style={[styles.editModeButton, { backgroundColor: isEditMode ? '#ef4444' : theme.primary }]}
                onPress={toggleEditMode}
              >
                <Ionicons name={isEditMode ? 'close-circle' : 'pencil'} size={16} color="#fff" />
                <Text style={styles.editModeButtonText}>{isEditMode ? 'Bekor qilish' : 'Tahrirlash'}</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.avatarContainer}>
              <View style={[styles.avatarCircle, { backgroundColor: theme.primary }]}>
                {profileData.avatar ? (
                  <Image source={{ uri: profileData.avatar }} style={styles.avatarImage} />
                ) : (
                  <Ionicons name="person" size={48} color="#fff" />
                )}
              </View>
              <TouchableOpacity
                style={[styles.editButton, { backgroundColor: theme.primary }]}
                onPress={pickImage}
              >
                <Ionicons name="pencil" size={16} color="#fff" />
                <Text style={styles.editButtonText}>Tahrirlash</Text>
              </TouchableOpacity>
            </View>
            {isEditMode ? (
              <>
                {renderInput('Ism *', profileData.firstName, (text) => setProfileData({ ...profileData, firstName: text }), { placeholder: 'Ismingizni kiriting' })}
                {renderInput('Familiya *', profileData.lastName, (text) => setProfileData({ ...profileData, lastName: text }), { placeholder: 'Familiyangizni kiriting' })}

                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: theme.text }]}>Slug *</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
                    value={profileData.slug}
                    onChangeText={(text) => { setSlugManual(true); setProfileData({ ...profileData, slug: text }); }}
                    placeholderTextColor={theme.text}
                    placeholder="teacher-azam"
                    autoCapitalize="none"
                  />
                  {slugInfo.slug ? (
                    <View style={styles.slugFeedback}>
                      <Text style={[styles.slugText, { color: slugInfo.available === true ? '#10b981' : slugInfo.available === false ? '#ef4444' : theme.secondaryText }]}>
                        {slugInfo.loading ? 'Tekshirilmoqda...' : slugInfo.message || (slugInfo.available === true ? `"${slugInfo.slug}" mavjud` : slugInfo.available === false ? `"${slugInfo.original_slug || slugInfo.slug}" band${slugInfo.slug !== slugInfo.original_slug ? `, "${slugInfo.slug}" taklif qilinadi` : ''}` : '')}
                      </Text>
                    </View>
                  ) : null}
                </View>
                {renderInput('Email *', profileData.email, (text) => setProfileData({ ...profileData, email: text }), { placeholder: 'email@example.com', keyboardType: 'email-address' })}
                {renderInput('Telefon', profileData.phone, (text) => setProfileData({ ...profileData, phone: text }), { placeholder: '+998901234567', keyboardType: 'phone-pad' })}
                {renderInput('Joylashuv', profileData.location, (text) => setProfileData({ ...profileData, location: text }), { placeholder: 'Toshkent, O\'zbekiston' })}

                <TouchableOpacity style={[styles.saveButton, { backgroundColor: theme.primary }]} onPress={handleSave}>
                  <Text style={styles.saveButtonText}>Saqlash</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: theme.text }]}>Ism *</Text>
                  <View style={[styles.readOnlyInput, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <Text style={[styles.readOnlyText, { color: theme.text }]}>{profileData.firstName || '-'}</Text>
                  </View>
                </View>
                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: theme.text }]}>Familiya *</Text>
                  <View style={[styles.readOnlyInput, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <Text style={[styles.readOnlyText, { color: theme.text }]}>{profileData.lastName || '-'}</Text>
                  </View>
                </View>
                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: theme.text }]}>Slug *</Text>
                  <View style={[styles.readOnlyInput, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <Text style={[styles.readOnlyText, { color: theme.text }]}>{profileData.slug || '-'}</Text>
                  </View>
                </View>
                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: theme.text }]}>Email *</Text>
                  <View style={[styles.readOnlyInput, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <Text style={[styles.readOnlyText, { color: theme.text }]}>{profileData.email || '-'}</Text>
                  </View>
                </View>
                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: theme.text }]}>Telefon</Text>
                  <View style={[styles.readOnlyInput, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <Text style={[styles.readOnlyText, { color: theme.text }]}>{profileData.phone || '-'}</Text>
                  </View>
                </View>
                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: theme.text }]}>Joylashuv</Text>
                  <View style={[styles.readOnlyInput, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <Text style={[styles.readOnlyText, { color: theme.text }]}>{profileData.location || '-'}</Text>
                  </View>
                </View>
              </>
            )}
          </View>
        )}

        {activeTab === 'account' && (
          <View style={styles.tabContent}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Hisob sozlamalari</Text>
            <View style={[styles.settingCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.settingTitle, { color: theme.text }]}>Parolni o'zgartirish</Text>
              {renderInput('Joriy parol', '', () => { }, { placeholder: '••••••••', secureTextEntry: true })}
              {renderInput('Yangi parol', '', () => { }, { placeholder: '••••••••', secureTextEntry: true })}
              {renderInput('Yangi parolni tasdiqlang', '', () => { }, { placeholder: '••••••••', secureTextEntry: true })}
              <TouchableOpacity style={[styles.primaryButton, { backgroundColor: theme.primary }]}>
                <Ionicons name="lock-closed" size={18} color="#fff" />
                <Text style={styles.primaryButtonText}>Parolni o'zgartirish</Text>
              </TouchableOpacity>
            </View>
            <View style={[styles.settingCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.settingTitle, { color: theme.text }]}>Xavfsizlik</Text>
              {renderSwitch('Ikki bosqichli autentifikatsiya', 'Hisobingizni qo\'shimcha himoya qiling', settings.twoFactorAuth, (v) => setSettings({ ...settings, twoFactorAuth: v }))}
            </View>
            <View style={[styles.settingCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.settingTitle, { color: theme.text }]}>Bildirishnomalar</Text>
              {renderSwitch('Email bildirishnomalar', 'Muhim voqealar haqida email orqali xabar eting', settings.emailNotifications, (v) => setSettings({ ...settings, emailNotifications: v }))}
            </View>
          </View>
        )}

        {activeTab === 'devices' && (
          <View style={styles.tabContent}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Ulangan qurilmalar</Text>
            <Text style={[styles.sectionDesc, { color: theme.secondaryText }]}>
              Hisobingizga ulangan barcha qurilmalar ro'yxati
            </Text>

            {devicesLoading ? (
              <Text style={[styles.sectionDesc, { color: theme.secondaryText, textAlign: 'center', marginTop: 20 }]}>
                Yuklanmoqda...
              </Text>
            ) : devices.length === 0 ? (
              <Text style={[styles.sectionDesc, { color: theme.secondaryText, textAlign: 'center', marginTop: 20 }]}>
                Hech qanday qurilma topilmadi
              </Text>
            ) : (
              <>
                {devices.map((device) => {
                  const iconName = device.device_type === 'mobile' ? 'phone-portrait' :
                    device.device_type === 'tablet' ? 'tablet-portrait' : 'laptop';

                  // Parse device info to avoid duplication
                  const { displayName, displayOS, displayLocation } = parseDeviceInfo(device);

                  return (
                    <View
                      key={device.id}
                      style={[
                        styles.deviceCard,
                        device.is_current && styles.currentDevice,
                        {
                          backgroundColor: device.is_current ? (isDarkMode ? '#1e3a8a20' : '#eff6ff') : theme.card,
                          borderColor: device.is_current ? '#3b82f6' : theme.border,
                          borderWidth: device.is_current ? 2 : 1,
                          // Add shadow/elevation for current device to pop
                          shadowColor: device.is_current ? '#3b82f6' : '#000',
                          shadowOffset: { width: 0, height: 2 },
                          shadowOpacity: device.is_current ? 0.15 : 0,
                          shadowRadius: 4,
                          elevation: device.is_current ? 2 : 0,
                        }
                      ]}
                    >
                      <View style={styles.deviceHeader}>
                        <View style={[
                          styles.deviceIconContainer,
                          {
                            backgroundColor: device.is_current ? '#3b82f620' : (theme.secondaryText + '20')
                          }
                        ]}>
                          <Ionicons
                            name={iconName}
                            size={28}
                            color={device.is_current ? '#3b82f6' : theme.secondaryText}
                          />
                        </View>
                        <View style={styles.deviceInfo}>
                          <View style={styles.deviceTitleRow}>
                            <Text style={[styles.deviceName, { color: theme.text }]}>{displayName}</Text>
                            {device.is_current && (
                              <View style={[styles.currentBadge, { backgroundColor: '#3b82f6' }]}>
                                <Text style={styles.currentBadgeText}>Joriy</Text>
                              </View>
                            )}
                          </View>
                          {(displayOS || displayLocation) && (
                            <Text style={[styles.deviceDetails, { color: theme.secondaryText }]}>
                              {[displayOS, displayLocation].filter(Boolean).join(' • ')}
                            </Text>
                          )}
                          {device.browser && device.browser !== displayName && (
                            <Text style={[styles.deviceDetails, { color: theme.secondaryText }]}>
                              {device.browser}
                            </Text>
                          )}
                          <Text style={[styles.deviceTime, { color: device.is_current ? '#3b82f6' : theme.secondaryText }]}>
                            Oxirgi faollik: {device.is_current ? 'Hozir online' : (device.activity_status || 'Noma\'lum')}
                          </Text>
                        </View>
                      </View>
                      {/* Show Logout button ONLY if it's NOT the current device */
                        !device.is_current && (
                          <TouchableOpacity
                            style={[styles.logoutDeviceButton, { borderColor: '#ef4444' }]}
                            onPress={() => handleLogoutDevice(device.pk || device.id, device.device_name, device.is_current)}
                          >
                            <Ionicons name="log-out-outline" size={18} color="#ef4444" />
                            <Text style={styles.logoutDeviceText}>Chiqish</Text>
                          </TouchableOpacity>
                        )}
                    </View>
                  );
                })}
              </>
            )}

            {/* Logout All Devices */}
            <TouchableOpacity
              style={[styles.logoutAllButton, { backgroundColor: '#ef444420', borderColor: '#ef4444' }]}
              onPress={handleLogoutAllDevices}
            >
              <Ionicons name="exit-outline" size={20} color="#ef4444" />
              <Text style={styles.logoutAllText}>Barcha qurilmalardan chiqish</Text>
            </TouchableOpacity>

            {/* Info Box */}
            <View style={[styles.infoBox, { backgroundColor: theme.primary + '10', borderColor: theme.primary }]}>
              <Ionicons name="information-circle" size={20} color={theme.primary} />
              <Text style={[styles.infoText, { color: theme.text }]}>
                Xavfsizlik uchun noma'lum qurilmalardan chiqishni tavsiya qilamiz
              </Text>
            </View>
          </View>
        )}

        {activeTab === 'notifications' && (
          <View style={styles.tabContent}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Bildirishnoma sozlamalari</Text>
            <View style={[styles.settingCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.settingTitle, { color: theme.text }]}>O'quvchilar</Text>
              {renderSwitch('Yangi o\'quvchi', 'Kursingizga yangi o\'quvchi qo\'shilganda', settings.studentNotifications, (v) => setSettings({ ...settings, studentNotifications: v }))}
            </View>
            <View style={[styles.settingCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.settingTitle, { color: theme.text }]}>Vazifalar</Text>
              {renderSwitch('Vazifa topshirilganda', 'O\'quvchi vazifani topshirganda', settings.taskNotifications, (v) => setSettings({ ...settings, taskNotifications: v }))}
            </View>
            <View style={[styles.settingCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.settingTitle, { color: theme.text }]}>Moliyaviy</Text>
              {renderSwitch('Kurs sotildi', 'Kursingiz sotilganda', settings.courseNotifications, (v) => setSettings({ ...settings, courseNotifications: v }))}
              {renderSwitch('Pul tushdi', 'Hisobingizga pul tushganda', settings.financialNotifications, (v) => setSettings({ ...settings, financialNotifications: v }))}
            </View>
            <View style={[styles.settingCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.settingTitle, { color: theme.text }]}>Tizim</Text>
              {renderSwitch('Tizim yangilanishlari', 'Platforma yangilanishlari haqida', settings.systemNotifications, (v) => setSettings({ ...settings, systemNotifications: v }))}
            </View>
          </View>
        )}

        {activeTab === 'general' && (
          <View style={styles.tabContent}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Umumiy sozlamalar</Text>
            {[
              { title: 'Til', desc: 'Platforma tilini tanlang', value: settings.language },
              { title: 'Vaqt zonasi', desc: 'Joylashtuvingizga mos vaqt zonasi', value: settings.timezone },
              { title: 'Valyuta', desc: 'Narxlarni ko\'rsatish uchun valyuta', value: settings.currency },
              { title: 'Sana formati', desc: 'Sanalarni ko\'rsatish formati', value: settings.dateFormat },
            ].map((item, index) => (
              <View key={index} style={[styles.settingCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={[styles.settingTitle, { color: theme.text }]}>{item.title}</Text>
                <Text style={[styles.settingDesc, { color: theme.text }]}>{item.desc}</Text>
                <View style={[styles.selectBox, { backgroundColor: theme.background, borderColor: theme.border }]}>
                  <Text style={[styles.selectText, { color: theme.text }]}>{item.value}</Text>
                  <Ionicons name="chevron-down" size={20} color={theme.text} />
                </View>
              </View>
            ))}
            <View style={[styles.settingCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.settingTitle, { color: theme.text }]}>Tema</Text>
              <Text style={[styles.settingDesc, { color: theme.text }]}>Platformani ko'rinishini tanlang</Text>
              <View style={styles.settingRow}>
                <View style={[styles.selectBox, { backgroundColor: theme.background, borderColor: theme.border, flex: 1 }]}>
                  <Text style={[styles.selectText, { color: theme.text }]}>{isDarkMode ? 'Qorong\'i' : 'Yongi'}</Text>
                  <Ionicons name="chevron-down" size={20} color={theme.text} />
                </View>
                <TouchableOpacity style={[styles.themeToggle, { backgroundColor: theme.primary }]} onPress={toggleTheme}>
                  <Ionicons name={isDarkMode ? 'sunny' : 'moon'} size={20} color="#fff" />
                </TouchableOpacity>
              </View>
            </View>
            <TouchableOpacity style={[styles.saveButton, { backgroundColor: theme.primary }]} onPress={handleSave}>
              <Ionicons name="checkmark-circle" size={20} color="#fff" />
              <Text style={styles.saveButtonText}>Sozlamalarni saqlash</Text>
            </TouchableOpacity>
          </View>
        )}

        {activeTab === 'privacy' && (
          <View style={styles.tabContent}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Maxfiylik sozlamalari</Text>
            <View style={[styles.settingCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.settingTitle, { color: theme.text }]}>Profil ko'rinishi</Text>
              <Text style={[styles.settingDesc, { color: theme.text }]}>Kim sizning profilingizni ko'rishi mumkin</Text>
              <View style={[styles.selectBox, { backgroundColor: theme.background, borderColor: theme.border }]}>
                <Text style={[styles.selectText, { color: theme.text }]}>{settings.profileVisibility}</Text>
                <Ionicons name="chevron-down" size={20} color={theme.text} />
              </View>
            </View>
            {[
              { title: 'Email ko\'rinishi', subtitle: 'Boshqa foydalanuvchilar emailingizni ko\'rishi mumkin', value: settings.emailVisibility, key: 'emailVisibility' },
              { title: 'Telefon ko\'rinishi', subtitle: 'Boshqa foydalanuvchilar telefon raqamingizni ko\'rishi mumkin', value: settings.phoneVisibility, key: 'phoneVisibility' },
              { title: 'Joylashuv ko\'rinishi', subtitle: 'Boshqa foydalanuvchilar joylashuvingizni ko\'rishi mumkin', value: settings.locationVisibility, key: 'locationVisibility' },
            ].map((item, index) => (
              <View key={index} style={[styles.settingCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={[styles.settingTitle, { color: theme.text }]}>{item.title}</Text>
                {renderSwitch('', item.subtitle, item.value, (v) => setSettings({ ...settings, [item.key]: v }))}
              </View>
            ))}
            <TouchableOpacity style={[styles.saveButton, { backgroundColor: theme.primary }]} onPress={handleSave}>
              <Ionicons name="shield-checkmark" size={20} color="#fff" />
              <Text style={styles.saveButtonText}>Maxfiylik sozlamalarini saqlash</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
      {renderLogoutModal()}
    </SafeAreaView >
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  backButton: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: 'bold' },
  tabBar: { paddingHorizontal: 16, paddingVertical: 12 },
  tab: { height: 32, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, marginRight: 8, gap: 4 },
  tabText: { fontSize: 12, fontWeight: '600' },
  tabContent: { padding: 16 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  sectionTitle: { fontSize: 20, fontWeight: 'bold' },
  editModeButton: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, gap: 4 },
  editModeButtonText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  avatarContainer: { alignItems: 'center', marginBottom: 24 },
  avatarCircle: { width: 100, height: 100, borderRadius: 50, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  avatarImage: { width: 100, height: 100, borderRadius: 50 },
  editButton: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, gap: 6 },
  editButtonText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
  input: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 12, fontSize: 14 },
  textArea: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 12, fontSize: 14, height: 100, textAlignVertical: 'top' },
  slugHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  slugEditButton: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, gap: 4 },
  slugEditButtonText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  slugDisplay: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 12 },
  slugDisplayText: { fontSize: 14, fontWeight: '500' },
  slugFeedback: { marginTop: 8 },
  slugText: { fontSize: 13, fontWeight: '500' },
  readOnlyInput: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 12 },
  readOnlyText: { fontSize: 14 },
  saveButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: 8, marginTop: 8, gap: 8 },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  settingCard: { borderWidth: 1, borderRadius: 12, padding: 16, marginBottom: 12 },
  settingTitle: { fontSize: 16, fontWeight: '600', marginBottom: 8 },
  settingDesc: { fontSize: 13, marginBottom: 12 },
  settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  settingInfo: { flex: 1, marginRight: 12 },
  settingLabel: { fontSize: 14, fontWeight: '500', marginBottom: 2 },
  settingtext: { fontSize: 12 },
  selectBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 12 },
  selectText: { fontSize: 14 },
  themeToggle: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center', marginLeft: 12 },
  primaryButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderRadius: 8, marginTop: 12, gap: 8 },
  primaryButtonText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  sectionDesc: { fontSize: 14, marginBottom: 20, lineHeight: 20 },
  deviceCard: { borderWidth: 2, borderRadius: 16, padding: 16, marginBottom: 16 },
  currentDevice: { borderWidth: 2 },
  deviceHeader: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  deviceIconContainer: { width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center' },
  deviceInfo: { flex: 1 },
  deviceTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  deviceName: { fontSize: 16, fontWeight: '600' },
  currentBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 },
  currentBadgeText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  deviceDetails: { fontSize: 13, marginBottom: 3 },
  deviceTime: { fontSize: 12, marginTop: 4 },
  logoutDeviceButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 8, borderWidth: 1, gap: 6 },
  logoutDeviceText: { color: '#ef4444', fontSize: 14, fontWeight: '600' },
  logoutAllButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: 12, borderWidth: 2, gap: 8, marginBottom: 16 },
  logoutAllText: { color: '#ef4444', fontSize: 15, fontWeight: '600' },
  infoBox: { flexDirection: 'row', padding: 14, borderRadius: 12, borderWidth: 1, gap: 10, alignItems: 'flex-start' },
  infoText: { flex: 1, fontSize: 13, lineHeight: 18 },

  // Modal Styles
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  modalIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  modalDesc: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
  },
  modalConfirmButton: {
    backgroundColor: '#ef4444',
  },
  modalButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  modalLoadingContainer: {
    paddingVertical: 20,
    alignItems: 'center',
    gap: 12,
  },
  modalLoadingText: {
    fontSize: 14,
    fontWeight: '500',
  },
});
