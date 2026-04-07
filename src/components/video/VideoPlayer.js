import React, { useRef, useState } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { Video } from 'expo-av';

export default function VideoPlayer({ source, shouldPlay = true, useNativeControls = true, resizeMode = 'contain', style }) {
  const videoRef = useRef(null);
  const [loading, setLoading] = useState(true);

  return (
    <View style={[styles.container, style]}>
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator color="#0ea5e9" />
        </View>
      )}
      <Video
        ref={videoRef}
        source={{ uri: source }}
        style={StyleSheet.absoluteFill}
        useNativeControls={useNativeControls}
        resizeMode={resizeMode}
        shouldPlay={shouldPlay}
        onLoadStart={() => setLoading(true)}
        onReadyForDisplay={() => setLoading(false)}
        onError={(e) => console.warn('Video error', e)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#0f172a', borderRadius: 12, overflow: 'hidden' },
  loadingOverlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
});
