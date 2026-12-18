import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { VideoView, useVideoPlayer, type VideoContentFit, type VideoSource } from 'expo-video';
import { BaseUrlReels } from '../../services/apiService';

export interface VideoRef {
  seek: (seconds: number) => void;
}

export interface CompatVideoProps {
  source?: string | { uri?: string; headers?: Record<string, string> };
  style?: StyleProp<ViewStyle>;
  resizeMode?: 'none' | 'contain' | 'cover' | 'stretch';
  paused?: boolean;
  muted?: boolean;
  repeat?: boolean;
  rate?: number;
  controls?: boolean;
  onLoadStart?: () => void;
  onLoad?: (data: { duration: number; naturalSize?: { width: number; height: number } }) => void;
  onReadyForDisplay?: () => void;
  onProgress?: (data: { currentTime: number; playableDuration?: number; seekableDuration?: number }) => void;
  onBuffer?: (data: { isBuffering: boolean }) => void;
  onEnd?: () => void;
  onError?: (err: unknown) => void;
}

function mapContentFit(resizeMode?: string): VideoContentFit {
  if (resizeMode === 'cover') return 'cover';
  if (resizeMode === 'stretch') return 'fill';
  return 'contain';
}

export function normalizeMediaUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const s = String(raw).trim();
  if (!s) return null;

  if (!s.startsWith('http://') && !s.startsWith('https://')) {
    return s.startsWith('/') ? `${BaseUrlReels}${s}` : `${BaseUrlReels}/${s}`;
  }

  // Rewrite localhost / 127.0.0.1 / testserver (or old port 8000 on local IP) to BaseUrlReels
  const match = s.match(/^https?:\/\/([^/]+)(\/.*)?$/i);
  if (match) {
    const hostPort = match[1].toLowerCase();
    const path = match[2] || '';
    if (
      hostPort.startsWith('127.0.0.1') ||
      hostPort.startsWith('localhost') ||
      hostPort.startsWith('testserver') ||
      hostPort.startsWith('10.0.2.2') ||
      hostPort.endsWith(':8000')
    ) {
      return `${BaseUrlReels}${path}`;
    }
  }
  return s;
}

function isLocalBackendUrl(uri: string): boolean {
  return (
    uri.startsWith(BaseUrlReels) ||
    uri.includes('://127.0.0.1') ||
    uri.includes('://192.168.') ||
    uri.includes('://10.') ||
    uri.includes('://localhost')
  );
}

const CompatVideo = forwardRef<VideoRef, CompatVideoProps>(function CompatVideo(
  {
    source,
    style,
    resizeMode = 'contain',
    paused = false,
    muted = false,
    repeat = false,
    rate = 1,
    controls = false,
    onLoadStart,
    onLoad,
    onReadyForDisplay,
    onProgress,
    onBuffer,
    onEnd,
    onError,
  },
  ref,
) {
  const rawUri = typeof source === 'string' ? source : source?.uri;
  const resolvedUri = normalizeMediaUrl(rawUri);
  const rawHeaders = typeof source === 'object' && source ? source.headers : undefined;
  const headersJson = rawHeaders ? JSON.stringify(rawHeaders) : '';

  const callbacksRef = useRef({
    onLoadStart,
    onLoad,
    onReadyForDisplay,
    onProgress,
    onBuffer,
    onEnd,
    onError,
  });
  callbacksRef.current = {
    onLoadStart,
    onLoad,
    onReadyForDisplay,
    onProgress,
    onBuffer,
    onEnd,
    onError,
  };

  const videoSource: VideoSource = useMemo(() => {
    if (!resolvedUri) return null;
    const isHls = resolvedUri.includes('.m3u8');
    const parsedHeaders = headersJson ? (JSON.parse(headersJson) as Record<string, string>) : undefined;
    const attachHeaders = parsedHeaders && !isLocalBackendUrl(resolvedUri) ? parsedHeaders : undefined;

    return {
      uri: resolvedUri,
      ...(isHls ? { contentType: 'hls' as const } : {}),
      ...(attachHeaders ? { headers: attachHeaders } : {}),
    };
  }, [resolvedUri, headersJson]);

  const player = useVideoPlayer(videoSource, (p) => {
    p.loop = Boolean(repeat);
    p.muted = Boolean(muted);
    p.playbackRate = rate || 1;
    p.timeUpdateEventInterval = 0.25;
    if (!paused) p.play();
  });

  useImperativeHandle(
    ref,
    () => ({
      seek: (seconds: number) => {
        try {
          player.currentTime = Math.max(0, seconds);
        } catch {
          // ignore
        }
      },
    }),
    [player],
  );

  useEffect(() => {
    player.loop = Boolean(repeat);
  }, [player, repeat]);

  useEffect(() => {
    player.muted = Boolean(muted);
  }, [player, muted]);

  useEffect(() => {
    player.playbackRate = rate || 1;
  }, [player, rate]);

  useEffect(() => {
    if (paused) player.pause();
    else player.play();
  }, [player, paused]);

  useEffect(() => {
    const subs = [
      player.addListener('statusChange', ({ status, error }) => {
        const cb = callbacksRef.current;
        if (status === 'loading') {
          cb.onLoadStart?.();
          cb.onBuffer?.({ isBuffering: true });
        } else if (status === 'readyToPlay') {
          cb.onBuffer?.({ isBuffering: false });
          cb.onLoad?.({ duration: player.duration || 0 });
          cb.onReadyForDisplay?.();
        } else if (status === 'error') {
          cb.onBuffer?.({ isBuffering: false });
          cb.onError?.(error || new Error('Video playback error'));
        }
      }),
      player.addListener('timeUpdate', ({ currentTime, bufferedPosition }) => {
        callbacksRef.current.onProgress?.({
          currentTime: currentTime || 0,
          playableDuration: bufferedPosition || 0,
          seekableDuration: player.duration || 0,
        });
      }),
      player.addListener('playToEnd', () => {
        callbacksRef.current.onEnd?.();
      }),
    ];
    return () => {
      subs.forEach((s) => s.remove());
    };
  }, [player]);

  return (
    <VideoView
      player={player}
      style={style || StyleSheet.absoluteFill}
      nativeControls={Boolean(controls)}
      contentFit={mapContentFit(resizeMode)}
      surfaceType="textureView"
    />
  );
});

export default CompatVideo;
