import React, { useMemo, useState } from 'react';
import { Image as RNImage, StyleSheet, View, type ImageStyle, type StyleProp } from 'react-native';
import { Image as ExpoImage, type ImageContentFit } from 'expo-image';
import { BaseUrlReels } from '../../services/apiService';

/**
 * Normalizes backend media URLs so local development devices reach the active
 * host IP cleanly even if serializers emitted 127.0.0.1 / localhost / stale LAN IPs.
 */
export function resolveSafeMediaUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  const s = String(url).trim();
  if (!s) return undefined;

  if (s.startsWith('http://') || s.startsWith('https://')) {
    const mediaIdx = s.indexOf('/media/');
    if (
      mediaIdx !== -1 &&
      (s.startsWith('http://127.0.0.1') ||
        s.startsWith('http://localhost') ||
        s.startsWith('http://10.0.2.2') ||
        s.startsWith('http://192.168.') ||
        s.startsWith('http://172.'))
    ) {
      return `${BaseUrlReels}${s.slice(mediaIdx)}`;
    }
    return s;
  }

  return `${BaseUrlReels}${s.startsWith('/') ? '' : '/'}${s}`;
}

export default function SmartMediaImage({
  uri,
  width,
  height,
  borderRadius = 0,
  contentFit = 'cover',
  style,
}: {
  uri?: string | null;
  width: number;
  height: number;
  borderRadius?: number;
  contentFit?: ImageContentFit;
  style?: StyleProp<ImageStyle>;
}) {
  const [failed, setFailed] = useState(false);
  const resolved = useMemo(() => resolveSafeMediaUrl(uri), [uri]);
  const isGif = Boolean(resolved && resolved.toLowerCase().split('?')[0].endsWith('.gif'));

  if (!resolved) return null;

  const boxStyle: ImageStyle = {
    width,
    height,
    borderRadius,
  };

  if (failed) {
    return (
      <RNImage
        source={{ uri: resolved }}
        style={[boxStyle, style]}
        resizeMode={contentFit === 'contain' ? 'contain' : 'cover'}
      />
    );
  }

  return (
    <View style={[styles.wrap, boxStyle]}>
      <ExpoImage
        key={`${resolved}-${width}x${height}`}
        source={{ uri: resolved, isAnimated: isGif }}
        style={[boxStyle, style]}
        contentFit={contentFit}
        transition={0}
        autoplay
        allowDownscaling={false}
        decodeFormat="argb"
        cachePolicy="memory-disk"
        onError={() => setFailed(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: 'hidden',
  },
});
