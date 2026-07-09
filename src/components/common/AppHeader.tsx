// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Feather from 'react-native-vector-icons/Feather';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { BaseUrlReels } from '../../services/apiService';

import { useTheme } from '../../context/ThemeContext';

export default function AppHeader({ transparent = true }) {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { isDarkMode } = useTheme();

  // "kun bo'lganda ko'k bo'lsin tun bo'lganda oq rang da bo'lsin"
  const adaptiveColor = isDarkMode ? '#ffffff' : '#3b82f6';

  return (
    <SafeAreaView style={[styles.safe, transparent && styles.safeTransparent]}>
      <View style={[styles.header, transparent && styles.headerTransparent]}>
        <TouchableOpacity style={styles.logo} onPress={() => navigation.navigate('Home')}>
          <Image
            source={require('../../../assets/Ziyo-Flix-Logo.png')}
            style={{ width: 40, height: 40 }}
          />

          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={styles.ziyoText}>Ziyo</Text>
            <Text style={styles.flixText}>Flix</Text>
          </View>
        </TouchableOpacity>
        <View style={styles.actions}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate('Search')}>
            <Feather name="search" color="#cbd5e1" size={20} />
          </TouchableOpacity>

          {user ? (
            <>
              <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate('Notifications')}>
                <Feather name="bell" color="#cbd5e1" size={20} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
                {user?.avatar ? (
                  <Image
                    source={{ uri: BaseUrlReels + user?.avatar }}
                    style={styles.avatar}
                  />
                ) : (
                  <View style={[styles.avatar, { alignItems: 'center', justifyContent: 'center', backgroundColor: '#334155' }]}>
                    <Feather name="user" size={16} color="#ffffff" />
                  </View>
                )}
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              style={[styles.loginBtn, { borderColor: adaptiveColor }]}
              onPress={() => navigation.navigate('Profile')}
            >
              <Feather name="log-in" size={18} color={adaptiveColor} style={{ marginRight: 6 }} />
              <Text style={[styles.loginBtnText, { color: adaptiveColor }]}>Kirish</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { backgroundColor: '#0b1220', paddingTop: 30 },
  safeTransparent: { backgroundColor: 'transparent' },
  header: { paddingHorizontal: 16, paddingBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTransparent: { backgroundColor: 'transparent' },
  logo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  ziyoText: {
    fontWeight: '900',
    fontSize: 24,
    letterSpacing: 0.5,
    color: '#22c55e',        // Sariq / Oltin rang
  },
  flixText: {
    fontWeight: '900',
    fontSize: 24,
    letterSpacing: 0.5,
    color: '#3b82f6',        // Qizil rang
    marginLeft: -3,          // Harflarni biroz yaqinlashtirish uchun (ixtiyoriy)
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBtn: { padding: 6, borderRadius: 8 },
  avatar: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: '#1f2937' },
  loginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 8,
    marginLeft: 8,
  },
  loginBtnText: {
    fontWeight: '600',
    fontSize: 14,
  },
});
