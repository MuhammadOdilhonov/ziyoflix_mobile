import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, AppState, DeviceEventEmitter } from 'react-native';
import { login, googleAuth } from '../services/apiLogin';
import { register } from '../services/apiRegister';
import { devicesAPI } from '../services/apiDevices';
import { signOutGoogle } from '../services/googleSignin';
import { SESSION_EXPIRED_EVENT } from '../services/apiService';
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
  const tokenRef = useRef<string | null>(null);
  const lastKickAlertAtRef = useRef<number>(0);

  tokenRef.current = token;

  useEffect(() => {
    (async () => {
      try {
        const storedAccess = await AsyncStorage.getItem('access');
        const storedUser = await AsyncStorage.getItem('user');
        if (storedAccess && storedUser) {
          setToken(storedAccess);
          setUser(JSON.parse(storedUser) as User);
          try {
            await devicesAPI.verifyDeviceSession({ syncActivity: true });
          } catch (error) {
            console.log('Device session check error:', error);
          }
        } else if (storedAccess && !storedUser) {
          setToken(storedAccess);
          try {
            await devicesAPI.verifyDeviceSession({ syncActivity: true });
          } catch (error) {
            console.log('Device session check error:', error);
          }
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    const expiredSub = DeviceEventEmitter.addListener(
      SESSION_EXPIRED_EVENT,
      (payload?: { kicked?: boolean; message?: string }) => {
        const wasLoggedIn = Boolean(tokenRef.current);
        setUser(null);
        setToken(null);
        if (wasLoggedIn && payload?.kicked) {
          const now = Date.now();
          if (now - lastKickAlertAtRef.current >= 4000) {
            lastKickAlertAtRef.current = now;
            Alert.alert(
              'Tizimdan chiqildi',
              payload?.message || 'Ushbu qurilma boshqa qurilma orqali tizimdan chiqarildi.',
            );
          }
        }
      },
    );
    const subscription = AppState.addEventListener('change', async (nextAppState) => {
      if (nextAppState === 'active' && token && user) {
        try {
          await devicesAPI.verifyDeviceSession({ syncActivity: true });
        } catch (error) {
          console.log('Device activity update error:', error);
        }
      }
    });
    const sessionInterval =
      token && user
        ? setInterval(() => {
            if (AppState.currentState === 'active') {
              devicesAPI.verifyDeviceSession({ syncActivity: false });
            }
          }, 5000)
        : null;
    return () => {
      expiredSub.remove();
      subscription?.remove();
      if (sessionInterval) clearInterval(sessionInterval);
    };
  }, [token, user]);

  const loginUser = async (credentials: LoginCredentials): Promise<AuthResult> => {
    try {
      setLoading(true);
      const result = await login(credentials);
      if (result.success) {
        setUser(result.user ?? null);
        setToken(result.tokens?.access ?? null);
        try {
          await devicesAPI.updateActivity(null, { forceRegister: true });
        } catch (error) {
          console.log('Device activity update error after login:', error);
        }
        return { success: true, user: result.user, message: result.message };
      }
      return { success: false, error: result.error };
    } catch (error) {
      console.warn('Login error in context:', error);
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
          await devicesAPI.updateActivity(null, { forceRegister: true });
        } catch (error) {
          console.log('Device activity update error after registration:', error);
        }
        return { success: true, user: result.user, message: result.message };
      }
      return { success: false, error: result.error };
    } catch (error) {
      console.warn('Register error in context:', error);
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
          await devicesAPI.updateActivity(null, { forceRegister: true });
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
      console.warn('Google Auth error in context:', error);
      return { success: false, error: "Noma'lum xatolik yuz berdi" };
    } finally {
      setLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    try {
      const currentToken = await AsyncStorage.getItem('access');
      if (currentToken) {
        const storedDbId = await AsyncStorage.getItem('ziyo_flix_device_db_id');
        if (storedDbId) {
          await devicesAPI.logoutDevice(storedDbId);
        }
      }
    } catch (error) {
      console.warn('Logout device cleanup error:', error);
    } finally {
      await signOutGoogle();
      const keys = await AsyncStorage.getAllKeys();
      const keep = ['alreadyLaunched', 'theme', 'theme_preference', 'ziyo_flix_device_id'];
      const toRemove = keys.filter((k) => !keep.includes(k));
      if (toRemove.length > 0) {
        await AsyncStorage.multiRemove(toRemove);
      }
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
