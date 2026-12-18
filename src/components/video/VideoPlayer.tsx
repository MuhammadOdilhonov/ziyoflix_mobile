import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { VideoView, useVideoPlayer, type VideoContentFit } from 'expo-video';

type ResizeMode = 'none' | 'contain' | 'cover' | 'stretch';

interface VideoPlayerProps {
  source: string;
  shouldPlay?: boolean;
  useNativeControls?: boolean;
  resizeMode?: ResizeMode;
  style?: StyleProp<ViewStyle>;
}

function mapContentFit(resizeMode: ResizeMode): VideoContentFit {
  if (resizeMode === 'cover') return 'cover';
  if (resizeMode === 'stretch') return 'fill';
  return 'contain';
}

export default function VideoPlayer({
  source,
  shouldPlay = true,
  useNativeControls = true,
  resizeMode = 'contain',
  style,
}: VideoPlayerProps) {
  const [loading, setLoading] = useState(true);

  const player = useVideoPlayer(source, (p) => {
    if (shouldPlay) p.play();
  });

  useEffect(() => {
    if (shouldPlay) player.play();
    else player.pause();
  }, [player, shouldPlay]);

  useEffect(() => {
    const sub = player.addListener('statusChange', ({ status }) => {
      if (status === 'readyToPlay') setLoading(false);
      else if (status === 'loading') setLoading(true);
      else if (status === 'error') {
        setLoading(false);
        console.warn('Video error');
      }
    });
    return () => sub.remove();
  }, [player]);

  return (
    <View style={[styles.container, style]}>
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator color="#0ea5e9" />
        </View>
      )}
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        nativeControls={useNativeControls}
        contentFit={mapContentFit(resizeMode)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#0f172a', borderRadius: 12, overflow: 'hidden' },
  loadingOverlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
});
