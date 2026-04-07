import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, ScrollView, Image } from 'react-native';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { useAuth } from '../../context/AuthContext';
import { Feather } from '@expo/vector-icons';
import CountryPicker from '../../components/common/CountryPicker';

import { useTheme } from '../../context/ThemeContext';
import SnowCap from '../../components/common/SnowCap';
import Snow from '../../components/common/Snow';

WebBrowser.maybeCompleteAuthSession();

import { devicesAPI } from '../../services/apiDevices';

export default function RegisterScreen({ navigation }) {
  const { register, googleAuth } = useAuth();
  const { theme } = useTheme();

  // Google Auth request
  const [request, response, promptAsync] = Google.useAuthRequest({
    // Android Client ID (APK uchun)
    androidClientId: '668847332722-jmm2u57cf5kajetvgenaf0rm15g6lid0.apps.googleusercontent.com',

    // Web Client ID (Expo Go uchun)
    webClientId: '668847332722-1n8eb8tegp5r5ntdh1v368alb4kkkjmo.apps.googleusercontent.com',
  });

  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    if (response?.type === 'success') {
      const { id_token, authentication } = response.params;
      const token = id_token || authentication?.idToken;
      if (token) {
        handleGoogleAuth(token);
      } else {
        const accessToken = response.authentication?.accessToken;
        if (accessToken) {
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
        Alert.alert('Muvaffaqiyat', result.message || 'Ro\'yxatdan o\'tish muvaffaqiyatli!');
        navigation.reset({
          index: 0,
          routes: [{ name: 'MainTabs' }],
        });
      } else {
        Alert.alert('Xatolik', result.error || 'Google auth xatosi');
      }
    } catch (error) {
      Alert.alert('Xatolik', 'Google orqali ro\'yxatdan o\'tishda xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');

  // Phone picker state
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState({
    code: '+998',
    country: "O'zbekiston",
    mask: '99 999 99 99'
  });


  const formatPhone = (input) => {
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
    setPhone(formatPhone(text));
  };

  const onSubmit = async () => {
    try {
      setLoading(true);

      if (!email || !password || !firstName || !lastName || !phone) {
        Alert.alert('Xatolik', 'Barcha maydonlarni to\'ldiring');
        setLoading(false);
        return;
      }

      const rawPhone = phone.replace(/\s/g, '');
      const fullPhone = selectedCountry.code + rawPhone;

      const userData = {
        email: email.trim().toLowerCase(),
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        password,
        phone: fullPhone,
        role: 'user',
        username: email.split('@')[0] + Math.floor(Math.random() * 1000),
      };

      console.log('Register payload:', userData);

      const result = await register(userData);

      if (result.success) {
        try { await devicesAPI.updateActivity(); } catch (e) { console.log('Device update error', e); }
        Alert.alert('Muvaffaqiyat', result.message || 'Ro\'yxatdan o\'tganingizdan hursandmiz!');
        navigation.goBack();
      } else {
        Alert.alert('Xatolik', result.error || 'Registration failed');
      }
    } catch (e) {
      Alert.alert('Xatolik', e.message || 'Noma\'lum xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: theme.text }]}>Ro'yxatdan o'tish</Text>
        <Text style={[styles.subtitle, { color: theme.secondaryText }]}>Yangi hisob yarating</Text>

        <View style={styles.row}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text style={[styles.label, { color: theme.text }]}>Ismingiz</Text>
            <TextInput
              placeholder="Ism"
              value={firstName}
              onChangeText={setFirstName}
              style={[styles.input, {
                backgroundColor: theme.inputBackground,
                borderColor: theme.inputBorder,
                color: theme.inputText
              }]}
              placeholderTextColor={theme.placeholderText}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: theme.text }]}>Familiyangiz</Text>
            <TextInput
              placeholder="Familiya"
              value={lastName}
              onChangeText={setLastName}
              style={[styles.input, {
                backgroundColor: theme.inputBackground,
                borderColor: theme.inputBorder,
                color: theme.inputText
              }]}
              placeholderTextColor={theme.placeholderText}
            />
          </View>
        </View>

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
            style={[styles.input, styles.phoneInput, {
              backgroundColor: theme.inputBackground,
              borderColor: theme.inputBorder,
              color: theme.inputText
            }]}
            placeholderTextColor={theme.placeholderText}
          />
        </View>

        <Text style={[styles.label, { color: theme.text }]}>Parol</Text>
        <View>
          <TextInput
            placeholder="Parol"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            style={[styles.input, {
              backgroundColor: theme.inputBackground,
              borderColor: theme.inputBorder,
              color: theme.inputText
            }]}
            placeholderTextColor={theme.placeholderText}
          />
          <Feather name="eye" size={20} color={theme.placeholderText} style={styles.eyeIcon} />
        </View>


        <TouchableOpacity style={[styles.button, { backgroundColor: theme.primary }]} onPress={onSubmit} disabled={loading}>
          {/* <SnowCap /> */}
          <Text style={[styles.buttonText, { color: theme.primaryText }]}>{loading ? 'Ro\'yxatdan o\'tkazilmoqda...' : 'Ro\'yxatdan o\'tish'}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={[styles.link, { color: theme.primary }]}>Allaqachon hisobingiz bormi? Kiring</Text>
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
            {loading ? 'Yuklanmoqda...' : "Google orqali ro'yxatdan o'tish"}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      <CountryPicker
        visible={showCountryPicker}
        onSelect={(country) => {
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
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    justifyContent: 'center',
    minHeight: '100%',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 8,
    textAlign: 'center'
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 24,
    textAlign: 'center'
  },
  row: {
    flexDirection: 'row',
  },
  label: {
    marginBottom: 6,
    fontSize: 14,
    fontWeight: '500'
  },
  input: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 16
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
    marginBottom: 16,
  },
  countryCodeText: {
    fontWeight: 'bold',
    fontSize: 16,
  },
  phoneInput: {
    flex: 1,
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
    marginTop: 8,
    marginBottom: 16,
  },
  buttonText: {
    fontWeight: '700',
    fontSize: 16
  },
  link: {
    textAlign: 'center',
    marginTop: 8,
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
    marginBottom: 40,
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
