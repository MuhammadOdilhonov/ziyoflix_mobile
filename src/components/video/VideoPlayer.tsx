import React, { useRef, useState } from 'react';
import { View, ActivityIndicator, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Video, { type VideoRef } from 'react-native-video';

type ResizeMode = 'none' | 'contain' | 'cover' | 'stretch';

interface VideoPlayerProps {
  source: string;
  shouldPlay?: boolean;
  useNativeControls?: boolean;
  resizeMode?: ResizeMode;
  style?: StyleProp<ViewStyle>;
}

export default function VideoPlayer({
  source,
  shouldPlay = true,
  useNativeControls = true,
  resizeMode = 'contain',
  style,
}: VideoPlayerProps) {
  const videoRef = useRef<VideoRef>(null);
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
        controls={useNativeControls}
        resizeMode={resizeMode}
        paused={!shouldPlay}
        onLoadStart={() => setLoading(true)}
        onLoad={() => setLoading(false)}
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
