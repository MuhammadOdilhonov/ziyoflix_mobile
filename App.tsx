import React, { useRef, useState, useEffect } from 'react';
import { View, StyleSheet, StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import type { NavigationContainerRef } from '@react-navigation/native';
import { AuthProvider } from './src/context/AuthContext';
import { ThemeProvider } from './src/context/ThemeContext';
import { LanguageProvider } from './src/context/LanguageContext';
import RootNavigation from './src/navigation';
import NetworkStatusBar from './src/components/NetworkStatusBar';
import NotificationBanner from './src/components/common/NotificationBanner';
import Snow from './src/components/common/Snow';
import { configureGoogleSignin } from './src/services/googleSignin';
import type { RootStackParamList } from './src/types';

export default function App() {
  const navigationRef = useRef<NavigationContainerRef<RootStackParamList> | null>(null);
  const [currentRoute, setCurrentRoute] = useState('');

  useEffect(() => {
    // Google Sign-In'ni ilova ochilganda bir marta sozlaymiz
    configureGoogleSignin();
  }, []);

  const onNavigationStateChange = () => {
    const route = navigationRef.current?.getCurrentRoute();
    setCurrentRoute(route?.name ?? '');
  };

  // Reels, ReelsViewer va VideoPlayer ekranlarida qor ko'rinmasin
  const shouldShowSnow =
    currentRoute !== 'Reels' &&
    currentRoute !== 'ReelsViewer' &&
    currentRoute !== 'VideoPlayer';

  return (
    <GestureHandlerRootView style={styles.container}>
      <SafeAreaProvider>
        <ThemeProvider>
          <LanguageProvider>
            <AuthProvider>
              <View style={styles.container}>
                <StatusBar barStyle="light-content" />
                <NetworkStatusBar />
                <RootNavigation
                  navigationRef={navigationRef}
                  onStateChange={onNavigationStateChange}
                />
                <NotificationBanner navigationRef={navigationRef} />
                {shouldShowSnow && <Snow />}
              </View>
            </AuthProvider>
          </LanguageProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0b1220' },
});
