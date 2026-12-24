// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, SafeAreaView, ActivityIndicator, Alert, Image, RefreshControl } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { getCategories } from '../../services/apiMovies';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';

export default function MoviesScreen() {
  const { theme } = useTheme();
  const [cats, setCats] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const navigation = useNavigation();

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      setLoading(true);
      const result = await getCategories();

      if (result.success) {
        setCats(result.data);
      } else {
        Alert.alert('Xatolik', result.error || 'Kategoriyalarni yuklashda xatolik yuz berdi');
      }
    } catch (error) {
      console.error('Error loading categories:', error);
      Alert.alert('Xatolik', 'Kategoriyalarni yuklashda xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => cats.filter(c => !query || c.name.toLowerCase().includes(query.toLowerCase())), [cats, query]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <FlatList
        refreshControl={
          <RefreshControl
            refreshing={loading && cats.length > 0} // Only show spinner if refreshing existing data
            onRefresh={loadCategories}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
        ListHeaderComponent={(
          <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8 }}>
            <Text style={[styles.hTitle, { color: theme.text }]}>Kinolar</Text>
            <View style={[styles.searchBox, { backgroundColor: theme.inputBackground, borderColor: theme.inputBorder }]}>
              <Feather name="search" color={theme.placeholderText} size={16} />
              <TextInput
                placeholder="Kino qidirish..."
                placeholderTextColor={theme.placeholderText}
                style={[styles.searchInput, { color: theme.inputText }]}
                value={query}
                onChangeText={setQuery}
              />
            </View>
          </View>
        )}
        data={filtered}
        keyExtractor={(i) => String(i.id)}
        contentContainerStyle={{ paddingBottom: 24, gap: 12, paddingHorizontal: 16 }}
        renderItem={({ item }) => (
          <TouchableOpacity activeOpacity={0.85} onPress={() => navigation.navigate('MovieCategory', { categorySlug: item.slug, title: item.name })}>
            <View style={styles.catImg}>
              <Image
                source={{ uri: item.category_img || item.category_banner || `https://picsum.photos/seed/mc-${item.id}/900/600` }}
                style={[StyleSheet.absoluteFillObject, { borderRadius: 16 }]}
                resizeMode="cover"
              />
              <View style={styles.overlay} />
              <View style={[styles.body, { backgroundColor: theme.cardBackgroundTransparent, borderColor: theme.border }]}>
                <Text style={[styles.cardTitle, { color: theme.text }]}>{item.name}</Text>
                <Text style={[styles.cardDesc, { color: theme.secondaryText }]}>{item?.description
                  ? item.description.length > 100
                    ? item.description.slice(0, 100) + '...'
                    : item.description
                  : 'Tavsif mavjud emas'}</Text>
              </View>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          loading ? (
            <View style={styles.loadingContainer}>
              <Text style={[styles.loadingText, { color: theme.secondaryText }]}>Kategoriyalar yuklanmoqda...</Text>
            </View>
          ) : (
            <View style={styles.emptyContainer}>
                <Image source={require('../../../assets/loading.gif')} style={styles.loadingGif} resizeMode="contain" />
              <Text style={[styles.emptyText, { color: theme.secondaryText }]}>Kategoriyalar topilmadi</Text>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0b1220' },
  hTitle: { color: '#e5e7eb', fontWeight: '900', fontSize: 28 },
  searchBox: { marginTop: 12, backgroundColor: '#0f172a', borderWidth: 1, borderColor: '#1f2937', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchInput: { flex: 1, color: '#e5e7eb' },

  catImg: { width: '100%', height: 200, borderRadius: 26, overflow: 'hidden', marginBottom: 4 },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, top: 0, backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 16 },
  body: { position: 'absolute', left: 10, right: 10, bottom: 10, backgroundColor: 'rgba(17, 24, 39, 0.67)', padding: 12, borderRadius: 16, borderWidth: 1, borderColor: '#1f2937' },
  cardTitle: { color: '#e5e7eb', fontWeight: '900', fontSize: 16 },
  cardDesc: { color: 'rgb(179, 180, 183)', fontWeight: '700', marginTop: 4 },

  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 100 },
  loadingGif: { width: 120, height: 120 },
  loadingText: { marginTop: 16, fontSize: 16, fontWeight: '700', opacity: 0.9 },

  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 50 },
  emptyText: { marginTop: 16, fontSize: 16, fontWeight: '600' },
});
