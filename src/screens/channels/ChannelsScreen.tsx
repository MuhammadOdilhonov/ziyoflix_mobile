// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  SafeAreaView,
  ImageBackground,
  Dimensions,
  ActivityIndicator,
  RefreshControl
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Feather from 'react-native-vector-icons/Feather';
import { useNavigation } from '@react-navigation/native';
import { getChannels, subscribeChannel, unsubscribeChannel } from '../../services/apiChannels';
import { useTheme } from '../../context/ThemeContext';
import { checkLogin } from '../../utils/authUtils';

const { width } = Dimensions.get('window');

export default function ChannelsScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const loadData = async (isRefresh = false) => {
    try {
      if (!isRefresh) setLoading(true);
      else setRefreshing(true);
      const res = await getChannels();
      setItems(res.results || []);
    } catch (error) {
      console.error('Error loading channels:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Separate component to handle subscription state for each card
  const ChannelCard = ({ item, theme, navigation }) => {
    const initialSubscribed = item.is_subscribed || item.is_subscripted || false;
    const [isSubscribed, setIsSubscribed] = useState(initialSubscribed);
    const [subscribing, setSubscribing] = useState(false);

    const handleSubscribe = async () => {
      const isLogged = await checkLogin(navigation);
      if (!isLogged) return;
      if (subscribing) return;
      setSubscribing(true);
      try {
        if (isSubscribed) {
          await unsubscribeChannel(item.slug);
          setIsSubscribed(false);
        } else {
          await subscribeChannel(item.slug);
          setIsSubscribed(true);
        }
      } catch (error) {
        console.error('Subscription action failed:', error);
      } finally {
        setSubscribing(false);
      }
    };

    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => navigation.navigate('ChannelProfile', { channel: item })}
        style={styles.cardWrapper}
      >
        {/* Banner */}
        <ImageBackground
          source={{ uri: item.banner || item.avatar }}
          style={styles.banner}
          imageStyle={{ borderTopLeftRadius: 16, borderTopRightRadius: 16 }}
        >
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.8)']}
            style={styles.bannerGradient}
          />
          {/* Badge */}
          {item.badge && (
            <View style={styles.badgeContainer}>
              <Text style={styles.badgeText}>{item.badge}</Text>
            </View>
          )}
        </ImageBackground>

        {/* Avatar overlap */}
        <View style={styles.avatarOverlapContainer}>
          <View style={[styles.avatarWrapper, { backgroundColor: theme.background }]}>
            <Image source={{ uri: item.avatar }} style={styles.avatar} />
            {item.verified && (
              <View style={styles.verifiedBadge}>
                <Feather name="check" size={12} color="#fff" />
              </View>
            )}
          </View>
        </View>

        {/* Content */}
        <View style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
          {/* Title */}
          <Text style={[styles.title, { color: '#22c55e' }]} numberOfLines={1}>
            {item.title}
          </Text>

          {/* Slug */}
          <Text style={[styles.slug, { color: theme.secondaryText }]} numberOfLines={1}>
            @{item.slug}
          </Text>

          {/* Description */}
          <Text style={[styles.description, { color: theme.secondaryText }]} numberOfLines={2}>
            {item.description}
          </Text>

          {/* Stats Row */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.text }]}>
                {item.subscriber_count ? (item.subscriber_count / 1000).toFixed(1) : 0}K
              </Text>
              <Text style={[styles.statLabel, { color: theme.secondaryText }]}>obunachi</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.text }]}>
                {item.videos_count || 0}
              </Text>
              <Text style={[styles.statLabel, { color: theme.secondaryText }]}>video</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.text }]}>
                {item.rating_avg || 0.0}
              </Text>
              <Text style={[styles.statLabel, { color: theme.secondaryText }]}>reyting</Text>
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionsContainer}>
            <TouchableOpacity
              style={[
                styles.primaryBtn,
                { backgroundColor: isSubscribed ? theme.border : '#22c55e' }
              ]}
              onPress={handleSubscribe}
            >
              {subscribing ? (
                <ActivityIndicator size="small" color={isSubscribed ? theme.text : '#fff'} />
              ) : (
                <>
                  <Feather name={isSubscribed ? "check" : "user-plus"} size={16} color={isSubscribed ? theme.text : "#fff"} />
                  <Text style={[styles.primaryBtnText, isSubscribed && { color: theme.text }]}>
                    {isSubscribed ? 'Obunadasiz' : "Obuna bo'lish"}
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.iconBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
              onPress={() => navigation.navigate('ChannelProfile', { channel: item })}
            >
              <Feather name="arrow-right" size={16} color={theme.primary} />
            </TouchableOpacity>

            <TouchableOpacity style={[styles.iconBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
              <Feather name="share-2" size={16} color={theme.primary} />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: '#22c55e' }]}>Kanallar</Text>
        <Text style={[styles.headerSubtitle, { color: theme.secondaryText }]}>
          Eng yaxshi o'qituvchilardan video darslarni ko'ring
        </Text>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <Image source={require('../../../assets/loading.gif')} style={styles.loadingGif} resizeMode="contain" />
          <Text style={[styles.loadingText, { color: theme.secondaryText }]}>Kanallar yuklanmoqda...</Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => <ChannelCard item={item} theme={theme} navigation={navigation} />}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadData(true)}
              tintColor={theme.primary}
              colors={[theme.primary]}
            />
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0b1220',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#22c55e',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#94a3b8',
    fontWeight: '500',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 20,
  },
  cardWrapper: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  banner: {
    width: '100%',
    height: 140,
    marginBottom: -45,
    justifyContent: 'flex-end',
  },
  bannerGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  badgeContainer: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(139, 92, 246, 0.9)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  badgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  avatarOverlapContainer: {
    alignItems: 'center',
    marginTop: -30,
    marginBottom: 12,
    zIndex: 10,
  },
  avatarWrapper: {
    position: 'relative',
    padding: 3,
    borderRadius: 50,
    backgroundColor: '#0b1220',
  },
  avatar: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 3,
    borderColor: '#22c55e',
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#22c55e',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#0b1220',
  },
  card: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1f2937',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginTop: -20,
  },
  title: {
    fontSize: 18,
    fontWeight: '900',
    color: '#22c55e',
    marginBottom: 4,
    textAlign: 'center',
  },
  slug: {
    fontSize: 12,
    color: '#94a3b8',
    textAlign: 'center',
    marginBottom: 8,
    fontWeight: '500',
  },
  description: {
    fontSize: 12,
    color: '#cbd5e1',
    textAlign: 'center',
    marginBottom: 14,
    lineHeight: 18,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 12,
    marginBottom: 14,
    backgroundColor: 'rgba(59, 130, 246, 0.08)',
    borderRadius: 12,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '900',
    color: '#e5e7eb',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '600',
  },
  statDivider: {
    width: 1,
    height: 20,
    backgroundColor: 'rgba(148, 163, 184, 0.2)',
  },
  actionsContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#22c55e',
    paddingVertical: 12,
    borderRadius: 12,
  },
  primaryBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#1f2937',
    borderWidth: 1,
    borderColor: '#2d3748',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 100,
  },
  loadingGif: { width: 100, height: 100 },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: '700',
    opacity: 0.9,
  },
});
