import React, { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ThemeColors, ThemeContextValue } from '../types';

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

const lightTheme: ThemeColors = {
  background: '#ffffff',
  cardBackground: '#f8fafc',
  cardBackgroundTransparent: 'rgba(255, 255, 255, 0.7)',
  modalBackground: '#ffffff',
  text: '#1f2937',
  secondaryText: '#6b7280',
  placeholderText: '#9ca3af',
  border: '#e5e7eb',
  cardBorder: '#d1d5db',
  primary: '#10b981',
  primaryText: '#ffffff',
  secondary: '#f3f4f6',
  success: '#22c55e',
  error: '#ef4444',
  warning: '#f59e0b',
  inputBackground: '#f9fafb',
  inputBorder: '#d1d5db',
  inputText: '#1f2937',
  tabBarBackground: '#ffffff',
  tabBarBorder: '#e5e7eb',
  activeTab: '#10b981',
  inactiveTab: '#6b7280',
  headerBackground: '#ffffff',
  headerText: '#1f2937',
  overlay: 'rgba(0, 0, 0, 0.5)',
  shadow: 'rgba(0, 0, 0, 0.1)',
};

const darkTheme: ThemeColors = {
  background: '#0b1220',
  cardBackground: '#0f172a',
  cardBackgroundTransparent: 'rgba(0, 0, 0, 0.7)',
  modalBackground: '#111827',
  text: '#e2e8f0',
  secondaryText: '#94a3b8',
  placeholderText: '#64748b',
  border: '#1f2937',
  cardBorder: '#374151',
  primary: '#06b6d4',
  primaryText: '#ffffff',
  secondary: '#1f2937',
  success: '#22c55e',
  error: '#ef4444',
  warning: '#f59e0b',
  inputBackground: '#0f172a',
  inputBorder: '#1f2937',
  inputText: '#e2e8f0',
  tabBarBackground: '#0b1220',
  tabBarBorder: '#1f2937',
  activeTab: '#06b6d4',
  inactiveTab: '#64748b',
  headerBackground: '#0b1220',
  headerText: '#e2e8f0',
  overlay: 'rgba(0, 0, 0, 0.7)',
  shadow: 'rgba(0, 0, 0, 0.3)',
};

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [isDarkMode, setIsDarkMode] = useState(true); // standart — dark
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadTheme = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem('theme');
        if (savedTheme !== null) {
          setIsDarkMode(savedTheme === 'dark');
        }
      } catch (error) {
        console.error('Error loading theme:', error);
      } finally {
        setLoading(false);
      }
    };
    loadTheme();
  }, []);

  const toggleTheme = async (): Promise<void> => {
    try {
      const newTheme = !isDarkMode;
      setIsDarkMode(newTheme);
      await AsyncStorage.setItem('theme', newTheme ? 'dark' : 'light');
    } catch (error) {
      console.error('Error saving theme:', error);
    }
  };

  const theme = isDarkMode ? darkTheme : lightTheme;

  const value: ThemeContextValue = { theme, isDarkMode, toggleTheme, loading };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};
