import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, Modal, Image, ActivityIndicator } from 'react-native';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import SuccessModal from '../../components/SuccessModal';
import { Feather } from '@expo/vector-icons';
import CountryPicker from '../../components/common/CountryPicker';
import SnowCap from '../../components/common/SnowCap';
import Snow from '../../components/common/Snow';
WebBrowser.maybeCompleteAuthSession();

import { devicesAPI } from '../../services/apiDevices';

export default function LoginScreen({ navigation }) {
  const { login, googleAuth } = useAuth();
  const { theme, isDarkMode } = useTheme();

  // Google Auth request
  const [request, response, promptAsync] = Google.useAuthRequest({
    // Android Client ID (ishlab chiqarilgan APK/AAB uchun)
    androidClientId: '668847332722-jmm2u57cf5kajetvgenaf0rm15g6lid0.apps.googleusercontent.com',

    // Web Client ID (Expo Go va Web da test qilish uchun)
    // DIQQAT: Expo Go da ishlashi uchun Google Console dan "Web client" turi boyicha yangi ID olishingiz kerak 
    // va undagi "Authorized redirect URIs" qismiga "https://auth.expo.io/@muhammad_04_12_06/ziyo-flex" ni qo'shishingiz shart.
    webClientId: '668847332722-1n8eb8tegp5r5ntdh1v368alb4kkkjmo.apps.googleusercontent.com',
  });

  React.useEffect(() => {
    if (response?.type === 'success') {
      const { id_token, authentication } = response.params;
      // Depending on config, id_token might be in authentication
      const token = id_token || authentication?.idToken;
      if (token) {
        handleGoogleAuth(token);
      } else {
        console.log('No ID token found in Google response', response);
        // Sometimes access_token is returned instead
        const accessToken = response.authentication?.accessToken;
        if (accessToken) {
          // If backend only accepts id_token, we might have an issue
          // But usually expo-google returns id_token if configured
          handleGoogleAuth(accessToken);
        }
      }
    }
  }, [response]);

  const handleGoogleAuth = async (token) => {
    try {
      setLoading(true);
      const result = await googleAuth(token);
      if (result.success) {
        try { await devicesAPI.updateActivity(); } catch (e) { console.log('Device update error', e); }
        setShowSuccessModal(true);
        setTimeout(() => {
          setShowSuccessModal(false);
          navigation.reset({
            index: 0,
            routes: [{ name: 'MainTabs' }],
          });
        }, 2500);
      } else {
        Alert.alert('Xatolik', result.error || 'Google login xatosi');
      }
    } catch (error) {
      Alert.alert('Xatolik', 'Google orqali kirishda xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  const [loginMethod, setLoginMethod] = useState('email'); // 'email' | 'phone'
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  // Phone picker state
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState({
    code: '+998',
    country: "O'zbekiston",
    mask: '99 999 99 99'
  });

  const formatPhone = (input) => {
    // Remove all non-digits
    let cleaned = input.replace(/\D/g, '');
    let formatted = '';
    let mask = selectedCountry.mask;
    let i = 0;

    for (let char of mask) {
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

  const handlePhoneChange = (text) => {
    // Check if deleting (simple check: new length < old length)
    // But better just re-format the raw digits
    setPhone(formatPhone(text));
  };

  const onSubmit = async () => {
    try {
      setLoading(true);
      let payload = {};

      if (loginMethod === 'email') {
        if (!email.trim() || !password) {
          Alert.alert('Xatolik', 'Email va parolni kiriting');
          setLoading(false);
          return;
        }
        payload = { email: email.trim(), password: password };
      } else {
        // Phone login
        if (!phone.trim() || !password) {
          Alert.alert('Xatolik', 'Telefon raqam va parolni kiriting');
          setLoading(false);
          return;
        }
        // Construct full phone with code
        // Remove spaces from displayed phone
        const rawPhone = phone.replace(/\s/g, '');
        payload = { phone: selectedCountry.code + rawPhone, password: password };
      }

      console.log('Sending login payload:', payload);

      const result = await login(payload);

      if (result.success) {
        try { await devicesAPI.updateActivity(); } catch (e) { console.log('Device update error', e); }
        setShowSuccessModal(true);
        // Navigate to Home after modal closes
        setTimeout(() => {
          setShowSuccessModal(false);
          navigation.reset({
            index: 0,
            routes: [{ name: 'MainTabs' }],
          });
        }, 2500);
      } else {
        Alert.alert('Xatolik', result.error || 'Login failed');
      }
    } catch (e) {
      Alert.alert('Xatolik', e.message || 'Noma\'lum xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Text style={[styles.title, { color: theme.text }]}>ZiyoFlix</Text>
      <Text style={[styles.subtitle, { color: theme.secondaryText }]}>Hisobingizga kiring</Text>

      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[
            styles.tabButton,
            loginMethod === 'email' && styles.activeTab,
            loginMethod === 'email' && { backgroundColor: theme.primary }
          ]}
          onPress={() => setLoginMethod('email')}
        >
          <Feather name="mail" size={18} color={loginMethod === 'email' ? 'white' : theme.secondaryText} style={{ marginRight: 8 }} />
          <Text style={[
            styles.tabText,
            { color: loginMethod === 'email' ? 'white' : theme.secondaryText }
          ]}>Email</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tabButton,
            loginMethod === 'phone' && styles.activeTab,
            loginMethod === 'phone' && { backgroundColor: theme.primary }
          ]}
          onPress={() => setLoginMethod('phone')}
        >
          <Feather name="phone" size={18} color={loginMethod === 'phone' ? 'white' : theme.secondaryText} style={{ marginRight: 8 }} />
          <Text style={[
            styles.tabText,
            { color: loginMethod === 'phone' ? 'white' : theme.secondaryText }
          ]}>Telefon</Text>
        </TouchableOpacity>
      </View>

      {loginMethod === 'email' ? (
        <View>
          <Text style={[styles.label, { color: theme.text }]}>Email manzil</Text>
          <TextInput
            placeholder="email@example.com"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            style={[styles.input, {
              backgroundColor: theme.inputBackground,
              borderColor: theme.inputBorder,
              color: theme.inputText
            }]}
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
              placeholder={selectedCountry.mask} // Show mask as placeholder like "99 999 99 99"
              value={phone}
              onChangeText={handlePhoneChange}
              keyboardType="phone-pad"
              style={[styles.input, styles.phoneInput, {
                backgroundColor: theme.inputBackground,
                borderColor: theme.inputBorder,
                color: theme.inputText
              }]}
              placeholderTextColor={theme.placeholderText}
            />
          </View>
        </View>
      )}

      <Text style={[styles.label, { color: theme.text, marginTop: 12 }]}>Parol</Text>
      <View style={styles.passwordContainer}>
        <TextInput
          placeholder="Parol"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          style={[styles.input, {
            backgroundColor: theme.inputBackground,
            borderColor: theme.inputBorder,
            color: theme.inputText,
            flex: 1,
            marginBottom: 0
          }]}
          placeholderTextColor={theme.placeholderText}
        />
        <Feather name="eye" size={20} color={theme.placeholderText} style={styles.eyeIcon} />
      </View>

      <TouchableOpacity style={[styles.button, { backgroundColor: theme.primary }]} onPress={onSubmit} disabled={loading}>
        {/* <SnowCap /> */}
        <Text style={[styles.buttonText, { color: theme.primaryText }]}>{loading ? 'Kirilmoqda...' : 'Kirish'}</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate('Register')}>
        <Text style={[styles.link, { color: theme.primary }]}>Hisobingiz yo'qmi? Ro'yxatdan o'ting</Text>
      </TouchableOpacity>

      <View style={styles.dividerContainer}>
        <View style={[styles.divider, { backgroundColor: theme.inputBorder }]} />
        <Text style={[styles.dividerText, { color: theme.secondaryText }]}>yoki</Text>
        <View style={[styles.divider, { backgroundColor: theme.inputBorder }]} />
      </View>

      <TouchableOpacity
        style={[
          styles.googleButton,
          {
            backgroundColor: theme.inputBackground,
            borderColor: theme.inputBorder,
            borderWidth: 1,
          }
        ]}
        onPress={() => promptAsync()}
        disabled={!request || loading}
      >
        <Image
          source={{ uri: 'https://cdn1.iconfinder.com/data/icons/google-s-logo/150/Google_Icons-09-512.png' }}
          style={styles.googleIcon}
          resizeMode="contain"
        />
        <Text style={[styles.googleButtonText, { color: theme.text }]}>
          {loading ? 'Yuklanmoqda...' : 'Google orqali kirish'}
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
        onSelect={(country) => {
          setSelectedCountry(country);
          setPhone(''); // Reset phone when country changes to avoid mask conflict
          setShowCountryPicker(false);
        }}
        onClose={() => setShowCountryPicker(false)}
      />
      <Snow />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    marginBottom: 8,
    textAlign: 'center'
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 32,
    textAlign: 'center'
  },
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
  activeTab: {
    // background color set in inline styles
  },
  tabText: {
    fontWeight: '600',
    fontSize: 14,
  },
  label: {
    marginBottom: 8,
    fontSize: 14,
    fontWeight: '500',
  },
  input: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  phoneRow: {
    flexDirection: 'row',
    gap: 12,
  },
  countryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 12,
    width: 100,
    height: 50, // Match typical input height
    marginBottom: 12, // Match input margin
  },
  countryCodeText: {
    fontWeight: 'bold',
    fontSize: 16,
  },
  phoneInput: {
    flex: 1,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  eyeIcon: {
    position: 'absolute',
    right: 14,
    top: 14,
  },
  button: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12
  },
  buttonText: {
    fontWeight: '700',
    fontSize: 16
  },
  link: {
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 20
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  divider: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    marginHorizontal: 10,
    fontSize: 14,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 10,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.20,
    shadowRadius: 1.41,
    elevation: 2,
  },
  googleIcon: {
    width: 20,
    height: 20,
    marginRight: 10,
  },
  googleButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
