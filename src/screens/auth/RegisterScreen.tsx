import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  Image,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import Feather from '@expo/vector-icons/Feather';
import CountryPicker from '../../components/common/CountryPicker';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import Snow from '../../components/common/Snow';
import { devicesAPI } from '../../services/apiDevices';
import { signInWithGoogle } from '../../services/googleSignin';
import type { RootStackScreenProps, RegisterPayload } from '../../types';

interface Country {
  code: string;
  country: string;
  mask: string;
}

export default function RegisterScreen({ navigation }: RootStackScreenProps<'Register'>) {
  const { register, googleAuth } = useAuth();
  const { theme } = useTheme();
  const { t } = useLanguage();

  const [loading, setLoading] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');

  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState<Country>({
    code: '+998',
    country: "O'zbekiston",
    mask: '99 999 99 99',
  });

  // ── Native Google Sign-In ──────────────────────────────────
  const handleGooglePress = async () => {
    try {
      setLoading(true);
      const res = await signInWithGoogle();
      if (res.cancelled) return;
      if (!res.success || !res.idToken) {
        Alert.alert('Xatolik', res.error || 'Google auth xatosi');
        return;
      }
      const result = await googleAuth(res.idToken);
      if (result.success) {
        try {
          await devicesAPI.updateActivity(null, { forceRegister: true });
        } catch (e) {
          console.log('Device update error', e);
        }
        Alert.alert('Muvaffaqiyat', result.message || "Ro'yxatdan o'tish muvaffaqiyatli!");
        navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] });
      } else {
        Alert.alert('Xatolik', result.error || 'Google auth xatosi');
      }
    } catch (error) {
      Alert.alert('Xatolik', "Google orqali ro'yxatdan o'tishda xatolik yuz berdi");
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
      if (!email || !password || !firstName || !lastName || !phone) {
        Alert.alert('Xatolik', "Barcha maydonlarni to'ldiring");
        setLoading(false);
        return;
      }

      const rawPhone = phone.replace(/\s/g, '');
      const fullPhone = selectedCountry.code + rawPhone;

      const userData: RegisterPayload = {
        email: email.trim().toLowerCase(),
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        password,
        phone: fullPhone,
        role: 'user',
        username: email.split('@')[0] + Math.floor(Math.random() * 1000),
      };

      const result = await register(userData);
      if (result.success) {
        try {
          await devicesAPI.updateActivity(null, { forceRegister: true });
        } catch (e) {
          console.log('Device update error', e);
        }
        Alert.alert('Muvaffaqiyat', result.message || "Ro'yxatdan o'tganingizdan hursandmiz!");
        navigation.goBack();
      } else {
        Alert.alert('Xatolik', result.error || 'Registration failed');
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
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: theme.text }]}>{t('auth.registerTitle')}</Text>
        <Text style={[styles.subtitle, { color: theme.secondaryText }]}>{t('auth.registerSub')}</Text>

        <View style={styles.row}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text style={[styles.label, { color: theme.text }]}>{t('auth.firstName')}</Text>
            <TextInput
              placeholder={t('auth.firstName')}
              value={firstName}
              onChangeText={setFirstName}
              style={[styles.input, { backgroundColor: theme.inputBackground, borderColor: theme.inputBorder, color: theme.inputText }]}
              placeholderTextColor={theme.placeholderText}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: theme.text }]}>{t('auth.lastName')}</Text>
            <TextInput
              placeholder={t('auth.lastName')}
              value={lastName}
              onChangeText={setLastName}
              style={[styles.input, { backgroundColor: theme.inputBackground, borderColor: theme.inputBorder, color: theme.inputText }]}
              placeholderTextColor={theme.placeholderText}
            />
          </View>
        </View>

        <Text style={[styles.label, { color: theme.text }]}>{t('auth.emailAddress')}</Text>
        <TextInput
          placeholder="email@example.com"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          style={[styles.input, { backgroundColor: theme.inputBackground, borderColor: theme.inputBorder, color: theme.inputText }]}
          placeholderTextColor={theme.placeholderText}
        />

        <Text style={[styles.label, { color: theme.text }]}>{t('auth.phone')}</Text>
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
            style={[styles.input, styles.phoneInput, { backgroundColor: theme.inputBackground, borderColor: theme.inputBorder, color: theme.inputText }]}
            placeholderTextColor={theme.placeholderText}
          />
        </View>

        <Text style={[styles.label, { color: theme.text }]}>{t('auth.password')}</Text>
        <View>
          <TextInput
            placeholder={t('auth.password')}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            style={[styles.input, { backgroundColor: theme.inputBackground, borderColor: theme.inputBorder, color: theme.inputText }]}
            placeholderTextColor={theme.placeholderText}
          />
          <Feather name="eye" size={20} color={theme.placeholderText} style={styles.eyeIcon} />
        </View>

        <TouchableOpacity style={[styles.button, { backgroundColor: theme.primary }]} onPress={onSubmit} disabled={loading}>
          <Text style={[styles.buttonText, { color: theme.primaryText }]}>
            {loading ? t('auth.registering') : t('auth.registerTitle')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={[styles.link, { color: theme.primary }]}>{t('auth.haveAccount')}</Text>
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
            {loading ? t('common.loading') : t('auth.googleRegister')}
          </Text>
        </TouchableOpacity>
      </ScrollView>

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
  container: { flex: 1 },
  scrollContent: { padding: 24, justifyContent: 'center', minHeight: '100%' },
  title: { fontSize: 28, fontWeight: '800', marginBottom: 8, textAlign: 'center' },
  subtitle: { fontSize: 16, marginBottom: 24, textAlign: 'center' },
  row: { flexDirection: 'row' },
  label: { marginBottom: 6, fontSize: 14, fontWeight: '500' },
  input: { borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 12, marginBottom: 16 },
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
    marginBottom: 16,
  },
  countryCodeText: { fontWeight: 'bold', fontSize: 16 },
  phoneInput: { flex: 1 },
  eyeIcon: { position: 'absolute', right: 14, top: 14 },
  button: { paddingVertical: 14, borderRadius: 12, alignItems: 'center', marginTop: 8, marginBottom: 16 },
  buttonText: { fontWeight: '700', fontSize: 16 },
  link: { textAlign: 'center', marginTop: 8, marginBottom: 20 },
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
    marginBottom: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
    elevation: 2,
  },
  googleIcon: { width: 20, height: 20, marginRight: 10 },
  googleButtonText: { fontSize: 16, fontWeight: '600' },
});
