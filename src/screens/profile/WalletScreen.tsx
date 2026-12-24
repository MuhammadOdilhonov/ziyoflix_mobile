import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
  TextInput,
  Switch,
  Modal,
  Pressable,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { getWalletBalance, getWalletTransactions } from '../../services/apiProfile';

const PRESET_AMOUNTS = [25000, 50000, 100000, 250000];

const PAYMENT_PROVIDERS = [
  {
    id: 'payme',
    name: 'Payme',
    subtitle: "Tezkor to'lov tizimi",
    color: '#00cccc',
    icon: 'smartphone',
  },
  {
    id: 'click',
    name: 'Click',
    subtitle: 'Click Evolution orqali',
    color: '#0ea5e9',
    icon: 'zap',
  },
  {
    id: 'paynet',
    name: 'Paynet',
    subtitle: 'Paynet ilovasi va shoxobchalari',
    color: '#22c55e',
    icon: 'globe',
  },
];

export default function WalletScreen({ navigation }: any) {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const [wallet, setWallet] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [hasMore, setHasMore] = useState(false);

  const [activeSheet, setActiveSheet] = useState<'topup' | 'card' | null>(null);
  const [selectedAmount, setSelectedAmount] = useState('50000');
  const [autoWithdrawEnabled, setAutoWithdrawEnabled] = useState(false);

  useEffect(() => {
    loadWalletData();
  }, []);

  const loadWalletData = async () => {
    try {
      setLoading(true);
      const [balRes, txRes] = await Promise.all([
        getWalletBalance().catch(() => null),
        getWalletTransactions(10, 0).catch(() => null),
      ]);
      if (balRes) setWallet(balRes);

      const list = Array.isArray(txRes?.transactions)
        ? txRes.transactions
        : Array.isArray(txRes?.results)
          ? txRes.results
          : [];
      const count = typeof txRes?.count === 'number' ? txRes.count : list.length;
      setTransactions(list);
      setTotalCount(count);
      setHasMore(list.length < count);
    } catch (error) {
      console.warn('Error loading wallet:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadWalletData();
  };

  const loadMore = async () => {
    if (loadingMore || !hasMore) return;
    try {
      setLoadingMore(true);
      const offset = transactions.length;
      const txRes = await getWalletTransactions(10, offset);
      const newItems = Array.isArray(txRes?.transactions)
        ? txRes.transactions
        : Array.isArray(txRes?.results)
          ? txRes.results
          : [];
      const nextList = [...transactions, ...newItems];
      const count = typeof txRes?.count === 'number' ? txRes.count : totalCount;
      setTransactions(nextList);
      setTotalCount(count);
      setHasMore(newItems.length > 0 && nextList.length < count);
    } catch (error) {
      console.warn('Error loading more transactions:', error);
    } finally {
      setLoadingMore(false);
    }
  };

  const handleProviderPress = (providerName: string) => {
    const cleanAmount = Number(String(selectedAmount).replace(/\D/g, '')) || 0;
    Alert.alert(
      `${providerName} hali ulanmagan`,
      `${cleanAmount.toLocaleString()} so'm to'ldirish uchun ${providerName} integratsiyasi hali ulanmagan. Tez orada ishga tushiriladi.`,
      [{ text: 'Tushunarli' }],
    );
  };

  const handleLinkCard = () => {
    Alert.alert(
      'Karta ulash (Hali ulanmagan)',
      "Avtomatik yechib olish uchun Uzcard / Humo kartasini ulash funksiyasi hozircha ulanmagan.",
      [{ text: 'OK' }],
    );
  };

  const renderTransaction = ({ item }: { item: any }) => {
    const isPositive = item.transaction_type === 'deposit' || item.transaction_type === 'refund';

    return (
      <View
        style={[
          styles.transactionCard,
          { backgroundColor: theme.cardBackground, borderColor: theme.border },
        ]}
      >
        <View
          style={[
            styles.transactionIcon,
            { backgroundColor: isPositive ? 'rgba(16, 185, 129, 0.14)' : 'rgba(239, 68, 68, 0.14)' },
          ]}
        >
          <Feather
            name={isPositive ? 'arrow-down-left' : 'arrow-up-right'}
            size={18}
            color={isPositive ? '#10b981' : '#ef4444'}
          />
        </View>

        <View style={styles.transactionContent}>
          <Text style={[styles.transactionTitle, { color: theme.text }]}>
            {item.transaction_type_display || "To'lov"}
          </Text>
          {Boolean(item.description) && (
            <Text style={[styles.transactionDesc, { color: theme.secondaryText }]} numberOfLines={2}>
              {item.description}
            </Text>
          )}
          {Boolean(item.course_title) && (
            <Text style={[styles.transactionCourse, { color: theme.primary }]} numberOfLines={1}>
              {item.course_title}
            </Text>
          )}
          <Text style={[styles.transactionDate, { color: theme.placeholderText }]}>
            {item.created_at_formatted || item.created_at || ''}
          </Text>
        </View>

        <View style={styles.transactionAmount}>
          <Text style={[styles.amountText, { color: isPositive ? '#10b981' : '#ef4444' }]}>
            {isPositive ? '+' : '-'}
            {item.amount}
          </Text>
          <Text style={[styles.currencyText, { color: theme.secondaryText }]}>FixCoin</Text>
        </View>
      </View>
    );
  };

  if (loading && !refreshing) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
        <View style={[styles.header, { borderBottomColor: theme.border }]}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={[styles.backButton, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
          >
            <Feather name="arrow-left" size={20} color={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text }]}>{t('wallet.title')}</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.secondaryText }]}>{t('common.loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.backButton, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
        >
          <Feather name="arrow-left" size={20} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>{t('wallet.title')}</Text>
        <TouchableOpacity
          onPress={onRefresh}
          style={[styles.backButton, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
        >
          <Feather name="refresh-cw" size={17} color={theme.primary} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={transactions}
        renderItem={renderTransaction}
        keyExtractor={(item, idx) => String(item.id || idx)}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
        ListHeaderComponent={
          <View style={{ gap: 16 }}>
            {/* Balance Card */}
            <LinearGradient
              colors={['#047857', '#0f766e', '#0369a1']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.balanceCard}
            >
              <View style={styles.balanceTopRow}>
                <View style={styles.balanceLabelPill}>
                  <Ionicons name="wallet" size={15} color="#fff" />
                  <Text style={styles.balanceLabel}>Mening balansim</Text>
                </View>
                <Text style={styles.balanceStatus}>Faol hisob</Text>
              </View>

              <View style={styles.balanceAmountRow}>
                <Text style={styles.balanceAmount}>
                  {wallet?.balance ?? wallet?.calculated_balance ?? '0.00'}
                </Text>
                <Text style={styles.balanceCurrency}>FixCoin</Text>
              </View>

              <Text style={styles.balanceSubHint}>
                1 FixCoin = 1 000 so'm ekvivalenti
              </Text>
            </LinearGradient>

            {/* Clean 2-Button Action Row */}
            <View style={styles.twoActionRow}>
              <TouchableOpacity
                activeOpacity={0.88}
                onPress={() => setActiveSheet('topup')}
                style={[styles.twoActionBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
              >
                <View style={[styles.twoActionIcon, { backgroundColor: 'rgba(16, 185, 129, 0.16)' }]}>
                  <Feather name="plus-circle" size={22} color="#10b981" />
                </View>
                <Text style={[styles.twoActionTitle, { color: theme.text }]}>Hisobni to'ldirish</Text>
                <Text style={[styles.twoActionSub, { color: theme.secondaryText }]}>Payme • Click • Paynet</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.88}
                onPress={() => setActiveSheet('card')}
                style={[styles.twoActionBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
              >
                <View style={[styles.twoActionIcon, { backgroundColor: 'rgba(56, 189, 248, 0.16)' }]}>
                  <Feather name="credit-card" size={22} color="#38bdf8" />
                </View>
                <Text style={[styles.twoActionTitle, { color: theme.text }]}>Karta ulash</Text>
                <Text style={[styles.twoActionSub, { color: theme.secondaryText }]}>Uzcard / Avto-yechish</Text>
              </TouchableOpacity>
            </View>

            {/* Transactions Header */}
            <View style={styles.txHeaderRow}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Tranzaksiyalar tarixi</Text>
              <Text style={[styles.txCount, { color: theme.secondaryText }]}>
                {transactions.length} ta
              </Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={[styles.emptyContainer, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
            <Feather name="inbox" size={34} color={theme.secondaryText} />
            <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
              Hali tranzaksiyalar mavjud emas
            </Text>
          </View>
        }
        ListFooterComponent={
          hasMore && transactions.length > 0 ? (
            <TouchableOpacity
              style={[styles.loadMoreButton, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
              onPress={loadMore}
              disabled={loadingMore}
            >
              {loadingMore ? (
                <ActivityIndicator size="small" color={theme.primary} />
              ) : (
                <>
                  <Feather name="chevron-down" size={18} color={theme.primary} />
                  <Text style={[styles.loadMoreText, { color: theme.primary }]}>Ko'proq yuklash</Text>
                </>
              )}
            </TouchableOpacity>
          ) : undefined
        }
      />

      {/* Top-up Modal Sheet */}
      <Modal
        visible={activeSheet === 'topup'}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveSheet(null)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setActiveSheet(null)}>
          <Pressable
            style={[styles.modalSheet, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
            onPress={() => {}}
          >
            <View style={styles.sheetHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={[styles.sheetTitle, { color: theme.text }]}>Hisobni to'ldirish</Text>
                <View style={styles.unconnectedBadge}>
                  <Text style={styles.unconnectedBadgeText}>Hali ulanmagan</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setActiveSheet(null)}>
                <Feather name="x" size={22} color={theme.secondaryText} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingBottom: 18 }}>
              <View style={styles.presetRow}>
                {PRESET_AMOUNTS.map((amt) => {
                  const active = selectedAmount === String(amt);
                  return (
                    <TouchableOpacity
                      key={amt}
                      onPress={() => setSelectedAmount(String(amt))}
                      style={[
                        styles.presetChip,
                        {
                          backgroundColor: active ? theme.primary : theme.background,
                          borderColor: active ? theme.primary : theme.border,
                        },
                      ]}
                    >
                      <Text style={[styles.presetText, { color: active ? '#fff' : theme.text }]}>
                        {(amt / 1000).toFixed(0)}k
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={[styles.amountInputWrap, { backgroundColor: theme.inputBackground, borderColor: theme.border }]}>
                <Feather name="edit-3" size={16} color={theme.secondaryText} />
                <TextInput
                  value={selectedAmount}
                  onChangeText={setSelectedAmount}
                  keyboardType="numeric"
                  placeholder="Summani kiriting..."
                  placeholderTextColor={theme.placeholderText}
                  style={[styles.amountInput, { color: theme.inputText }]}
                />
                <Text style={[styles.sumSuffix, { color: theme.secondaryText }]}>so'm</Text>
              </View>

              {PAYMENT_PROVIDERS.map((p) => (
                <TouchableOpacity
                  key={p.id}
                  activeOpacity={0.85}
                  onPress={() => handleProviderPress(p.name)}
                  style={[styles.providerCard, { backgroundColor: theme.background, borderColor: theme.border }]}
                >
                  <View style={[styles.providerIcon, { backgroundColor: `${p.color}20` }]}>
                    <Feather name={p.icon as any} size={19} color={p.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.providerTitleRow}>
                      <Text style={[styles.providerName, { color: theme.text }]}>{p.name}</Text>
                      <View style={styles.providerUnlinkedTag}>
                        <Text style={styles.providerUnlinkedText}>Ulanmagan</Text>
                      </View>
                    </View>
                    <Text style={[styles.providerSub, { color: theme.secondaryText }]}>{p.subtitle}</Text>
                  </View>
                  <Feather name="chevron-right" size={18} color={theme.secondaryText} />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Card Linking Modal Sheet */}
      <Modal
        visible={activeSheet === 'card'}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveSheet(null)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setActiveSheet(null)}>
          <Pressable
            style={[styles.modalSheet, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
            onPress={() => {}}
          >
            <View style={styles.sheetHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={[styles.sheetTitle, { color: theme.text }]}>Karta va Avto-yechish</Text>
                <View style={styles.unconnectedBadge}>
                  <Text style={styles.unconnectedBadgeText}>Hali ulanmagan</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setActiveSheet(null)}>
                <Feather name="x" size={22} color={theme.secondaryText} />
              </TouchableOpacity>
            </View>

            <View style={{ gap: 14, paddingBottom: 16 }}>
              <Text style={[styles.sectionSub, { color: theme.secondaryText }]}>
                Uzcard yoki Humo kartangizni ulab, obuna va kurslar uchun avtomatik to'lovni yoqishingiz mumkin.
              </Text>

              <View style={[styles.autoDebitRow, { backgroundColor: theme.background, borderColor: theme.border }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.autoDebitTitle, { color: theme.text }]}>Avtomatik yechib olish</Text>
                  <Text style={[styles.autoDebitSub, { color: theme.secondaryText }]}>
                    Ulangan kartadan avtomatik yechish (hali ulanmagan)
                  </Text>
                </View>
                <Switch
                  value={autoWithdrawEnabled}
                  onValueChange={() => {
                    setAutoWithdrawEnabled(false);
                    handleLinkCard();
                  }}
                  trackColor={{ false: theme.border, true: theme.primary }}
                />
              </View>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleLinkCard}
                style={[styles.linkCardBtn, { borderColor: theme.primary }]}
              >
                <Feather name="plus-circle" size={17} color={theme.primary} />
                <Text style={[styles.linkCardText, { color: theme.primary }]}>
                  Karta ulash (Uzcard / Humo — Tez kunda)
                </Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '800' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 14, fontSize: 14.5 },
  listContainer: { padding: 16, paddingBottom: 36 },
  balanceCard: { borderRadius: 22, padding: 20 },
  balanceTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  balanceLabelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  balanceLabel: { color: '#fff', fontSize: 13, fontWeight: '700' },
  balanceStatus: { color: '#a7f3d0', fontSize: 12, fontWeight: '700' },
  balanceAmountRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  balanceAmount: { color: '#fff', fontSize: 38, fontWeight: '900' },
  balanceCurrency: { color: '#d1fae5', fontSize: 16, fontWeight: '700' },
  balanceSubHint: { color: 'rgba(255, 255, 255, 0.78)', fontSize: 12, marginTop: 8 },
  twoActionRow: { flexDirection: 'row', gap: 12 },
  twoActionBtn: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1,
    padding: 15,
    alignItems: 'flex-start',
    gap: 6,
  },
  twoActionIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  twoActionTitle: { fontSize: 15, fontWeight: '800' },
  twoActionSub: { fontSize: 11.5 },
  txHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  txCount: { fontSize: 12.5, fontWeight: '700' },
  transactionCard: {
    flexDirection: 'row',
    padding: 13,
    borderRadius: 14,
    marginTop: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  transactionIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  transactionContent: { flex: 1 },
  transactionTitle: { fontSize: 14, fontWeight: '700', marginBottom: 2 },
  transactionDesc: { fontSize: 12, marginBottom: 2 },
  transactionCourse: { fontSize: 11.5, fontWeight: '600', marginBottom: 2 },
  transactionDate: { fontSize: 10.5 },
  transactionAmount: { alignItems: 'flex-end' },
  amountText: { fontSize: 15.5, fontWeight: '800' },
  currencyText: { fontSize: 11, marginTop: 1 },
  loadMoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    borderRadius: 12,
    marginTop: 12,
    borderWidth: 1,
    gap: 8,
  },
  loadMoreText: { fontSize: 14, fontWeight: '700' },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 10,
    gap: 10,
  },
  emptyText: { fontSize: 14, fontWeight: '600' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.65)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 24,
    maxHeight: '80%',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  sheetTitle: { fontSize: 17, fontWeight: '800' },
  unconnectedBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.16)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  unconnectedBadgeText: { color: '#fbbf24', fontSize: 11, fontWeight: '800' },
  presetRow: { flexDirection: 'row', gap: 8 },
  presetChip: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 10, borderWidth: 1 },
  presetText: { fontSize: 13, fontWeight: '800' },
  amountInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  amountInput: { flex: 1, fontSize: 15, fontWeight: '700', padding: 0 },
  sumSuffix: { fontSize: 13, fontWeight: '700' },
  providerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  providerIcon: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  providerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  providerName: { fontSize: 14.5, fontWeight: '800' },
  providerUnlinkedTag: { backgroundColor: 'rgba(148, 163, 184, 0.16)', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  providerUnlinkedText: { color: '#94a3b8', fontSize: 10, fontWeight: '700' },
  providerSub: { fontSize: 12, marginTop: 2 },
  sectionSub: { fontSize: 13, lineHeight: 19 },
  autoDebitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  autoDebitTitle: { fontSize: 14, fontWeight: '700' },
  autoDebitSub: { fontSize: 11.5, marginTop: 2 },
  linkCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
  linkCardText: { fontSize: 13.5, fontWeight: '700' },
});
