import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  getGameProfile,
  getMarketOrders,
  getMarketProducts,
  purchaseMarketProduct,
  type MarketOrder,
  type MarketProduct,
} from '../../services/apiGamification';

export default function MarketScreen() {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();

  const [tab, setTab] = useState<'products' | 'orders'>('products');
  const [products, setProducts] = useState<MarketProduct[]>([]);
  const [orders, setOrders] = useState<MarketOrder[]>([]);
  const [balance, setBalance] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getMarketProducts(), getMarketOrders(), getGameProfile()])
      .then(([prods, ords, prof]) => {
        setProducts(prods);
        setOrders(ords);
        if (prof) setBalance(prof.ziyo_coin_balance || 0);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleBuy = async (product: MarketProduct) => {
    try {
      await purchaseMarketProduct(product.id);
      Alert.alert('Muvaffaqiyat', 'Buyurtma yaratildi!');
      const [ords, prof] = await Promise.all([getMarketOrders(), getGameProfile()]);
      setOrders(ords);
      if (prof) setBalance(prof.ziyo_coin_balance || 0);
    } catch {
      Alert.alert('Xatolik', 'Xarid amalga oshmadi. Balans yoki serverni tekshiring.');
    }
  };

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 8) + 6, borderBottomColor: theme.border }]}>
        <TouchableOpacity style={[styles.backBtn, { backgroundColor: theme.cardBackground }]} onPress={() => navigation.goBack()}>
          <Feather name="arrow-left" size={20} color={theme.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Ziyoflix Market</Text>
          <Text style={[styles.headerSub, { color: theme.secondaryText }]}>{balance.toLocaleString()} ZiyoCoin</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: Math.max(insets.bottom, 20) + 20 }}>
        <View style={styles.tabsRow}>
          {[
            { id: 'products', label: t('market.products') },
            { id: 'orders', label: t('market.orders') },
          ].map((tabItem) => (
            <TouchableOpacity
              key={tabItem.id}
              onPress={() => setTab(tabItem.id as any)}
              style={[
                styles.chip,
                {
                  backgroundColor: tab === tabItem.id ? theme.primary : theme.cardBackground,
                  borderColor: tab === tabItem.id ? theme.primary : theme.border,
                },
              ]}
            >
              <Text style={{ color: tab === tabItem.id ? '#fff' : theme.secondaryText, fontWeight: '700', fontSize: 13 }}>
                {tabItem.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={theme.primary} />
          </View>
        ) : tab === 'products' ? (
          products.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
              <Feather name="shopping-bag" size={32} color={theme.primary} />
              <Text style={[styles.emptyTitle, { color: theme.text }]}>{t('market.empty')}</Text>
              <Text style={[styles.emptySub, { color: theme.secondaryText }]}>
                ZiyoCoin evaziga beriladigan sovg'alar tez orada qo'shiladi.
              </Text>
            </View>
          ) : (
            products.map((p) => (
              <View key={p.id} style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
                <Text style={[styles.itemTitle, { color: theme.text }]}>{p.name}</Text>
                {!!p.description && <Text style={[styles.itemSub, { color: theme.secondaryText }]}>{p.description}</Text>}
                <View style={styles.rowBetween}>
                  <Text style={{ color: theme.primary, fontWeight: '900', fontSize: 15 }}>
                    {p.price_ziyo_coin.toLocaleString()} ZiyoCoin
                  </Text>
                  <TouchableOpacity
                    disabled={p.locked || p.stock === 0}
                    onPress={() => handleBuy(p)}
                    style={[styles.buyBtn, { backgroundColor: theme.primary, opacity: p.locked || p.stock === 0 ? 0.5 : 1 }]}
                  >
                    <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12.5 }}>Sotib olish</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )
        ) : orders.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
            <Feather name="package" size={32} color={theme.secondaryText} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>Buyurtmalar yo'q</Text>
          </View>
        ) : (
          orders.map((o) => (
            <View key={o.id} style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
              <Text style={[styles.itemTitle, { color: theme.text }]}>{o.product_name}</Text>
              <Text style={[styles.itemSub, { color: theme.secondaryText }]}>Holat: {o.status}</Text>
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
  tabsRow: { flexDirection: 'row', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  centerBox: { paddingVertical: 60, alignItems: 'center' },
  emptyCard: { padding: 26, borderRadius: 20, borderWidth: 1, alignItems: 'center', gap: 8 },
  emptyTitle: { fontSize: 17, fontWeight: '800', marginTop: 4 },
  emptySub: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  card: { padding: 15, borderRadius: 18, borderWidth: 1, gap: 8 },
  itemTitle: { fontSize: 15.5, fontWeight: '800' },
  itemSub: { fontSize: 13 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  buyBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12 },
});
