import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Alert,
  Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image as ExpoImage } from 'expo-image';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { getUserCertificates } from '../../services/apiProfile';
import { BaseUrlReels } from '../../services/apiService';

const certImageUrl = (fileUrl?: string | null) => {
  if (!fileUrl) return '';
  if (String(fileUrl).startsWith('http')) return String(fileUrl);
  return `${BaseUrlReels}${String(fileUrl).startsWith('/') ? '' : '/'}${fileUrl}`;
};

const formatDate = (raw?: string | null) => {
  if (!raw) return '—';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw);
  return d.toLocaleDateString('uz-UZ', { year: 'numeric', month: 'long', day: 'numeric' });
};

export default function CertificatesScreen() {
  const navigation = useNavigation<any>();
  const { theme } = useTheme();
  const { t } = useLanguage();

  const [certificates, setCertificates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [selectedCert, setSelectedCert] = useState<any | null>(null);

  const fetchCertificates = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');
      const data = await getUserCertificates();
      const list = Array.isArray(data?.certificates)
        ? data.certificates
        : Array.isArray(data)
          ? data
          : [];
      setCertificates(list);
    } catch (e: any) {
      if (e?.code === 'UNAUTHORIZED') {
        setError("Sertifikatlarni ko'rish uchun tizimga kiring");
      } else {
        setError('Sertifikatlarni yuklashda xatolik yuz berdi');
      }
      setCertificates([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchCertificates();
  }, [fetchCertificates]);

  const handleShare = async (cert: any) => {
    try {
      const url = certImageUrl(cert?.file_url || cert?.file);
      const text = `"${cert.course_title}" kursini muvaffaqiyatli yakunlab, ZiyoFlix sertifikatini qo'lga kiritdim! ID: ${cert.certificate_id}${url ? `\n${url}` : ''}`;
      await Share.share({
        title: 'ZiyoFlix Sertifikati',
        message: text,
        url: url || undefined,
      });
    } catch {
      Alert.alert('Xatolik', 'Ulashishda muammo yuz berdi');
    }
  };

  const renderCard = ({ item }: { item: any }) => {
    const img = certImageUrl(item?.file_url || item?.file);
    return (
      <TouchableOpacity
        style={[styles.certCard, { backgroundColor: theme.cardBackground, borderColor: 'rgba(250, 204, 21, 0.38)' }]}
        onPress={() => setSelectedCert(item)}
        activeOpacity={0.88}
      >
        <View style={styles.certPreviewBox}>
          {img ? (
            <ExpoImage source={{ uri: img }} style={styles.certImg} contentFit="cover" />
          ) : (
            <LinearGradient colors={['#064e3b', '#0f172a']} style={[styles.certImg, styles.centerBox]}>
              <Ionicons name="ribbon" size={44} color="#facc15" />
            </LinearGradient>
          )}
          <View style={styles.verifiedTag}>
            <Feather name="award" size={12} color="#0b1220" />
            <Text style={styles.verifiedTagText}>Tasdiqlangan</Text>
          </View>
        </View>

        <View style={styles.certBody}>
          <Text style={[styles.certTitle, { color: theme.text }]} numberOfLines={2}>
            {item.course_title || 'Kurs sertifikati'}
          </Text>

          <View style={styles.certMetaRow}>
            <View style={styles.certDatePill}>
              <Feather name="calendar" size={12} color={theme.secondaryText} />
              <Text style={[styles.certDateText, { color: theme.secondaryText }]}>
                {formatDate(item.issued_at)}
              </Text>
            </View>
            {Boolean(item.certificate_id) && (
              <Text style={[styles.certIdText, { color: theme.primary }]}>
                #{item.certificate_id}
              </Text>
            )}
          </View>

          <View style={styles.certActionsRow}>
            <TouchableOpacity
              onPress={() => setSelectedCert(item)}
              style={[styles.certPrimaryBtn, { backgroundColor: theme.primary }]}
            >
              <Feather name="eye" size={14} color="#fff" />
              <Text style={styles.certPrimaryText}>{t('certificates.view', "Ko'rish")}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleShare(item)}
              style={[styles.certSecondaryBtn, { backgroundColor: theme.background, borderColor: theme.border }]}
            >
              <Feather name="share-2" size={14} color={theme.text} />
              <Text style={[styles.certSecondaryText, { color: theme.text }]}>{t('certificates.share', 'Ulashish')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
          onPress={() => navigation.goBack()}
        >
          <Feather name="arrow-left" size={20} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>{t('certificates.title')}</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      ) : error ? (
        <View style={styles.centerBox}>
          <Feather name="alert-circle" size={44} color="#ef4444" />
          <Text style={[styles.emptyTitle, { color: theme.text }]}>{error}</Text>
          <TouchableOpacity
            style={[styles.retryBtn, { backgroundColor: theme.primary }]}
            onPress={() => fetchCertificates()}
          >
            <Text style={styles.retryBtnText}>{t('certificates.retry', 'Qayta urinish')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={certificates}
          keyExtractor={(item, i) => String(item.id ?? i)}
          renderItem={renderCard}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchCertificates(true)}
              tintColor={theme.primary}
              colors={[theme.primary]}
            />
          }
          ListHeaderComponent={
            certificates.length > 0 ? (
              <LinearGradient
                colors={['#065f46', '#047857']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.heroSummary}
              >
                <View style={styles.heroIconWrap}>
                  <Ionicons name="trophy" size={26} color="#facc15" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.heroCount}>{certificates.length} {t('certificates.countSuffix', 'ta sertifikat')}</Text>
                  <Text style={styles.heroDesc}>{t('certificates.heroSub', 'Barcha yakunlangan kurslar rasmiy tasdiqnomalari')}</Text>
                </View>
              </LinearGradient>
            ) : undefined
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <View style={[styles.emptyIconCircle, { backgroundColor: theme.cardBackground }]}>
                <Ionicons name="ribbon-outline" size={38} color="#facc15" />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                {t('certificates.emptyTitle', "Hozircha sertifikatlaringiz yo'q")}
              </Text>
              <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
                {t('certificates.emptySub', "Kurslarni muvaffaqiyatli yakunlang va rasmiy ZiyoFlix sertifikatini qo'lga kiriting!")}
              </Text>
            </View>
          }
        />
      )}

      {/* Fullscreen Certificate Preview Modal */}
      <Modal
        visible={selectedCert !== null}
        animationType="slide"
        onRequestClose={() => setSelectedCert(null)}
      >
        <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top', 'bottom']}>
          <View style={[styles.header, { borderBottomColor: theme.border }]}>
            <TouchableOpacity
              style={[styles.backBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
              onPress={() => setSelectedCert(null)}
            >
              <Feather name="x" size={20} color={theme.text} />
            </TouchableOpacity>
            <Text style={[styles.headerTitle, { color: theme.text }]} numberOfLines={1}>
              {t('course.certified')}
            </Text>
            <TouchableOpacity
              style={[styles.backBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
              onPress={() => selectedCert && handleShare(selectedCert)}
            >
              <Feather name="share-2" size={18} color={theme.primary} />
            </TouchableOpacity>
          </View>

          {selectedCert && (
            <View style={styles.previewModalBody}>
              <View style={[styles.previewFrame, { borderColor: 'rgba(250, 204, 21, 0.45)' }]}>
                {certImageUrl(selectedCert.file_url || selectedCert.file) ? (
                  <ExpoImage
                    source={{ uri: certImageUrl(selectedCert.file_url || selectedCert.file) }}
                    style={styles.previewFullImg}
                    contentFit="contain"
                  />
                ) : (
                  <View style={styles.centerBox}>
                    <Ionicons name="ribbon" size={64} color="#facc15" />
                    <Text style={[styles.certTitle, { color: theme.text, marginTop: 12 }]}>
                      {selectedCert.course_title}
                    </Text>
                  </View>
                )}
              </View>

              <View style={[styles.previewMetaCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
                <Text style={[styles.certTitle, { color: theme.text }]}>
                  {selectedCert.course_title}
                </Text>
                <Text style={[styles.certDateText, { color: theme.secondaryText }]}>
                  {t('certificates.issuedDate', 'Berilgan sana')}: {formatDate(selectedCert.issued_at)}
                </Text>
                {Boolean(selectedCert.certificate_id) && (
                  <Text style={[styles.certIdText, { color: theme.primary }]}>
                    Sertifikat ID: {selectedCert.certificate_id}
                  </Text>
                )}
              </View>
            </View>
          )}
        </SafeAreaView>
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
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '800' },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
  listContent: { padding: 16, paddingBottom: 32, gap: 14 },
  heroSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 18,
  },
  heroIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCount: { color: '#fff', fontSize: 17, fontWeight: '900' },
  heroDesc: { color: '#d1fae5', fontSize: 12.5, marginTop: 2 },
  certCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  certPreviewBox: {
    width: '100%',
    height: 170,
    position: 'relative',
    backgroundColor: '#0f172a',
  },
  certImg: { width: '100%', height: '100%' },
  verifiedTag: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#facc15',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  verifiedTagText: { color: '#0b1220', fontSize: 11, fontWeight: '800' },
  certBody: { padding: 14, gap: 10 },
  certTitle: { fontSize: 16, fontWeight: '800', lineHeight: 22 },
  certMetaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  certDatePill: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  certDateText: { fontSize: 12.5 },
  certIdText: { fontSize: 12, fontWeight: '700' },
  certActionsRow: { flexDirection: 'row', gap: 10, marginTop: 2 },
  certPrimaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 11,
  },
  certPrimaryText: { color: '#fff', fontSize: 13.5, fontWeight: '700' },
  certSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 11,
    borderWidth: 1,
  },
  certSecondaryText: { fontSize: 13.5, fontWeight: '700' },
  emptyBox: { alignItems: 'center', paddingVertical: 64, paddingHorizontal: 28, gap: 8 },
  emptyIconCircle: {
    width: 74,
    height: 74,
    borderRadius: 37,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emptyTitle: { fontSize: 17, fontWeight: '700', textAlign: 'center' },
  emptyText: { fontSize: 13.5, textAlign: 'center', lineHeight: 20 },
  retryBtn: { paddingHorizontal: 20, paddingVertical: 11, borderRadius: 12, marginTop: 6 },
  retryBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  previewModalBody: { flex: 1, padding: 16, gap: 14 },
  previewFrame: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1.5,
    overflow: 'hidden',
    backgroundColor: '#0f172a',
  },
  previewFullImg: { width: '100%', height: '100%' },
  previewMetaCard: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 4 },
});
