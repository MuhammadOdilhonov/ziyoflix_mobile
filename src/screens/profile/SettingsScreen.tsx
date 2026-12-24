// @ts-nocheck
import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  Alert,
  Image,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useLanguage, LANGUAGE_OPTIONS, type AppLanguage } from '../../context/LanguageContext';
import { profileSettingsAPI } from '../../services/apiProfileSettings';
import { devicesAPI } from '../../services/apiDevices';
import apiService, { BaseUrlReels } from '../../services/apiService';

const COUNTRY_CODES = [
  { code: '+998', label: "O'zbekiston" },
  { code: '+7', label: "Qozog'iston / Rossiya" },
  { code: '+1', label: 'AQSH / Kanada' },
  { code: '+90', label: 'Turkiya' },
  { code: '+44', label: 'Buyuk Britaniya' },
  { code: '+49', label: 'Germaniya' },
  { code: '+82', label: 'Janubiy Koreya' },
];

function splitPhoneCountry(rawPhone?: string | null): { code: string; local: string } {
  const s = String(rawPhone || '').trim();
  if (!s) return { code: '+998', local: '' };
  const sorted = [...COUNTRY_CODES].sort((a, b) => b.code.length - a.code.length);
  const found = sorted.find((c) => s.startsWith(c.code));
  if (found) return { code: found.code, local: s.slice(found.code.length).trim() };
  return { code: '+998', local: s.replace(/^\+?998/, '').trim() };
}

type SectionKey =
  | 'menu'
  | 'profile'
  | 'account'
  | 'devices'
  | 'notifications'
  | 'privacy'
  | 'general';

function resolveAvatar(avatar?: string | null): string | null {
  if (!avatar) return null;
  if (avatar.startsWith('http://') || avatar.startsWith('https://') || avatar.startsWith('file://')) {
    return avatar;
  }
  return avatar.startsWith('/') ? `${BaseUrlReels}${avatar}` : `${BaseUrlReels}/${avatar}`;
}

const parseDeviceInfo = (device: any) => {
  const { device_name, os, location } = device;
  if (device_name && device_name.includes('•')) {
    const parts = device_name.split('•').map((p: string) => p.trim());
    if (parts.length === 3) {
      return { displayName: parts[0], displayOS: parts[1], displayLocation: parts[2] };
    }
    if (parts.length === 2) {
      return {
        displayName: parts[0],
        displayOS: parts[1],
        displayLocation: location && location !== 'Unknown' ? location : '',
      };
    }
  }
  return {
    displayName: device_name || "Noma'lum qurilma",
    displayOS: os && os !== device_name ? os : '',
    displayLocation: location && location !== 'Unknown' ? location : '',
  };
};

export default function SettingsScreen() {
  const { theme, toggleTheme, isDarkMode } = useTheme();
  const navigation = useNavigation<any>();
  const { user, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();

  const [section, setSection] = useState<SectionKey>('menu');
  const [countryCode, setCountryCode] = useState('+998');
  const [countryModalOpen, setCountryModalOpen] = useState(false);
  const [profileData, setProfileData] = useState({
    firstName: '',
    lastName: '',
    slug: '',
    email: '',
    phone: '',
    location: '',
    birthDate: '',
    role: 'user',
    avatar: '',
  });
  const [originalProfileData, setOriginalProfileData] = useState<any>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [saving, setSaving] = useState(false);

  const [slugInfo, setSlugInfo] = useState({
    slug: '',
    available: null as boolean | null,
    loading: false,
    message: '',
    original_slug: '',
  });
  const [slugManual, setSlugManual] = useState(false);
  const [slugEditMode, setSlugEditMode] = useState(false);

  const [devices, setDevices] = useState<any[]>([]);
  const [devicesLoading, setDevicesLoading] = useState(false);

  const [logoutModalVisible, setLogoutModalVisible] = useState(false);
  const [logoutType, setLogoutType] = useState<'single' | 'all' | 'current' | null>(null);
  const [targetDeviceId, setTargetDeviceId] = useState<any>(null);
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
    language: "O'zbekcha",
    timezone: 'Toshkent (UTC+5)',
    currency: 'FixCoin',
    dateFormat: 'DD.MM.YYYY',
    profileVisibility: 'Ommaviy',
    emailVisibility: false,
    phoneVisibility: false,
    locationVisibility: true,
  });

  const loadUserData = useCallback(async () => {
    try {
      const res = await profileSettingsAPI.getProfile();
      if (res.success && res.data) {
        const d = res.data;
        const split = splitPhoneCountry(d.phone);
        setCountryCode(split.code);
        const next = {
          firstName: d.first_name || '',
          lastName: d.last_name || '',
          slug: d.username || '',
          email: d.email || '',
          phone: split.local,
          location: d.location || '',
          birthDate: d.birth_date ? String(d.birth_date).slice(0, 10) : '',
          role: d.role || 'student',
          avatar: d.avatar || '',
        };
        setProfileData(next);
        setOriginalProfileData(next);
        return;
      }
      const stored = await AsyncStorage.getItem('user');
      if (stored) {
        const u = JSON.parse(stored);
        const split = splitPhoneCountry(u.phone);
        setCountryCode(split.code);
        const next = {
          firstName: u.first_name || '',
          lastName: u.last_name || '',
          slug: u.username || u.slug || '',
          email: u.email || '',
          phone: split.local,
          location: u.location || '',
          birthDate: u.birth_date ? String(u.birth_date).slice(0, 10) : '',
          role: u.role || 'student',
          avatar: u.avatar || '',
        };
        setProfileData(next);
        setOriginalProfileData(next);
      }
    } catch (error) {
      console.warn('Error loading user settings data:', error);
    }
  }, []);

  const loadDevices = useCallback(async () => {
    try {
      setDevicesLoading(true);
      const res = await devicesAPI.getAllDevices();
      const currentUuid = await devicesAPI.getOrCreateDeviceId();
      if (res.success && res.data) {
        let list = Array.isArray(res.data) ? res.data : res.data?.results || [];
        let currentDevice = list.find((d: any) => d.device_id === currentUuid);
        if (!currentDevice) {
          currentDevice = list.find((d: any) => d.is_current === true);
        }
        if (!currentDevice && list.length === 1 && !list[0]?.device_id) {
          currentDevice = list[0];
        }
        if (currentDevice?.id) {
          await AsyncStorage.setItem('ziyo_flix_device_db_id', String(currentDevice.id)).catch(() => {});
        }
        list = list.map((d: any) => ({
          ...d,
          pk: d.id,
          is_current: currentDevice ? d.id === currentDevice.id : Boolean(d.is_current),
        }));
        list.sort((a: any, b: any) => (a.is_current ? -1 : b.is_current ? 1 : 0));
        setDevices(list);
      }
    } catch (error) {
      console.warn('Error loading devices:', error);
    } finally {
      setDevicesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUserData();
    loadDevices();
  }, [loadUserData, loadDevices, user]);

  // Auto slug check
  useEffect(() => {
    if (!slugEditMode || !slugManual) return;
    const val = (profileData.slug || '').trim();
    if (!val) return;
    let cancelled = false;
    setSlugInfo((s) => ({ ...s, loading: true }));
    const timer = setTimeout(async () => {
      try {
        const res = await profileSettingsAPI.generateSlug(val);
        if (!cancelled) {
          setSlugInfo({
            slug: res.data?.slug || val,
            available: Boolean(res.data?.available),
            loading: false,
            message: res.data?.message || '',
            original_slug: res.data?.original_slug || '',
          });
        }
      } catch {
        if (!cancelled) setSlugInfo((s) => ({ ...s, loading: false }));
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [profileData.slug, slugEditMode, slugManual]);

  const pickImage = async () => {
    if (!isEditMode) {
      setIsEditMode(true);
      setSlugEditMode(true);
    }
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Ruxsat kerak', "Rasm tanlash uchun galereyaga ruxsat bering.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled && result.assets?.[0]?.uri) {
      setProfileData((prev) => ({ ...prev, avatar: result.assets[0].uri }));
    }
  };

  const toggleEditMode = () => {
    if (isEditMode && originalProfileData) {
      setProfileData({ ...originalProfileData });
      setSlugEditMode(false);
      setSlugManual(false);
      setSlugInfo({ slug: '', available: null, loading: false, message: '', original_slug: '' });
    } else {
      setSlugEditMode(true);
    }
    setIsEditMode((p) => !p);
  };

  const handleSaveProfile = async () => {
    if (!profileData.firstName?.trim() || !profileData.lastName?.trim() || !profileData.email?.trim() || !profileData.slug?.trim()) {
      Alert.alert('Xato', 'Ism, familiya, slug va email majburiy.');
      return;
    }
    if (slugInfo.available === false) {
      Alert.alert('Xato', 'Ushbu slug band. Iltimos, boshqasini tanlang.');
      return;
    }
    try {
      setSaving(true);
      const cleanLocalPhone = (profileData.phone || '').replace(/[^\d]/g, '');
      const fullPhone = cleanLocalPhone ? `${countryCode}${cleanLocalPhone}` : '';
      const cleanBirthDate = (profileData.birthDate || '').trim();
      if (cleanBirthDate && !/^\d{4}-\d{2}-\d{2}$/.test(cleanBirthDate)) {
        Alert.alert('Xato', "Tug'ilgan sana YYYY-OO-KK formatida bo'lishi kerak (masalan: 2002-05-14).");
        setSaving(false);
        return;
      }
      const res = await profileSettingsAPI.updateProfile({
        first_name: profileData.firstName,
        last_name: profileData.lastName,
        username: profileData.slug,
        email: profileData.email,
        phone: fullPhone,
        location: profileData.location,
        birth_date: cleanBirthDate || '',
        slug_profile_name: `${profileData.firstName} ${profileData.lastName}`.trim() || undefined,
        avatar: profileData.avatar || undefined,
      });
      if (res.success) {
        try {
          const updatedUser = res.data?.user;
          if (updatedUser) {
            const rawStored = await AsyncStorage.getItem('user');
            const prevStored = rawStored ? JSON.parse(rawStored) : {};
            await AsyncStorage.setItem('user', JSON.stringify({ ...prevStored, ...updatedUser }));
          }
        } catch {
          // ignore local cache update errors
        }
        Alert.alert('Muvaffaqiyatli', 'Profil yangilandi');
        setOriginalProfileData({ ...profileData });
        setIsEditMode(false);
        setSlugEditMode(false);
        setSlugManual(false);
      } else {
        Alert.alert('Xato', res.error || 'Profilni yangilashda xatolik');
      }
    } catch (e: any) {
      Alert.alert('Xato', e?.message || 'Profilni yangilashda xatolik');
    } finally {
      setSaving(false);
    }
  };

  const confirmLogout = async () => {
    setLogoutLoading(true);
    try {
      if (logoutType === 'single' && targetDeviceId) {
        const res = await devicesAPI.logoutDevice(targetDeviceId);
        setLogoutModalVisible(false);
        setLogoutLoading(false);
        if (res.success) {
          setDevices((prev) =>
            prev.filter((d) => String(d.pk || d.id) !== String(targetDeviceId)),
          );
          loadDevices();
          Alert.alert('Muvaffaqiyatli', res.data?.detail || 'Qurilmadan chiqildi');
        } else {
          Alert.alert('Xato', res.error || "Chiqishda xatolik");
        }
      } else if (logoutType === 'all') {
        const currentDevice = devices.find((d) => d.is_current);
        const currentUuid =
          currentDevice?.device_id || (await devicesAPI.getOrCreateDeviceId());
        const payload = currentUuid ? { current_device_id: currentUuid } : {};
        const response = await apiService.post('/devices/logout-all/', payload);
        setLogoutModalVisible(false);
        setLogoutLoading(false);
        setDevices((prev) => prev.filter((d) => d.is_current || d.device_id === currentUuid));
        loadDevices();
        Alert.alert('Muvaffaqiyatli', response.data?.detail || 'Barcha qurilmalardan chiqildi');
      } else if (logoutType === 'current') {
        const deviceId = await devicesAPI.getCurrentDeviceDbId();
        if (deviceId) {
          await devicesAPI.logoutDevice(deviceId).catch(() => {});
        }
        const keys = await AsyncStorage.getAllKeys();
        const keep = ['alreadyLaunched', 'theme', 'theme_preference', 'ziyo_flix_device_id'];
        const remove = keys.filter((k) => !keep.includes(k));
        if (remove.length) await AsyncStorage.multiRemove(remove);
        setLogoutLoading(false);
        setLogoutModalVisible(false);
        logout();
      }
    } catch (error) {
      console.warn('Logout sequence warning:', error);
      setLogoutLoading(false);
      setLogoutModalVisible(false);
    }
  };

  const sectionTitleMap: Record<SectionKey, string> = {
    menu: t('settings.title'),
    profile: t('settings.profileInfo'),
    account: t('settings.account'),
    devices: t('settings.devices'),
    notifications: t('settings.notifications'),
    privacy: t('settings.privacy'),
    general: t('settings.languageRegion'),
  };

  const currentLangOption =
    LANGUAGE_OPTIONS.find((opt) => opt.code === language) || LANGUAGE_OPTIONS[0];
  const roleLabel =
    profileData.role === 'teacher'
      ? "O'qituvchi"
      : profileData.role === 'director'
        ? 'Direktor'
        : profileData.role === 'admin'
          ? 'Administrator'
          : "O'quvchi";

  const avatarUri = resolveAvatar(profileData.avatar);
  const displayFullName =
    [profileData.firstName, profileData.lastName].filter(Boolean).join(' ').trim() ||
    profileData.slug ||
    'Foydalanuvchi';

  const handleBack = () => {
    if (section !== 'menu') {
      setIsEditMode(false);
      setSection('menu');
    } else {
      navigation.goBack();
    }
  };

  const renderSettingNavRow = ({
    icon,
    iconBg,
    title,
    subtitle,
    badge,
    onPress,
    isLast = false,
  }: any) => (
    <TouchableOpacity
      activeOpacity={0.78}
      onPress={onPress}
      style={[
        styles.groupRow,
        !isLast && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.border },
      ]}
    >
      <View style={[styles.squircleIcon, { backgroundColor: iconBg }]}>
        <Feather name={icon} size={17} color="#ffffff" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowTitle, { color: theme.text }]}>{title}</Text>
        {Boolean(subtitle) && (
          <Text style={[styles.rowSub, { color: theme.secondaryText }]} numberOfLines={1}>
            {subtitle}
          </Text>
        )}
      </View>
      {Boolean(badge) && (
        <View style={styles.rowBadge}>
          <Text style={styles.rowBadgeText}>{badge}</Text>
        </View>
      )}
      <Feather name="chevron-right" size={18} color={theme.secondaryText} />
    </TouchableOpacity>
  );

  const renderSwitchRow = (title: string, desc: string, val: boolean, onChange: (v: boolean) => void, isLast = false) => (
    <View
      style={[
        styles.groupRow,
        !isLast && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.border },
      ]}
    >
      <View style={{ flex: 1, paddingRight: 10 }}>
        <Text style={[styles.rowTitle, { color: theme.text }]}>{title}</Text>
        <Text style={[styles.rowSub, { color: theme.secondaryText }]}>{desc}</Text>
      </View>
      <Switch
        value={val}
        onValueChange={onChange}
        trackColor={{ false: theme.border, true: theme.primary }}
      />
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
      {/* Fixed Modern Header */}
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <TouchableOpacity
          onPress={handleBack}
          style={[styles.headerBackBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
        >
          <Feather name="arrow-left" size={20} color={theme.text} />
        </TouchableOpacity>

        <Text style={[styles.headerTitle, { color: theme.text }]} numberOfLines={1}>
          {sectionTitleMap[section]}
        </Text>

        {section === 'profile' ? (
          <TouchableOpacity
            onPress={toggleEditMode}
            style={[
              styles.editPillBtn,
              { backgroundColor: isEditMode ? 'rgba(239,68,68,0.16)' : 'rgba(16,185,129,0.16)' },
            ]}
          >
            <Feather
              name={isEditMode ? 'x' : 'edit-2'}
              size={14}
              color={isEditMode ? '#ef4444' : theme.primary}
            />
            <Text style={[styles.editPillText, { color: isEditMode ? '#ef4444' : theme.primary }]}>
              {isEditMode ? 'Bekor' : 'Tahrirlash'}
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* MAIN MENU HUB (Telegram / iOS Settings style) */}
        {section === 'menu' && (
          <View style={{ gap: 18 }}>
            {/* Top Identity Card */}
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={() => setSection('profile')}
              style={[styles.identityCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
            >
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={styles.menuAvatar} />
              ) : (
                <View style={[styles.menuAvatar, { backgroundColor: theme.primary }]}>
                  <Text style={styles.menuAvatarInitial}>
                    {displayFullName.charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}

              <View style={{ flex: 1 }}>
                <Text style={[styles.identityName, { color: theme.text }]} numberOfLines={1}>
                  {displayFullName}
                </Text>
                <Text style={[styles.identityHandle, { color: theme.primary }]} numberOfLines={1}>
                  @{profileData.slug || 'user'}
                </Text>
                {Boolean(profileData.email) && (
                  <Text style={[styles.identityEmail, { color: theme.secondaryText }]} numberOfLines={1}>
                    {profileData.email}
                  </Text>
                )}
              </View>

              <Feather name="chevron-right" size={20} color={theme.secondaryText} />
            </TouchableOpacity>

            {/* Group 1: Account & Devices */}
            <View>
              <Text style={[styles.groupLabel, { color: theme.secondaryText }]}>HISOB VA QURILMALAR</Text>
              <View style={[styles.groupCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
                {renderSettingNavRow({
                  icon: 'user',
                  iconBg: '#10b981',
                  title: "Shaxsiy ma'lumotlar",
                  subtitle: 'Ism, telefon, avatar va slug',
                  onPress: () => setSection('profile'),
                })}
                {renderSettingNavRow({
                  icon: 'shield',
                  iconBg: '#6366f1',
                  title: 'Hisob va Xavfsizlik',
                  subtitle: 'Parol va ikki bosqichli himoya',
                  onPress: () => setSection('account'),
                })}
                {renderSettingNavRow({
                  icon: 'smartphone',
                  iconBg: '#0ea5e9',
                  title: 'Ulangan qurilmalar',
                  subtitle: 'Faol sessiyalar boshqaruvi',
                  badge: devices.length > 0 ? `${devices.length} ta` : undefined,
                  onPress: () => setSection('devices'),
                  isLast: true,
                })}
              </View>
            </View>

            {/* Group 2: App & Privacy */}
            <View>
              <Text style={[styles.groupLabel, { color: theme.secondaryText }]}>ILOVA VA MAXFIYLIK</Text>
              <View style={[styles.groupCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
                {/* Inline Dark Mode Switch */}
                <View style={[styles.groupRow, { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.border }]}>
                  <View style={[styles.squircleIcon, { backgroundColor: '#1e293b' }]}>
                    <Feather name={isDarkMode ? 'moon' : 'sun'} size={17} color="#facc15" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: theme.text }]}>Tungi rejim</Text>
                    <Text style={[styles.rowSub, { color: theme.secondaryText }]}>
                      {isDarkMode ? "Qorong'i ko'rinish yoqilgan" : "Yorug' ko'rinish yoqilgan"}
                    </Text>
                  </View>
                  <Switch
                    value={isDarkMode}
                    onValueChange={toggleTheme}
                    trackColor={{ false: theme.border, true: theme.primary }}
                  />
                </View>

                {renderSettingNavRow({
                  icon: 'bell',
                  iconBg: '#f59e0b',
                  title: 'Bildirishnomalar',
                  subtitle: 'Dars, vazifa va tizim xabarlari',
                  onPress: () => setSection('notifications'),
                })}
                {renderSettingNavRow({
                  icon: 'lock',
                  iconBg: '#ec4899',
                  title: 'Maxfiylik',
                  subtitle: "Profil va aloqa ma'lumotlari ko'rinishi",
                  onPress: () => setSection('privacy'),
                })}
                {renderSettingNavRow({
                  icon: 'globe',
                  iconBg: '#14b8a6',
                  title: t('settings.languageRegion'),
                  subtitle: `${currentLangOption.nativeLabel} • ${settings.currency}`,
                  badge: currentLangOption.short,
                  onPress: () => setSection('general'),
                  isLast: true,
                })}
              </View>
            </View>

            {/* Sign out button */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => {
                setLogoutType('current');
                setLogoutModalVisible(true);
              }}
              style={[styles.logoutBtn, { backgroundColor: 'rgba(239, 68, 68, 0.12)', borderColor: 'rgba(239, 68, 68, 0.35)' }]}
            >
              <Feather name="log-out" size={18} color="#ef4444" />
              <Text style={styles.logoutBtnText}>Ilovadan chiqish</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* SUB-SECTION: PERSONAL INFO */}
        {section === 'profile' && (
          <View style={{ gap: 16 }}>
            <View style={styles.profilePhotoCenter}>
              <TouchableOpacity activeOpacity={0.85} onPress={pickImage} style={styles.photoCircleWrap}>
                {avatarUri ? (
                  <Image source={{ uri: avatarUri }} style={styles.photoCircle} />
                ) : (
                  <View style={[styles.photoCircle, { backgroundColor: theme.primary }]}>
                    <Text style={styles.photoInitial}>{displayFullName.charAt(0).toUpperCase()}</Text>
                  </View>
                )}
                <View style={[styles.cameraFloatingBadge, { borderColor: theme.background }]}>
                  <Feather name="camera" size={14} color="#fff" />
                </View>
              </TouchableOpacity>
              <Text style={[styles.photoHint, { color: theme.secondaryText }]}>
                Rasmni o'zgartirish uchun ustiga bosing
              </Text>
            </View>

            <View style={[styles.groupCard, { backgroundColor: theme.cardBackground, borderColor: theme.border, padding: 14, gap: 12 }]}>
              {[
                { label: `${t('settings.firstName')} *`, key: 'firstName', placeholder: 'Ismingiz' },
                { label: `${t('settings.lastName')} *`, key: 'lastName', placeholder: 'Familiyangiz' },
                { label: `${t('settings.username')} *`, key: 'slug', placeholder: 'username', isSlug: true },
                { label: `${t('settings.email')} *`, key: 'email', placeholder: 'email@example.com' },
              ].map((field) => (
                <View key={field.key} style={styles.fieldBlock}>
                  <Text style={[styles.fieldLabel, { color: theme.secondaryText }]}>{field.label}</Text>
                  {isEditMode ? (
                    <TextInput
                      value={(profileData as any)[field.key]}
                      onChangeText={(txt) => {
                        if (field.isSlug) setSlugManual(true);
                        setProfileData((p) => ({ ...p, [field.key]: txt }));
                      }}
                      placeholder={field.placeholder}
                      placeholderTextColor={theme.placeholderText}
                      style={[
                        styles.fieldInput,
                        { backgroundColor: theme.inputBackground, borderColor: theme.border, color: theme.inputText },
                      ]}
                    />
                  ) : (
                    <View style={[styles.fieldReadOnly, { backgroundColor: theme.background, borderColor: theme.border }]}>
                      <Text style={[styles.fieldValueText, { color: theme.text }]}>
                        {(profileData as any)[field.key] || '—'}
                      </Text>
                    </View>
                  )}
                  {field.isSlug && slugEditMode && slugInfo.available !== null && (
                    <Text style={{ fontSize: 12, fontWeight: '600', color: slugInfo.available ? '#10b981' : '#ef4444' }}>
                      {slugInfo.available ? '✓ Ushbu slug bo‘sh' : '✗ Bu slug band'}
                    </Text>
                  )}
                </View>
              ))}

              {/* Phone with Country Code Selector */}
              <View style={styles.fieldBlock}>
                <Text style={[styles.fieldLabel, { color: theme.secondaryText }]}>{t('settings.phone')}</Text>
                {isEditMode ? (
                  <View style={styles.phoneInputRow}>
                    <TouchableOpacity
                      onPress={() => setCountryModalOpen(true)}
                      style={[
                        styles.countryBtn,
                        { backgroundColor: theme.inputBackground, borderColor: theme.border },
                      ]}
                    >
                      <Text style={[styles.countryBtnText, { color: theme.text }]}>{countryCode}</Text>
                      <Feather name="chevron-down" size={14} color={theme.secondaryText} />
                    </TouchableOpacity>
                    <TextInput
                      value={profileData.phone}
                      onChangeText={(txt) => setProfileData((p) => ({ ...p, phone: txt }))}
                      placeholder="90 123 45 67"
                      keyboardType="phone-pad"
                      placeholderTextColor={theme.placeholderText}
                      style={[
                        styles.fieldInput,
                        { flex: 1, backgroundColor: theme.inputBackground, borderColor: theme.border, color: theme.inputText },
                      ]}
                    />
                  </View>
                ) : (
                  <View style={[styles.fieldReadOnly, { backgroundColor: theme.background, borderColor: theme.border }]}>
                    <Text style={[styles.fieldValueText, { color: theme.text }]}>
                      {profileData.phone ? `${countryCode} ${profileData.phone}` : '—'}
                    </Text>
                  </View>
                )}
              </View>

              {/* Birth Date + Location + Account Role */}
              {[
                { label: `${t('settings.birthDate')} (YYYY-OO-KK)`, key: 'birthDate', placeholder: '2000-01-15' },
                { label: t('settings.location'), key: 'location', placeholder: 'Toshkent sh' },
              ].map((field) => (
                <View key={field.key} style={styles.fieldBlock}>
                  <Text style={[styles.fieldLabel, { color: theme.secondaryText }]}>{field.label}</Text>
                  {isEditMode ? (
                    <TextInput
                      value={(profileData as any)[field.key]}
                      onChangeText={(txt) => setProfileData((p) => ({ ...p, [field.key]: txt }))}
                      placeholder={field.placeholder}
                      placeholderTextColor={theme.placeholderText}
                      style={[
                        styles.fieldInput,
                        { backgroundColor: theme.inputBackground, borderColor: theme.border, color: theme.inputText },
                      ]}
                    />
                  ) : (
                    <View style={[styles.fieldReadOnly, { backgroundColor: theme.background, borderColor: theme.border }]}>
                      <Text style={[styles.fieldValueText, { color: theme.text }]}>
                        {(profileData as any)[field.key] || '—'}
                      </Text>
                    </View>
                  )}
                </View>
              ))}

              <View style={styles.fieldBlock}>
                <Text style={[styles.fieldLabel, { color: theme.secondaryText }]}>{t('settings.role')}</Text>
                <View style={[styles.fieldReadOnly, { backgroundColor: theme.background, borderColor: theme.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}>
                  <Text style={[styles.fieldValueText, { color: theme.text }]}>{roleLabel}</Text>
                  <View style={styles.roleStatusPill}>
                    <Feather name="shield" size={12} color="#10b981" />
                    <Text style={styles.roleStatusPillText}>Tasdiqlangan</Text>
                  </View>
                </View>
              </View>
            </View>

            {isEditMode && (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleSaveProfile}
                disabled={saving}
                style={[styles.primarySaveBtn, { backgroundColor: theme.primary }]}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Feather name="check" size={18} color="#fff" />
                    <Text style={styles.primarySaveText}>O'zgarishlarni saqlash</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* SUB-SECTION: ACCOUNT & SECURITY */}
        {section === 'account' && (
          <View style={{ gap: 16 }}>
            <View style={[styles.groupCard, { backgroundColor: theme.cardBackground, borderColor: theme.border, padding: 14, gap: 12 }]}>
              <Text style={[styles.subCardHeading, { color: theme.text }]}>Parolni yangilash</Text>
              <TextInput
                secureTextEntry
                placeholder="Joriy parol"
                placeholderTextColor={theme.placeholderText}
                style={[styles.fieldInput, { backgroundColor: theme.inputBackground, borderColor: theme.border, color: theme.inputText }]}
              />
              <TextInput
                secureTextEntry
                placeholder="Yangi parol"
                placeholderTextColor={theme.placeholderText}
                style={[styles.fieldInput, { backgroundColor: theme.inputBackground, borderColor: theme.border, color: theme.inputText }]}
              />
              <TouchableOpacity
                style={[styles.primarySaveBtn, { backgroundColor: theme.primary }]}
                onPress={() => Alert.alert("Ma'lumot", 'Parol yangilash veb-panel bilan sinxron ishlaydi')}
              >
                <Text style={styles.primarySaveText}>Parolni saqlash</Text>
              </TouchableOpacity>
            </View>

            <View style={[styles.groupCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
              {renderSwitchRow(
                'Ikki bosqichli autentifikatsiya',
                'Hisobga kirishda qo‘shimcha himoya',
                settings.twoFactorAuth,
                (v) => setSettings({ ...settings, twoFactorAuth: v }),
              )}
              {renderSwitchRow(
                'Email xavfsizlik xabarlari',
                'Yangi qurilmadan kirilganda ogohlantirish',
                settings.emailNotifications,
                (v) => setSettings({ ...settings, emailNotifications: v }),
                true,
              )}
            </View>
          </View>
        )}

        {/* SUB-SECTION: DEVICES */}
        {section === 'devices' && (
          <View style={{ gap: 12 }}>
            {devicesLoading ? (
              <ActivityIndicator size="large" color={theme.primary} style={{ marginTop: 32 }} />
            ) : devices.length === 0 ? (
              <View style={[styles.groupCard, { backgroundColor: theme.cardBackground, borderColor: theme.border, padding: 24, alignItems: 'center' }]}>
                <Feather name="smartphone" size={32} color={theme.secondaryText} />
                <Text style={[styles.rowTitle, { color: theme.text, marginTop: 8 }]}>Qurilmalar topilmadi</Text>
              </View>
            ) : (
              devices.map((device) => {
                const { displayName, displayOS, displayLocation } = parseDeviceInfo(device);
                return (
                  <View
                    key={device.id}
                    style={[
                      styles.deviceCard,
                      {
                        backgroundColor: theme.cardBackground,
                        borderColor: device.is_current ? theme.primary : theme.border,
                      },
                    ]}
                  >
                    <View style={styles.deviceTopRow}>
                      <View
                        style={[
                          styles.squircleIcon,
                          { backgroundColor: device.is_current ? theme.primary : '#334155', width: 42, height: 42, borderRadius: 12 },
                        ]}
                      >
                        <Ionicons
                          name={device.device_type === 'mobile' ? 'phone-portrait' : 'laptop'}
                          size={20}
                          color="#fff"
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Text style={[styles.rowTitle, { color: theme.text }]} numberOfLines={1}>
                            {displayName}
                          </Text>
                          {device.is_current && (
                            <View style={styles.currentPill}>
                              <Text style={styles.currentPillText}>Joriy</Text>
                            </View>
                          )}
                        </View>
                        {Boolean(displayOS || displayLocation) && (
                          <Text style={[styles.rowSub, { color: theme.secondaryText }]}>
                            {[displayOS, displayLocation].filter(Boolean).join(' • ')}
                          </Text>
                        )}
                        <Text style={[styles.deviceStatus, { color: device.is_current ? theme.primary : theme.secondaryText }]}>
                          {device.is_current ? 'Hozir online' : device.activity_status || 'Faol'}
                        </Text>
                      </View>
                    </View>

                    {!device.is_current && (
                      <TouchableOpacity
                        onPress={() => {
                          setTargetDeviceId(device.pk || device.id);
                          setTargetDeviceName(displayName);
                          setLogoutType('single');
                          setLogoutModalVisible(true);
                        }}
                        style={styles.deviceLogoutBtn}
                      >
                        <Feather name="log-out" size={14} color="#ef4444" />
                        <Text style={styles.deviceLogoutText}>Qurilmadan chiqish</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                );
              })
            )}

            {devices.length > 1 && (
              <TouchableOpacity
                onPress={() => {
                  setLogoutType('all');
                  setLogoutModalVisible(true);
                }}
                style={[styles.logoutBtn, { backgroundColor: 'rgba(239, 68, 68, 0.12)', borderColor: 'rgba(239, 68, 68, 0.35)' }]}
              >
                <Feather name="shield-off" size={17} color="#ef4444" />
                <Text style={styles.logoutBtnText}>Boshqa barcha qurilmalardan chiqish</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* SUB-SECTION: NOTIFICATIONS */}
        {section === 'notifications' && (
          <View style={[styles.groupCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
            {renderSwitchRow("Yangi o'quvchi", "Kursingizga yangi o'quvchi qo'shilganda", settings.studentNotifications, (v) => setSettings({ ...settings, studentNotifications: v }))}
            {renderSwitchRow('Vazifa topshirilganda', "O'quvchi vazifani yuborganda", settings.taskNotifications, (v) => setSettings({ ...settings, taskNotifications: v }))}
            {renderSwitchRow('Kurs sotildi', 'Yangi kurs xaridi amalga oshganda', settings.courseNotifications, (v) => setSettings({ ...settings, courseNotifications: v }))}
            {renderSwitchRow('Pul tushumi', "Hamyonga mablag' tushganda", settings.financialNotifications, (v) => setSettings({ ...settings, financialNotifications: v }))}
            {renderSwitchRow('Tizim yangilanishlari', 'Platforma yangiliklari haqida xabar', settings.systemNotifications, (v) => setSettings({ ...settings, systemNotifications: v }), true)}
          </View>
        )}

        {/* SUB-SECTION: PRIVACY */}
        {section === 'privacy' && (
          <View style={[styles.groupCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
            {renderSwitchRow("Email ko'rinishi", 'Boshqa foydalanuvchilar emailingizni ko‘rishi', settings.emailVisibility, (v) => setSettings({ ...settings, emailVisibility: v }))}
            {renderSwitchRow("Telefon ko'rinishi", 'Telefon raqamingizni profil sahifasida ko‘rsatish', settings.phoneVisibility, (v) => setSettings({ ...settings, phoneVisibility: v }))}
            {renderSwitchRow("Joylashuv ko'rinishi", 'Shahringizni profil ostida ko‘rsatish', settings.locationVisibility, (v) => setSettings({ ...settings, locationVisibility: v }), true)}
          </View>
        )}

        {/* SUB-SECTION: GENERAL */}
        {section === 'general' && (
          <View style={{ gap: 16 }}>
            <View style={[styles.groupCard, { backgroundColor: theme.cardBackground, borderColor: theme.border, padding: 14, gap: 10 }]}>
              <Text style={[styles.subCardHeading, { color: theme.text }]}>{t('settings.appLanguage')}</Text>
              <Text style={[styles.rowSub, { color: theme.secondaryText, marginBottom: 4 }]}>
                Platforma interfeysi va kontent tili avtomatik yangilanadi
              </Text>
              {LANGUAGE_OPTIONS.map((opt) => {
                const active = language === opt.code;
                return (
                  <TouchableOpacity
                    key={opt.code}
                    activeOpacity={0.85}
                    onPress={async () => {
                      await setLanguage(opt.code as AppLanguage);
                    }}
                    style={[
                      styles.langOptionRow,
                      {
                        borderColor: active ? '#10b981' : theme.border,
                        backgroundColor: active ? 'rgba(16, 185, 129, 0.14)' : theme.background,
                      },
                    ]}
                  >
                    <View style={[styles.langCodeBadge, { backgroundColor: active ? '#10b981' : 'rgba(148,163,184,0.16)' }]}>
                      <Text style={[styles.langCodeText, { color: active ? '#fff' : theme.text }]}>{opt.short}</Text>
                    </View>
                    <Text style={[styles.langNativeLabel, { color: active ? '#10b981' : theme.text }]}>
                      {opt.nativeLabel}
                    </Text>
                    {active && <Feather name="check-circle" size={18} color="#10b981" />}
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={[styles.groupCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
              {[
                { label: t('settings.appLanguage'), val: currentLangOption.nativeLabel },
                { label: 'Vaqt zonasi', val: settings.timezone },
                { label: 'Valyuta', val: settings.currency },
                { label: 'Sana formati', val: settings.dateFormat },
              ].map((row, idx, arr) => (
                <View
                  key={row.label}
                  style={[
                    styles.groupRow,
                    idx < arr.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.border },
                  ]}
                >
                  <Text style={[styles.rowTitle, { color: theme.text }]}>{row.label}</Text>
                  <Text style={[styles.rowSub, { color: theme.primary, fontWeight: '700' }]}>{row.val}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Country Code Picker Modal */}
      <Modal
        animationType="fade"
        transparent
        visible={countryModalOpen}
        onRequestClose={() => setCountryModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: theme.cardBackground, borderColor: theme.border, alignItems: 'stretch' }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <Text style={[styles.modalTitle, { color: theme.text, marginBottom: 0, textAlign: 'left' }]}>Davlat kodi</Text>
              <TouchableOpacity onPress={() => setCountryModalOpen(false)}>
                <Feather name="x" size={20} color={theme.text} />
              </TouchableOpacity>
            </View>
            {COUNTRY_CODES.map((c) => {
              const selected = countryCode === c.code;
              return (
                <TouchableOpacity
                  key={c.code}
                  onPress={() => {
                    setCountryCode(c.code);
                    setCountryModalOpen(false);
                  }}
                  style={[
                    styles.langOptionRow,
                    {
                      borderColor: selected ? '#10b981' : theme.border,
                      backgroundColor: selected ? 'rgba(16,185,129,0.14)' : theme.background,
                      marginBottom: 8,
                    },
                  ]}
                >
                  <Text style={[styles.langNativeLabel, { color: selected ? '#10b981' : theme.text }]}>{c.label}</Text>
                  <Text style={{ color: selected ? '#10b981' : theme.secondaryText, fontWeight: '800' }}>{c.code}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </Modal>

      {/* Logout Confirm Modal */}
      <Modal
        animationType="fade"
        transparent
        visible={logoutModalVisible}
        onRequestClose={() => !logoutLoading && setLogoutModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
            <View style={styles.modalIconWrap}>
              <Feather name="log-out" size={26} color="#ef4444" />
            </View>
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              {logoutType === 'all'
                ? 'Barcha qurilmalardan chiqish'
                : logoutType === 'single'
                  ? 'Qurilmadan chiqish'
                  : 'Ilovadan chiqish'}
            </Text>
            <Text style={[styles.modalDesc, { color: theme.secondaryText }]}>
              {logoutType === 'all'
                ? 'Joriy qurilmadan tashqari barcha faol sessiyalar yopiladi.'
                : logoutType === 'single'
                  ? `"${targetDeviceName}" qurilmasini hisobingizdan uzmoqchimisiz?`
                  : 'Hisobingizdan chiqmoqchimisiz?'}
            </Text>
            {logoutLoading ? (
              <ActivityIndicator size="large" color={theme.primary} style={{ marginVertical: 12 }} />
            ) : (
              <View style={styles.modalBtnsRow}>
                <TouchableOpacity
                  onPress={() => setLogoutModalVisible(false)}
                  style={[styles.modalCancelBtn, { borderColor: theme.border }]}
                >
                  <Text style={[styles.modalBtnText, { color: theme.text }]}>Bekor</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={confirmLogout} style={styles.modalConfirmBtn}>
                  <Text style={[styles.modalBtnText, { color: '#fff' }]}>Ha, chiqish</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  headerBackBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { flex: 1, fontSize: 17.5, fontWeight: '800', textAlign: 'center' },
  editPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  editPillText: { fontSize: 12.5, fontWeight: '700' },
  scrollContent: { padding: 16, paddingBottom: 36 },
  identityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
  },
  menuAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuAvatarInitial: { color: '#fff', fontSize: 22, fontWeight: '900' },
  identityName: { fontSize: 17, fontWeight: '800' },
  identityHandle: { fontSize: 13, fontWeight: '700', marginTop: 1 },
  identityEmail: { fontSize: 12, marginTop: 2 },
  groupLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 8,
    marginLeft: 6,
  },
  groupCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  squircleIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: { fontSize: 14.5, fontWeight: '700' },
  rowSub: { fontSize: 12, marginTop: 2 },
  rowBadge: {
    backgroundColor: 'rgba(14, 165, 233, 0.16)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  rowBadgeText: { color: '#38bdf8', fontSize: 11.5, fontWeight: '700' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 6,
  },
  logoutBtnText: { color: '#ef4444', fontSize: 14.5, fontWeight: '800' },
  profilePhotoCenter: { alignItems: 'center', gap: 8, paddingVertical: 6 },
  photoCircleWrap: { position: 'relative' },
  photoCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoInitial: { color: '#fff', fontSize: 34, fontWeight: '900' },
  cameraFloatingBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#10b981',
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoHint: { fontSize: 12 },
  fieldBlock: { gap: 5 },
  fieldLabel: { fontSize: 12, fontWeight: '700' },
  fieldInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  fieldReadOnly: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  fieldValueText: { fontSize: 14, fontWeight: '600' },
  subCardHeading: { fontSize: 15.5, fontWeight: '800' },
  primarySaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  primarySaveText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  deviceCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  deviceTopRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  currentPill: {
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  currentPillText: { color: '#10b981', fontSize: 11, fontWeight: '800' },
  deviceStatus: { fontSize: 11.5, fontWeight: '700', marginTop: 3 },
  deviceLogoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.45)',
  },
  deviceLogoutText: { color: '#ef4444', fontSize: 13, fontWeight: '700' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 22,
    borderWidth: 1,
    padding: 22,
    alignItems: 'center',
  },
  modalIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 6, textAlign: 'center' },
  modalDesc: { fontSize: 13.5, textAlign: 'center', lineHeight: 20, marginBottom: 20 },
  modalBtnsRow: { flexDirection: 'row', gap: 10, width: '100%' },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  modalConfirmBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#ef4444',
    alignItems: 'center',
  },
  modalBtnText: { fontSize: 14, fontWeight: '700' },
  phoneInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  countryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    height: 46,
  },
  countryBtnText: { fontSize: 13.5, fontWeight: '800' },
  roleStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  roleStatusPillText: {
    color: '#10b981',
    fontSize: 11.5,
    fontWeight: '700',
  },
  langOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 13,
    borderWidth: 1,
  },
  langCodeBadge: {
    width: 34,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langCodeText: {
    fontSize: 11.5,
    fontWeight: '900',
  },
  langNativeLabel: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '700',
  },
});
