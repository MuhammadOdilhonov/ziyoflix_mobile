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
  RefreshControl,
  ScrollView,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../context/ThemeContext';
import { useNavigation } from '@react-navigation/native';
import { getWalletBalance, getWalletTransactions } from '../../services/apiProfile';

export default function WalletScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation();
  const [balance, setBalance] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [balanceData, transactionsData] = await Promise.all([
        getWalletBalance(),
        getWalletTransactions(10, 0),
      ]);
      console.log('💰 WALLET BALANCE:', JSON.stringify(balanceData, null, 2));
      console.log('📊 TRANSACTIONS:', JSON.stringify(transactionsData, null, 2));
      setBalance(balanceData);
      setTransactions(transactionsData.transactions || []);
      setOffset(10);
      setHasMore((transactionsData.transactions || []).length >= 10);
    } catch (error) {
      console.error('❌ Error loading wallet:', error);
      if (error.code === 'UNAUTHORIZED') {
        Alert.alert('Xato', 'Ma\'lumotlarni ko\'rish uchun tizimga kiring');
      } else {
        Alert.alert('Xato', 'Ma\'lumotlarni yuklashda xatolik yuz berdi');
      }
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    setOffset(0);
    await loadData();
    setRefreshing(false);
  };

  const loadMore = async () => {
    if (loadingMore || !hasMore) return;

    try {
      setLoadingMore(true);
      const data = await getWalletTransactions(10, offset);
      const newTransactions = data.transactions || [];
      setTransactions([...transactions, ...newTransactions]);
      setOffset(offset + 10);
      setHasMore(newTransactions.length >= 10);
    } catch (error) {
      console.error('❌ Error loading more transactions:', error);
    } finally {
      setLoadingMore(false);
    }
  };

  const getTransactionIcon = (type) => {
    switch (type) {
      case 'course_earning':
      case 'course_type_earning':
        return { name: 'arrow-down-circle', color: '#4CAF50' };
      case 'commission':
        return { name: 'remove-circle', color: '#FF9800' };
      case 'withdrawal':
        return { name: 'arrow-up-circle', color: '#f44336' };
      case 'purchase':
        return { name: 'cart', color: '#2196F3' };
      default:
        return { name: 'swap-horizontal', color: theme.text };
    }
  };

  const renderTransaction = ({ item }) => {
    const icon = getTransactionIcon(item.transaction_type);
    const isIncome = item.transaction_type.includes('earning');

    return (
      <TouchableOpacity
        style={[styles.transactionCard, { backgroundColor: theme.card, borderColor: theme.border }]}
        activeOpacity={0.7}
      >
        <View style={[styles.transactionIcon, { backgroundColor: icon.color + '20' }]}>
          <Ionicons name={icon.name} size={24} color={icon.color} />
        </View>

        <View style={styles.transactionContent}>
          <Text style={[styles.transactionTitle, { color: theme.text }]} numberOfLines={1}>
            {item.transaction_type_display}
          </Text>
          <Text style={[styles.transactionDesc, { color: theme.text }]} numberOfLines={1}>
            {item.description}
          </Text>
          {item.course_title && (
            <Text style={[styles.transactionCourse, { color: theme.text }]} numberOfLines={1}>
              📚 {item.course_title}
            </Text>
          )}
          <Text style={[styles.transactionDate, { color: theme.text }]}>
            {new Date(item.created_at).toLocaleDateString('uz-UZ', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
        </View>

        <View style={styles.transactionAmount}>
          <Text style={[styles.amountText, { color: isIncome ? '#4CAF50' : '#f44336' }]}>
            {isIncome ? '+' : '-'}{Math.abs(parseFloat(item.amount))}
          </Text>
          <Text style={[styles.currencyText, { color: theme.text }]}>
            {balance?.currency || 'FixCoin'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="wallet-outline" size={64} color={theme.text} />
      <Text style={[styles.emptyText, { color: theme.text }]}>
        Tranzaksiyalar yo'q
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
            Hamyon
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
          Hamyon
        </Text>
        <View style={styles.backButton} />
      </View>

      <FlatList
        data={transactions}
        renderItem={renderTransaction}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContainer}
        ListHeaderComponent={
          <>
            {/* Balance Card */}
            <View style={[styles.balanceCard, { backgroundColor: theme.primary }]}>
              <View style={styles.balanceHeader}>
                <Ionicons name="wallet" size={32} color="#fff" />
                <Text style={styles.balanceLabel}>Balans</Text>
              </View>
              <Text style={styles.balanceAmount}>
                {balance?.balance?.toFixed(2) || '0.00'}
              </Text>
              <Text style={styles.balanceCurrency}>
                {balance?.currency || 'FixCoin'}
              </Text>
            </View>

            {/* Action Buttons */}
            <View style={styles.actionsContainer}>
              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: theme.card, borderColor: theme.border }]}
                activeOpacity={0.7}
              >
                <View style={[styles.actionIcon, { backgroundColor: '#4CAF50' + '20' }]}>
                  <Ionicons name="card-outline" size={24} color="#4CAF50" />
                </View>
                <Text style={[styles.actionText, { color: theme.text }]}>Karta ulash</Text>
                <Text style={[styles.actiontext, { color: theme.text }]}>Tez orada</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: theme.card, borderColor: theme.border }]}
                activeOpacity={0.7}
              >
                <View style={[styles.actionIcon, { backgroundColor: '#2196F3' + '20' }]}>
                  <Ionicons name="gift-outline" size={24} color="#2196F3" />
                </View>
                <Text style={[styles.actionText, { color: theme.text }]}>Promo kod</Text>
                <Text style={[styles.actiontext, { color: theme.text }]}>Tez orada</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: theme.card, borderColor: theme.border }]}
                activeOpacity={0.7}
              >
                <View style={[styles.actionIcon, { backgroundColor: '#f44336' + '20' }]}>
                  <Ionicons name="cash-outline" size={24} color="#f44336" />
                </View>
                <Text style={[styles.actionText, { color: theme.text }]}>Pul chiqarish</Text>
                <Text style={[styles.actiontext, { color: theme.text }]}>Tez orada</Text>
              </TouchableOpacity>
            </View>

            {/* Transactions Header */}
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                Tranzaksiyalar
              </Text>
            </View>
          </>
        }
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={
          hasMore && transactions.length > 0 ? (
            <TouchableOpacity
              style={[styles.loadMoreButton, { backgroundColor: theme.card, borderColor: theme.border }]}
              onPress={loadMore}
              disabled={loadingMore}
            >
              {loadingMore ? (
                <ActivityIndicator size="small" color={theme.primary} />
              ) : (
                <>
                  <Ionicons name="arrow-down-circle-outline" size={20} color={theme.primary} />
                  <Text style={[styles.loadMoreText, { color: theme.primary }]}>
                    Ko'proq yuklash
                  </Text>
                </>
              )}
            </TouchableOpacity>
          ) : null
        }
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
  listContainer: {
    padding: 16,
  },
  balanceCard: {
    borderRadius: 20,
    padding: 24,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  balanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  balanceLabel: {
    color: '#fff',
    fontSize: 16,
    marginLeft: 12,
    opacity: 0.9,
  },
  balanceAmount: {
    color: '#fff',
    fontSize: 42,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  balanceCurrency: {
    color: '#fff',
    fontSize: 16,
    opacity: 0.8,
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
    gap: 12,
  },
  actionButton: {
    flex: 1,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  actionText: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 2,
  },
  actiontext: {
    fontSize: 10,
  },
  sectionHeader: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  transactionCard: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  transactionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  transactionContent: {
    flex: 1,
  },
  transactionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  transactionDesc: {
    fontSize: 12,
    marginBottom: 2,
  },
  transactionCourse: {
    fontSize: 11,
    marginBottom: 2,
  },
  transactionDate: {
    fontSize: 10,
  },
  transactionAmount: {
    alignItems: 'flex-end',
  },
  amountText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  currencyText: {
    fontSize: 11,
  },
  loadMoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    marginTop: 10,
    borderWidth: 1,
    gap: 8,
  },
  loadMoreText: {
    fontSize: 14,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 16,
  },
});
