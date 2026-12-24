import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  Image,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import SuccessModal from '../../components/SuccessModal';
import Feather from '@expo/vector-icons/Feather';
import CountryPicker from '../../components/common/CountryPicker';
import Snow from '../../components/common/Snow';
import { devicesAPI } from '../../services/apiDevices';
import { signInWithGoogle } from '../../services/googleSignin';
import type { RootStackScreenProps, LoginCredentials } from '../../types';

interface Country {
  code: string;
  country: string;
  mask: string;
}

export default function LoginScreen({ navigation }: RootStackScreenProps<'Login'>) {
  const { login, googleAuth } = useAuth();
  const { theme } = useTheme();
  const { t } = useLanguage();

  const [loginMethod, setLoginMethod] = useState<'email' | 'phone'>('email');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState<Country>({
    code: '+998',
    country: "O'zbekiston",
    mask: '99 999 99 99',
  });

  const goToMain = () => {
    setShowSuccessModal(true);
    setTimeout(() => {
      setShowSuccessModal(false);
      navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] });
    }, 900);
  };

  // ── Native Google Sign-In ──────────────────────────────────
  const handleGooglePress = async () => {
    try {
      setLoading(true);
      const res = await signInWithGoogle();
      if (res.cancelled) return; // foydalanuvchi bekor qildi — jim
      if (!res.success || !res.idToken) {
        Alert.alert('Xatolik', res.error || 'Google login xatosi');
        return;
      }
      const result = await googleAuth(res.idToken);
      if (result.success) {
        try {
          await devicesAPI.updateActivity(null, { forceRegister: true });
        } catch (e) {
          console.log('Device update error', e);
        }
        goToMain();
      } else {
        Alert.alert('Xatolik', result.error || 'Google login xatosi');
      }
    } catch (error) {
      Alert.alert('Xatolik', 'Google orqali kirishda xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  const formatPhone = (input: string): string => {
    const cleaned = input.replace(/\D/g, '');
    let formatted = '';
    let i = 0;
    for (const char of selectedCountry.mask) {
      if (i >= cleaned.length) break;
      if (char === '9') {
        formatted += cleaned[i];
        i++;
      } else {
        formatted += char;
      }
    }
    return formatted;
  };

  const handlePhoneChange = (text: string) => setPhone(formatPhone(text));

  const onSubmit = async () => {
    try {
      setLoading(true);
      let payload: LoginCredentials;

      if (loginMethod === 'email') {
        const rawIdentifier = email.trim();
        if (!rawIdentifier || !password) {
          Alert.alert('Xatolik', 'Email/username va parolni kiriting');
          setLoading(false);
          return;
        }
        payload = rawIdentifier.includes('@')
          ? { email: rawIdentifier, password }
          : ({ username: rawIdentifier, password } as LoginCredentials);
      } else {
        if (!phone.trim() || !password) {
          Alert.alert('Xatolik', 'Telefon raqam va parolni kiriting');
          setLoading(false);
          return;
        }
        const rawPhone = phone.replace(/\s/g, '');
        payload = { phone: selectedCountry.code + rawPhone, password };
      }

      const result = await login(payload);
      if (result.success) {
        try {
          await devicesAPI.updateActivity(null, { forceRegister: true });
        } catch (e) {
          console.log('Device update error', e);
        }
        goToMain();
      } else {
        Alert.alert('Xatolik', result.error || 'Login failed');
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Noma'lum xatolik yuz berdi";
      Alert.alert('Xatolik', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Text style={[styles.title, { color: theme.text }]}>ZiyoFlix</Text>
      <Text style={[styles.subtitle, { color: theme.secondaryText }]}>{t('auth.loginSub')}</Text>

      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tabButton, loginMethod === 'email' && { backgroundColor: theme.primary }]}
          onPress={() => setLoginMethod('email')}
        >
          <Feather
            name="mail"
            size={18}
            color={loginMethod === 'email' ? 'white' : theme.secondaryText}
            style={{ marginRight: 8 }}
          />
          <Text style={[styles.tabText, { color: loginMethod === 'email' ? 'white' : theme.secondaryText }]}>
            {t('auth.emailLogin')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabButton, loginMethod === 'phone' && { backgroundColor: theme.primary }]}
          onPress={() => setLoginMethod('phone')}
        >
          <Feather
            name="phone"
            size={18}
            color={loginMethod === 'phone' ? 'white' : theme.secondaryText}
            style={{ marginRight: 8 }}
          />
          <Text style={[styles.tabText, { color: loginMethod === 'phone' ? 'white' : theme.secondaryText }]}>
            {t('auth.phone')}
          </Text>
        </TouchableOpacity>
      </View>

      {loginMethod === 'email' ? (
        <View>
          <Text style={[styles.label, { color: theme.text }]}>{t('auth.emailOrUser')}</Text>
          <TextInput
            placeholder="email@example.com yoki username"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="default"
            style={[
              styles.input,
              { backgroundColor: theme.inputBackground, borderColor: theme.inputBorder, color: theme.inputText },
            ]}
            placeholderTextColor={theme.placeholderText}
          />
        </View>
      ) : (
        <View>
          <Text style={[styles.label, { color: theme.text }]}>Telefon</Text>
          <View style={styles.phoneRow}>
            <TouchableOpacity
              style={[styles.countryButton, { backgroundColor: theme.inputBackground, borderColor: theme.inputBorder }]}
              onPress={() => setShowCountryPicker(true)}
            >
              <Text style={[styles.countryCodeText, { color: theme.inputText }]}>{selectedCountry.code}</Text>
              <Feather name="chevron-down" size={16} color={theme.inputText} />
            </TouchableOpacity>

            <TextInput
              placeholder={selectedCountry.mask}
              value={phone}
              onChangeText={handlePhoneChange}
              keyboardType="phone-pad"
              style={[
                styles.input,
                styles.phoneInput,
                { backgroundColor: theme.inputBackground, borderColor: theme.inputBorder, color: theme.inputText },
              ]}
              placeholderTextColor={theme.placeholderText}
            />
          </View>
        </View>
      )}

      <Text style={[styles.label, { color: theme.text, marginTop: 12 }]}>{t('auth.password')}</Text>
      <View style={styles.passwordContainer}>
        <TextInput
          placeholder={t('auth.password')}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          style={[
            styles.input,
            {
              backgroundColor: theme.inputBackground,
              borderColor: theme.inputBorder,
              color: theme.inputText,
              flex: 1,
              marginBottom: 0,
            },
          ]}
          placeholderTextColor={theme.placeholderText}
        />
        <Feather name="eye" size={20} color={theme.placeholderText} style={styles.eyeIcon} />
      </View>

      <TouchableOpacity style={[styles.button, { backgroundColor: theme.primary }]} onPress={onSubmit} disabled={loading}>
        <Text style={[styles.buttonText, { color: theme.primaryText }]}>
          {loading ? t('auth.loggingIn') : t('auth.loginBtn')}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate('Register')}>
        <Text style={[styles.link, { color: theme.primary }]}>{t('auth.noAccount')}</Text>
      </TouchableOpacity>

      <View style={styles.dividerContainer}>
        <View style={[styles.divider, { backgroundColor: theme.inputBorder }]} />
        <Text style={[styles.dividerText, { color: theme.secondaryText }]}>{t('auth.or')}</Text>
        <View style={[styles.divider, { backgroundColor: theme.inputBorder }]} />
      </View>

      <TouchableOpacity
        style={[styles.googleButton, { backgroundColor: theme.inputBackground, borderColor: theme.inputBorder, borderWidth: 1 }]}
        onPress={handleGooglePress}
        disabled={loading}
      >
        <Image
          source={{ uri: 'https://cdn1.iconfinder.com/data/icons/google-s-logo/150/Google_Icons-09-512.png' }}
          style={styles.googleIcon}
          resizeMode="contain"
        />
        <Text style={[styles.googleButtonText, { color: theme.text }]}>
          {loading ? t('common.loading') : t('auth.googleLogin')}
        </Text>
      </TouchableOpacity>

      <SuccessModal
        visible={showSuccessModal}
        title="Muvaffaqiyat!"
        message="Qaytganingizdan hursandmiz! Home sahifasiga o'tilmoqda..."
        onClose={() => setShowSuccessModal(false)}
        duration={2000}
      />

      <CountryPicker
        visible={showCountryPicker}
        selectedCode={selectedCountry.code}
        onSelect={(country: Country) => {
          setSelectedCountry(country);
          setPhone('');
          setShowCountryPicker(false);
        }}
        onClose={() => setShowCountryPicker(false)}
      />
      <Snow />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: 'center' },
  title: { fontSize: 32, fontWeight: '800', marginBottom: 8, textAlign: 'center' },
  subtitle: { fontSize: 16, marginBottom: 32, textAlign: 'center' },
  tabContainer: {
    flexDirection: 'row',
    marginBottom: 24,
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 4,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
  },
  tabText: { fontWeight: '600', fontSize: 14 },
  label: { marginBottom: 8, fontSize: 14, fontWeight: '500' },
  input: { borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 12, marginBottom: 12 },
  phoneRow: { flexDirection: 'row', gap: 12 },
  countryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 12,
    width: 100,
    height: 50,
    marginBottom: 12,
  },
  countryCodeText: { fontWeight: 'bold', fontSize: 16 },
  phoneInput: { flex: 1 },
  passwordContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  eyeIcon: { position: 'absolute', right: 14, top: 14 },
  button: { paddingVertical: 14, borderRadius: 12, alignItems: 'center', marginTop: 12 },
  buttonText: { fontWeight: '700', fontSize: 16 },
  link: { textAlign: 'center', marginTop: 16, marginBottom: 20 },
  dividerContainer: { flexDirection: 'row', alignItems: 'center', marginVertical: 20 },
  divider: { flex: 1, height: 1 },
  dividerText: { marginHorizontal: 10, fontSize: 14 },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
    elevation: 2,
  },
  googleIcon: { width: 20, height: 20, marginRight: 10 },
  googleButtonText: { fontSize: 16, fontWeight: '600' },
});
