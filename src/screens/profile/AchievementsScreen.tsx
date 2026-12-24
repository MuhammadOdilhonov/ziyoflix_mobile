import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { getCollectibles, type Collectible } from '../../services/apiGamification';

export default function AchievementsScreen() {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [badges, setBadges] = useState<Collectible[]>([]);
  const [cards, setCards] = useState<Collectible[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getCollectibles()
      .then((res) => {
        setBadges(res?.badges || []);
        setCards(res?.cards || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const allItems = [...badges, ...cards];

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 8) + 6, borderBottomColor: theme.border }]}>
        <TouchableOpacity style={[styles.backBtn, { backgroundColor: theme.cardBackground }]} onPress={() => navigation.goBack()}>
          <Feather name="arrow-left" size={20} color={theme.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>{t('achievements.title')}</Text>
          <Text style={[styles.headerSub, { color: theme.secondaryText }]}>{t('achievements.sub')}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: Math.max(insets.bottom, 20) + 20 }}>
        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={theme.primary} />
          </View>
        ) : allItems.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
            <Feather name="star" size={32} color="#f59e0b" />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>{t('achievements.empty')}</Text>
            <Text style={[styles.emptySub, { color: theme.secondaryText }]}>
              Kurslarni yakunlash va testlardan o'tish orqali nishonlar to'plang.
            </Text>
          </View>
        ) : (
          allItems.map((item) => (
            <View key={item.id} style={[styles.itemCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
              <Feather name={item.unlocked ? 'award' : 'lock'} size={22} color={item.unlocked ? '#f59e0b' : theme.secondaryText} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.itemTitle, { color: theme.text }]}>{item.name}</Text>
                <Text style={[styles.itemSub, { color: theme.secondaryText }]}>
                  {item.unlocked ? item.rarity || 'Ochilgan' : item.unlock_condition || 'Yopiq'}
                </Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  backBtn: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 19, fontWeight: '900' },
  headerSub: { fontSize: 12 },
  centerBox: { paddingVertical: 60, alignItems: 'center' },
  emptyCard: { padding: 26, borderRadius: 20, borderWidth: 1, alignItems: 'center', gap: 8 },
  emptyTitle: { fontSize: 17, fontWeight: '800', marginTop: 4 },
  emptySub: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  itemCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1 },
  itemTitle: { fontSize: 15, fontWeight: '800' },
  itemSub: { fontSize: 12.5, marginTop: 2 },
});
