import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTheme } from '../../context/ThemeContext';
import { getTestResults } from '../../services/apiProfile';

export default function TestResultsScreen({ navigation }: any) {
  const { theme } = useTheme();
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadResults = useCallback(async () => {
    try {
      setErrorMsg(null);
      const data = await getTestResults();
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.results)
          ? data.results
          : [];
      setResults(list);
    } catch (error: any) {
      console.warn('Error loading test results:', error?.message);
      setErrorMsg("Test natijalarini yuklab bo'lmadi. Qayta urinib ko'ring.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  const onRefresh = () => {
    setRefreshing(true);
    loadResults();
  };

  const renderResultCard = ({ item }: { item: any }) => {
    const score = Number(item.score ?? 0);
    const passScore = Number(item.pass_score ?? 50);
    const passed = Boolean(item.is_passed ?? score >= passScore);
    const accent = passed ? '#10b981' : '#ef4444';

    return (
      <TouchableOpacity
        activeOpacity={0.85}
        style={[
          styles.card,
          { backgroundColor: theme.cardBackground, borderColor: theme.border },
        ]}
        onPress={() =>
          navigation.navigate('TestResultDetail', {
            resultId: item.result_id ?? item.id,
            title: item.test_title,
            item,
          })
        }
      >
        <View style={[styles.scoreCircle, { backgroundColor: `${accent}20`, borderColor: accent }]}>
          <Text style={[styles.scoreText, { color: accent }]}>{score}%</Text>
        </View>

        <View style={styles.cardBody}>
          <View style={styles.cardHeader}>
            <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>
              {item.test_title || 'Test'}
            </Text>
            <View
              style={[
                styles.typeBadge,
                { backgroundColor: item.type === 'video' ? '#8b5cf6' : theme.primary },
              ]}
            >
              <Text style={styles.typeBadgeText}>
                {item.type === 'video' ? 'Dars' : 'Oylik'}
              </Text>
            </View>
          </View>

          <View style={styles.metaRow}>
            <Ionicons
              name={passed ? 'checkmark-circle' : 'close-circle'}
              size={14}
              color={accent}
            />
            <Text style={[styles.statusText, { color: accent }]}>
              {passed ? "O'tgan" : "O'tmagan"} (min {passScore}%)
            </Text>
            <Text style={[styles.attemptText, { color: theme.secondaryText }]}>
              • {item.attempt || 1}-urinish
            </Text>
          </View>
        </View>

        <Feather name="chevron-right" size={18} color={theme.secondaryText} />
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
          onPress={() => navigation.goBack()}
        >
          <Feather name="arrow-left" size={20} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Test natijalari</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.secondaryText }]}>Yuklanmoqda...</Text>
        </View>
      ) : errorMsg && results.length === 0 ? (
        <View style={styles.centerBox}>
          <Feather name="alert-circle" size={40} color="#ef4444" />
          <Text style={[styles.errorText, { color: theme.text }]}>{errorMsg}</Text>
          <TouchableOpacity
            onPress={() => {
              setLoading(true);
              loadResults();
            }}
            style={[styles.retryBtn, { backgroundColor: theme.primary }]}
          >
            <Text style={styles.retryBtnText}>Qayta urinish</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={results}
          renderItem={renderResultCard}
          keyExtractor={(item, idx) => String(item.result_id || item.id || idx)}
          contentContainerStyle={styles.listContainer}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.primary}
              colors={[theme.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <View style={[styles.emptyIconWrap, { backgroundColor: theme.cardBackground }]}>
                <Feather name="check-square" size={32} color={theme.secondaryText} />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                Test natijalari yo'q
              </Text>
              <Text style={[styles.emptySub, { color: theme.secondaryText }]}>
                Yechilgan testlar natijalari va batafsil tahlil shu yerda saqlanadi
              </Text>
            </View>
          }
        />
      )}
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
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  loadingText: { fontSize: 14.5 },
  errorText: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
  retryBtn: { paddingHorizontal: 20, paddingVertical: 11, borderRadius: 12 },
  retryBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  listContainer: { padding: 16, paddingBottom: 32 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
    gap: 12,
  },
  scoreCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreText: { fontSize: 13.5, fontWeight: '900' },
  cardBody: { flex: 1, gap: 5 },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: { flex: 1, fontSize: 15, fontWeight: '700', lineHeight: 20 },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  typeBadgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  statusText: { fontSize: 12.5, fontWeight: '700' },
  attemptText: { fontSize: 12 },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 64,
    paddingHorizontal: 24,
  },
  emptyIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: { fontSize: 17, fontWeight: '700', marginBottom: 6 },
  emptySub: { fontSize: 13.5, textAlign: 'center', lineHeight: 20 },
});
