// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  FlatList,
  Image,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Alert,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Share from 'react-native-share';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { getUserCertificates } from '../../services/apiProfile';
import { BaseUrlReels } from '../../services/apiService';

const certImageUrl = (fileUrl) => {
  if (!fileUrl) return '';
  if (String(fileUrl).startsWith('http')) return fileUrl;
  return `${BaseUrlReels}${fileUrl}`;
};

const getCertFilePath = (cert) => String(cert?.file_url || cert?.file || '');

const formatDate = (raw) => {
  if (!raw) return '—';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw);
  return d.toLocaleDateString('uz-UZ', { year: 'numeric', month: 'long', day: 'numeric' });
};

export default function CertificatesScreen() {
  const navigation = useNavigation();
  const { theme } = useTheme();

  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [selectedCert, setSelectedCert] = useState(null);

  const fetchCertificates = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');
      const data = await getUserCertificates();
      const list = Array.isArray(data?.certificates)
        ? data.certificates
        : Array.isArray(data) ? data : [];
      setCertificates(list);
    } catch (e) {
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

  const handleShare = async (cert) => {
    try {
      await Share.open({
        title: 'ZiyoFlix Sertifikati',
        message: `"${cert.course_title}" kursini muvaffaqiyatli yakunlab, ZiyoFlix sertifikatini qo'lga kiritdim! ID: ${cert.certificate_id}`,
        url: certImageUrl(getCertFilePath(cert)) || undefined,
        failOnCancel: false,
      });
    } catch (e) {
      Alert.alert('Xatolik', 'Ulashishda muammo yuz berdi');
    }
  };

  const renderCard = ({ item }) => {
    const img = certImageUrl(getCertFilePath(item));
    return (
      <TouchableOpacity
        style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
        onPress={() => setSelectedCert(item)}
        activeOpacity={0.85}
      >
        <View style={[styles.cardImageBox, { backgroundColor: theme.secondary }]}>
          {img ? (
            <Image source={{ uri: img }} style={styles.cardImage} resizeMode="cover" />
          ) : (
            <Ionicons name="trophy" size={42} color={theme.primary} />
          )}
        </View>
        <View style={styles.cardBody}>
          <Text style={[styles.cardTitle, { color: theme.text }]} numberOfLines={2}>
            {item.course_title}
          </Text>
          <View style={styles.cardFooter}>
            <View style={styles.cardDateBox}>
              <Ionicons name="calendar-outline" size={13} color={theme.secondaryText} />
              <Text style={[styles.cardDate, { color: theme.secondaryText }]}>
                {formatDate(item.issued_at)}
              </Text>
            </View>
            <Text style={[styles.cardId, { color: theme.primary }]} numberOfLines={1}>
              {item.certificate_id}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <TouchableOpacity style={styles.headerBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Mening sertifikatlarim</Text>
        <View style={styles.headerBtn} />
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      ) : error ? (
        <View style={styles.centerBox}>
          <Ionicons name="alert-circle-outline" size={48} color={theme.error} />
          <Text style={[styles.emptyTitle, { color: theme.text }]}>{error}</Text>
          <TouchableOpacity
            style={[styles.retryBtn, { backgroundColor: theme.primary }]}
            onPress={() => fetchCertificates()}
          >
            <Text style={styles.retryBtnText}>Qayta urinish</Text>
          </TouchableOpacity>
        </View>
      ) : certificates.length === 0 ? (
        <View style={styles.centerBox}>
          <Ionicons name="trophy-outline" size={56} color={theme.secondaryText} />
          <Text style={[styles.emptyTitle, { color: theme.text }]}>
            Hozircha sertifikatlaringiz yo'q
          </Text>
          <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
            Kurslarni tamomlang va sertifikat oling!
          </Text>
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
        />
      )}

      {/* Detail Modal */}
      <Modal
        visible={!!selectedCert}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedCert(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modal, { backgroundColor: theme.modalBackground }]}>
            <TouchableOpacity style={styles.modalClose} onPress={() => setSelectedCert(null)}>
              <Ionicons name="close" size={24} color={theme.text} />
            </TouchableOpacity>

            {selectedCert && (
              <>
                <View style={[styles.modalImageBox, { backgroundColor: theme.secondary }]}>
                  {certImageUrl(getCertFilePath(selectedCert)) ? (
                    <Image
                      source={{ uri: certImageUrl(getCertFilePath(selectedCert)) }}
                      style={styles.modalImage}
                      resizeMode="contain"
                    />
                  ) : (
                    <View style={styles.modalPlaceholder}>
                      <Ionicons name="trophy" size={56} color={theme.primary} />
                      <Text style={{ color: theme.secondaryText }}>Sertifikat rasmi mavjud emas</Text>
                    </View>
                  )}
                </View>

                <View style={styles.modalInfo}>
                  <Ionicons name="checkmark-circle" size={30} color={theme.success} />
                  <Text style={[styles.modalCongrats, { color: theme.text }]}>Tabriklaymiz!</Text>
                  <Text style={[styles.modalCourse, { color: theme.text }]} numberOfLines={2}>
                    {selectedCert.course_title}
                  </Text>
                  <Text style={[styles.modalMeta, { color: theme.secondaryText }]}>
                    ID: {selectedCert.certificate_id}
                  </Text>
                  <Text style={[styles.modalMeta, { color: theme.secondaryText }]}>
                    Berilgan sana: {formatDate(selectedCert.issued_at)}
                  </Text>
                </View>

                <TouchableOpacity
                  style={[styles.shareBtn, { backgroundColor: theme.primary }]}
                  onPress={() => handleShare(selectedCert)}
                >
                  <Ionicons name="share-social-outline" size={18} color="#fff" />
                  <Text style={styles.shareBtnText}>Ulashish</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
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
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '700' },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 10,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  emptyText: { fontSize: 14, textAlign: 'center' },
  retryBtn: {
    marginTop: 8,
    paddingHorizontal: 28,
    paddingVertical: 11,
    borderRadius: 12,
  },
  retryBtnText: { color: '#fff', fontWeight: '700' },
  listContent: { padding: 16, gap: 14 },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cardImageBox: {
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardImage: { width: '100%', height: '100%' },
  cardBody: { padding: 14, gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: '700', lineHeight: 21 },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardDateBox: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardDate: { fontSize: 12 },
  cardId: { fontSize: 12, fontWeight: '700', flexShrink: 1 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modal: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 20,
    padding: 16,
  },
  modalClose: {
    alignSelf: 'flex-end',
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalImageBox: {
    height: 220,
    borderRadius: 14,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalImage: { width: '100%', height: '100%' },
  modalPlaceholder: { alignItems: 'center', gap: 8 },
  modalInfo: { alignItems: 'center', gap: 4, marginTop: 14 },
  modalCongrats: { fontSize: 18, fontWeight: '800' },
  modalCourse: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
  modalMeta: { fontSize: 13 },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  shareBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
