import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { login, googleAuth } from '../services/apiLogin';
import { register } from '../services/apiRegister';
import { devicesAPI } from '../services/apiDevices';
import { AppState } from 'react-native';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [colorScheme, setColorScheme] = useState('dark'); // default dark

  useEffect(() => {
    (async () => {
      try {
        // Align with apiService which uses 'access' for the bearer token
        const storedAccess = await AsyncStorage.getItem('access');
        const storedUser = await AsyncStorage.getItem('user');
        if (storedAccess && storedUser) {
          setToken(storedAccess);
          setUser(JSON.parse(storedUser));
          // Update device activity after loading user
          try {
            await devicesAPI.updateActivity();
            console.log('Device activity updated on app start');
          } catch (error) {
            console.log('Device activity update error:', error);
          }
        } else if (storedAccess && !storedUser) {
          // Token bor, lekin user yo'q bo'lsa ham autentifikatsiya true bo'lsin
          setToken(storedAccess);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Track device activity when app state changes
  useEffect(() => {
    const subscription = AppState.addEventListener('change', async (nextAppState) => {
      if (nextAppState === 'active' && token && user) {
        try {
          await devicesAPI.updateActivity();
          console.log('Device activity updated on app resume');
        } catch (error) {
          console.log('Device activity update error:', error);
        }
      }
    });

    return () => {
      subscription?.remove();
    };
  }, [token, user]);

  const loginUser = async (credentials) => {
    try {
      setLoading(true);
      const result = await login(credentials);

      if (result.success) {
        setUser(result.user);
        setToken(result.tokens.access);
        // Update device activity after successful login
        try {
          await devicesAPI.updateActivity();
          console.log('Device activity updated after login');
        } catch (error) {
          console.log('Device activity update error after login:', error);
        }
        // Tokens are already stored in the login function
        return { success: true, user: result.user, message: result.message };
      } else {
        return { success: false, error: result.error };
      }
    } catch (error) {
      console.error('Login error in context:', error);
      return { success: false, error: 'Noma\'lum xatolik yuz berdi' };
    } finally {
      setLoading(false);
    }
  };

  const registerUser = async (userData) => {
    try {
      setLoading(true);
      const result = await register(userData);

      if (result.success) {
        setUser(result.user);
        setToken(result.tokens.access);
        // Update device activity after successful registration
        try {
          await devicesAPI.updateActivity();
          console.log('Device activity updated after registration');
        } catch (error) {
          console.log('Device activity update error after registration:', error);
        }
        // Tokens are already stored in the register function
        return { success: true, user: result.user, message: result.message };
      } else {
        return { success: false, error: result.error };
      }
    } catch (error) {
      console.error('Register error in context:', error);
      return { success: false, error: 'Noma\'lum xatolik yuz berdi' };
    } finally {
      setLoading(false);
    }
  };

  const googleAuthUser = async (googleToken) => {
    try {
      setLoading(true);
      const result = await googleAuth(googleToken);

      if (result.success) {
        setUser(result.user);
        setToken(result.tokens.access);
        try {
          await devicesAPI.updateActivity();
        } catch (error) {
          console.log('Device activity update error after google auth:', error);
        }
        return { success: true, user: result.user, message: result.message, created: result.created };
      } else {
        return { success: false, error: result.error };
      }
    } catch (error) {
      console.error('Google Auth error in context:', error);
      return { success: false, error: 'Noma\'lum xatolik yuz berdi' };
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      // Step 1: Get all devices from API
      const devicesRes = await devicesAPI.getAllDevices();

      if (devicesRes.success && devicesRes.data?.results) {
        // Step 2: Get saved device from AsyncStorage
        const savedDeviceStr = await AsyncStorage.getItem('ziyo_device_info');
        const savedDevice = savedDeviceStr ? JSON.parse(savedDeviceStr) : null;

        if (savedDevice) {
          // Step 3: Find matching device in API results
          const matchingDevice = devicesRes.data.results.find(d =>
            d.device_name === savedDevice.device_name || d.id === savedDevice.id
          );

          if (matchingDevice) {
            console.log('Logging out from device:', matchingDevice.id, matchingDevice.device_name);

            // Step 4: Logout from backend
            await devicesAPI.logoutDevice(matchingDevice.id);
          }
        }
      }

      // Step 5: Clear AsyncStorage (except theme/dark mode)
      const isDarkMode = await AsyncStorage.getItem('isDarkMode');
      await AsyncStorage.clear();
      if (isDarkMode !== null) {
        await AsyncStorage.setItem('isDarkMode', isDarkMode);
      }

      // Step 6: Reset state
      setUser(null);
      setToken(null);
    } catch (error) {
      console.error('Logout error:', error);
      // Even if logout fails, clear local data
      const isDarkMode = await AsyncStorage.getItem('isDarkMode');
      await AsyncStorage.clear();
      if (isDarkMode !== null) {
        await AsyncStorage.setItem('isDarkMode', isDarkMode);
      }
      setUser(null);
      setToken(null);
    }
  };

  const value = useMemo(() => ({
    user,
    token,
    isAuthenticated: !!token,
    loading,
    colorScheme,
    setColorScheme,
    login: loginUser,
    register: registerUser,
    googleAuth: googleAuthUser,
    logout,
  }), [user, token, loading, colorScheme]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
