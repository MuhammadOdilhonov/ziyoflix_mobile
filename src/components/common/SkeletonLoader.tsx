// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

const SkeletonLoader = ({ width, height, borderRadius = 8, style }) => {
  const animatedValue = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(animatedValue, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: false,
        }),
        Animated.timing(animatedValue, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: false,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, []);

  const opacity = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: '#1f2937',
          opacity,
        },
        style,
      ]}
    />
  );
};

// Banner Skeleton
export const BannerSkeleton = ({ width }) => (
  <View style={[styles.bannerSkeleton, { width: width - 32, marginHorizontal: 16 }]}>
    <SkeletonLoader width="100%" height={220} borderRadius={16} />
  </View>
);

// Movie Card Skeleton
export const MovieCardSkeleton = () => (
  <View style={styles.movieCardSkeleton}>
    <SkeletonLoader width={280} height={420} borderRadius={16} />
  </View>
);

// Channel Card Skeleton
export const ChannelCardSkeleton = () => (
  <View style={styles.channelCardSkeleton}>
    <SkeletonLoader width={300} height={400} borderRadius={16} />
  </View>
);

// Tutorial Card Skeleton
export const TutorialCardSkeleton = () => (
  <View style={styles.tutorialCardSkeleton}>
    <SkeletonLoader width={280} height={360} borderRadius={16} />
  </View>
);

const styles = StyleSheet.create({
  bannerSkeleton: {
    marginBottom: 12,
  },
  movieCardSkeleton: {
    marginRight: 16,
  },
  channelCardSkeleton: {
    marginRight: 16,
  },
  tutorialCardSkeleton: {
    marginRight: 16,
  },
});

export default SkeletonLoader;
