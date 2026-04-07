import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ThemeContext = createContext();

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

// Light Theme Colors
const lightTheme = {
  // Background colors
  background: '#ffffff',
  cardBackground: '#f8fafc',
  cardBackgroundTransparent: 'rgba(255, 255, 255, 0.7)',
  modalBackground: '#ffffff',

  // Text colors
  text: '#1f2937',
  secondaryText: '#6b7280',
  placeholderText: '#9ca3af',

  // Border colors
  border: '#e5e7eb',
  cardBorder: '#d1d5db',

  // Button colors
  primary: '#10b981',
  primaryText: '#ffffff',
  secondary: '#f3f4f6',
  secondaryText: '#374151',

  // Status colors
  success: '#22c55e',
  error: '#ef4444',
  warning: '#f59e0b',

  // Input colors
  inputBackground: '#f9fafb',
  inputBorder: '#d1d5db',
  inputText: '#1f2937',

  // Navigation
  tabBarBackground: '#ffffff',
  tabBarBorder: '#e5e7eb',
  activeTab: '#10b981',
  inactiveTab: '#6b7280',

  // Header
  headerBackground: '#ffffff',
  headerText: '#1f2937',

  // Special
  overlay: 'rgba(0, 0, 0, 0.5)',
  shadow: 'rgba(0, 0, 0, 0.1)',
};

// Dark Theme Colors
const darkTheme = {
  // Background colors
  background: '#0b1220',
  cardBackground: '#0f172a',
  cardBackgroundTransparent: 'rgba(0, 0, 0, 0.7)',
  modalBackground: '#111827',

  // Text colors
  text: '#e2e8f0',
  secondaryText: '#94a3b8',
  placeholderText: '#64748b',

  // Border colors
  border: '#1f2937',
  cardBorder: '#374151',

  // Button colors
  primary: '#06b6d4',
  primaryText: '#ffffff',
  secondary: '#1f2937',
  secondaryText: '#e2e8f0',

  // Status colors
  success: '#22c55e',
  error: '#ef4444',
  warning: '#f59e0b',

  // Input colors
  inputBackground: '#0f172a',
  inputBorder: '#1f2937',
  inputText: '#e2e8f0',

  // Navigation
  tabBarBackground: '#0b1220',
  tabBarBorder: '#1f2937',
  activeTab: '#06b6d4',
  inactiveTab: '#64748b',

  // Header
  headerBackground: '#0b1220',
  headerText: '#e2e8f0',

  // Special
  overlay: 'rgba(0, 0, 0, 0.7)',
  shadow: 'rgba(0, 0, 0, 0.3)',
};

export const ThemeProvider = ({ children }) => {
  const [isDarkMode, setIsDarkMode] = useState(true); // Default to dark
  const [loading, setLoading] = useState(true);

  // Load theme preference from storage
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

  // Save theme preference to storage
  const toggleTheme = async () => {
    try {
      const newTheme = !isDarkMode;
      setIsDarkMode(newTheme);
      await AsyncStorage.setItem('theme', newTheme ? 'dark' : 'light');
    } catch (error) {
      console.error('Error saving theme:', error);
    }
  };

  const theme = isDarkMode ? darkTheme : lightTheme;

  const value = {
    theme,
    isDarkMode,
    toggleTheme,
    loading,
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};
