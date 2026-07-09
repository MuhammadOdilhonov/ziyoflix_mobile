// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  Alert,
  Dimensions,
  RefreshControl,
  Image,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../context/ThemeContext';
import { useNavigation } from '@react-navigation/native';
import { getSavedReels } from '../../services/apiProfile';
import { buildHlsUrl } from '../../services/apiReels';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 34) / 3; // 3 ta card, 16px padding, 1px gap

export default function SavedReelsScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation();
  const [savedReels, setSavedReels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadSavedReels();
  }, []);

  const loadSavedReels = async () => {
    try {
      setLoading(true);
      const data = await getSavedReels();
      setSavedReels(data.saved_reels || []);
    } catch (error) {
      console.error('Error loading saved reels:', error);
      if (error.code === 'UNAUTHORIZED') {
        Alert.alert('Xato', 'Saqlangan reelslarni ko\'rish uchun tizimga kiring');
      } else {
        Alert.alert('Xato', 'Saqlangan reelslarni yuklashda xatolik yuz berdi');
      }
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadSavedReels();
    setRefreshing(false);
  };

  const openReel = (reel, index) => {
    // Saqlangan reelslarni ReelsScreen ga yuborish
    const reelsData = savedReels.map(r => ({
      id: r.reel_id,
      title: r.title,
      hls_url: r.hls_playlist_url,
      hls_playlist_url: r.hls_playlist_url,
      file_url: r.file_url,
      duration: r.duration,
      saved: true, // Barcha reelslar saqlangan
    }));

    navigation.navigate('ReelsViewer', {
      reelId: reel.reel_id,
      channelReels: reelsData,
      startIndex: index,
      fromChannel: false,
    });
  };

  const renderReelCard = ({ item, index }) => {
    const posterUrl = item.poster ? buildHlsUrl(item.poster) : null;

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => openReel(item, index)}
        activeOpacity={0.7}
      >
        <View style={[styles.cardImage, { backgroundColor: theme.card, borderColor: theme.border }]}>
          {/* Poster image */}
          {posterUrl ? (
            <Image
              source={{ uri: posterUrl }}
              style={styles.posterImage}
              resizeMode="cover"
            />
          ) : null}

          {/* Video icon overlay */}
          <View style={styles.videoIconContainer}>
            <Ionicons name="play-circle" size={40} color="rgba(255,255,255,0.9)" />
          </View>

          {/* Saved badge */}
          <View style={styles.savedBadge}>
            <Ionicons name="bookmark" size={16} color="#FFD700" />
          </View>
        </View>

        <View style={styles.cardContent}>
          <Text style={[styles.cardDate, { color: theme.text }]}>
            {new Date(item.saved_at).toLocaleDateString('uz-UZ', {
              day: 'numeric',
              month: 'short',
            })}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="bookmark-outline" size={64} color={theme.text} />
      <Text style={[styles.emptyText, { color: theme.text }]}>
        Saqlangan reelslar yo'q
      </Text>
      <Text style={[styles.emptytext, { color: theme.text }]}>
        Reelslarni saqlash uchun bookmark tugmasini bosing
      </Text>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { borderBottomColor: theme.border }]}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            Saqlangan Reels
          </Text>
          <View style={styles.backButton} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.text }]}>
            Yuklanmoqda...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          Saqlangan Reels
        </Text>
        <View style={styles.backButton} />
      </View>

      {/* Reels Grid */}
      <FlatList
        data={savedReels}
        renderItem={renderReelCard}
        keyExtractor={(item) => item.save_id.toString()}
        numColumns={3}
        contentContainerStyle={styles.gridContainer}
        columnWrapperStyle={styles.row}
        ListEmptyComponent={renderEmpty}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  gridContainer: {
    padding: 16,
  },
  row: {
    justifyContent: 'flex-start',
    marginBottom: 10,
  },
  card: {
    width: CARD_WIDTH,
    marginRight: 8,
  },
  cardImage: {
    width: CARD_WIDTH,
    height: CARD_WIDTH * 1.5,
    borderRadius: 5,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
  },
  posterImage: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  videoIconContainer: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  savedBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 10,
    padding: 3,
  },
  cardContent: {
    marginTop: 6,
    paddingHorizontal: 4,
  },
  cardDate: {
    fontSize: 10,
    lineHeight: 12,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  emptytext: {
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
});
