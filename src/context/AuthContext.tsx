import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { login, googleAuth } from '../services/apiLogin';
import { register } from '../services/apiRegister';
import { devicesAPI } from '../services/apiDevices';
import { signOutGoogle } from '../services/googleSignin';
import type {
  AuthContextValue,
  AuthResult,
  LoginCredentials,
  RegisterPayload,
  User,
} from '../types';

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [colorScheme, setColorScheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    (async () => {
      try {
        const storedAccess = await AsyncStorage.getItem('access');
        const storedUser = await AsyncStorage.getItem('user');
        if (storedAccess && storedUser) {
          setToken(storedAccess);
          setUser(JSON.parse(storedUser) as User);
          try {
            await devicesAPI.updateActivity();
          } catch (error) {
            console.log('Device activity update error:', error);
          }
        } else if (storedAccess && !storedUser) {
          setToken(storedAccess);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', async (nextAppState) => {
      if (nextAppState === 'active' && token && user) {
        try {
          await devicesAPI.updateActivity();
        } catch (error) {
          console.log('Device activity update error:', error);
        }
      }
    });
    return () => subscription?.remove();
  }, [token, user]);

  const loginUser = async (credentials: LoginCredentials): Promise<AuthResult> => {
    try {
      setLoading(true);
      const result = await login(credentials);
      if (result.success) {
        setUser(result.user ?? null);
        setToken(result.tokens?.access ?? null);
        try {
          await devicesAPI.updateActivity();
        } catch (error) {
          console.log('Device activity update error after login:', error);
        }
        return { success: true, user: result.user, message: result.message };
      }
      return { success: false, error: result.error };
    } catch (error) {
      console.error('Login error in context:', error);
      return { success: false, error: "Noma'lum xatolik yuz berdi" };
    } finally {
      setLoading(false);
    }
  };

  const registerUser = async (userData: RegisterPayload): Promise<AuthResult> => {
    try {
      setLoading(true);
      const result: AuthResult = await register(userData);
      if (result.success) {
        setUser(result.user ?? null);
        setToken(result.tokens?.access ?? null);
        try {
          await devicesAPI.updateActivity();
        } catch (error) {
          console.log('Device activity update error after registration:', error);
        }
        return { success: true, user: result.user, message: result.message };
      }
      return { success: false, error: result.error };
    } catch (error) {
      console.error('Register error in context:', error);
      return { success: false, error: "Noma'lum xatolik yuz berdi" };
    } finally {
      setLoading(false);
    }
  };

  const googleAuthUser = async (googleToken: string): Promise<AuthResult> => {
    try {
      setLoading(true);
      const result = await googleAuth(googleToken);
      if (result.success) {
        setUser(result.user ?? null);
        setToken(result.tokens?.access ?? null);
        try {
          await devicesAPI.updateActivity();
        } catch (error) {
          console.log('Device activity update error after google auth:', error);
        }
        return {
          success: true,
          user: result.user,
          message: result.message,
          created: result.created,
        };
      }
      return { success: false, error: result.error };
    } catch (error) {
      console.error('Google Auth error in context:', error);
      return { success: false, error: "Noma'lum xatolik yuz berdi" };
    } finally {
      setLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    try {
      const devicesRes = await devicesAPI.getAllDevices();
      if (devicesRes.success && devicesRes.data?.results) {
        const savedDeviceStr = await AsyncStorage.getItem('ziyo_device_info');
        const savedDevice = savedDeviceStr ? JSON.parse(savedDeviceStr) : null;
        if (savedDevice) {
          const matchingDevice = devicesRes.data.results.find(
            (d: { device_name?: string; id?: number | string }) =>
              d.device_name === savedDevice.device_name || d.id === savedDevice.id,
          );
          if (matchingDevice) {
            await devicesAPI.logoutDevice(matchingDevice.id);
          }
        }
      }
      await signOutGoogle();
      const isDarkMode = await AsyncStorage.getItem('isDarkMode');
      await AsyncStorage.clear();
      if (isDarkMode !== null) await AsyncStorage.setItem('isDarkMode', isDarkMode);
      setUser(null);
      setToken(null);
    } catch (error) {
      console.error('Logout error:', error);
      await signOutGoogle();
      const isDarkMode = await AsyncStorage.getItem('isDarkMode');
      await AsyncStorage.clear();
      if (isDarkMode !== null) await AsyncStorage.setItem('isDarkMode', isDarkMode);
      setUser(null);
      setToken(null);
    }
  };

  const value = useMemo<AuthContextValue>(
    () => ({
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
    }),
    [user, token, loading, colorScheme],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
