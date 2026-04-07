import React, { useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { ThemeProvider } from './src/context/ThemeContext';
import RootNavigation from './src/navigation';
import NetworkStatusBar from './src/components/NetworkStatusBar';
import Snow from './src/components/common/Snow';

export default function App() {
  const navigationRef = useRef();
  const [currentRoute, setCurrentRoute] = useState('');

  const onNavigationStateChange = () => {
    const route = navigationRef.current?.getCurrentRoute();
    setCurrentRoute(route?.name || '');
  };

  // Hide snow on Reels, ReelsViewer and VideoPlayer screens
  const shouldShowSnow = currentRoute !== 'Reels' && currentRoute !== 'ReelsViewer' && currentRoute !== 'VideoPlayer';

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <View style={styles.container}>
            <StatusBar style="light" />
            <NetworkStatusBar />
            <RootNavigation
              navigationRef={navigationRef}
              onStateChange={onNavigationStateChange}
            />
            {shouldShowSnow && <Snow />}
          </View>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0b1220' },
});
