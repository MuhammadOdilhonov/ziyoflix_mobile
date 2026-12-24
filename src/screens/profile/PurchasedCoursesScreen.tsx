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
  Image,
  Dimensions,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useNavigation } from '@react-navigation/native';
import { getPurchases } from '../../services/apiProfile';
import { buildHlsUrl } from '../../services/apiReels';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width - 32;

export default function PurchasedCoursesScreen() {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const navigation = useNavigation();
  const [courses, setCourses] = useState([]);
  const [courseTypes, setCourseTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('courses'); // 'courses' or 'months'

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await getPurchases();
      console.log('🛒 PURCHASES DATA:', JSON.stringify(data, null, 2));
      setCourses(data.courses || []);
      setCourseTypes(data.course_types || []);
    } catch (error) {
      console.error('❌ Error loading purchases:', error);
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
    await loadData();
    setRefreshing(false);
  };

  const openCourse = (courseSlug) => {
    navigation.navigate('CourseDetail', { courseSlug });
  };

  const renderCourseCard = ({ item }) => {
    const thumbnailUrl = item.course_thumbnail ? buildHlsUrl(item.course_thumbnail) : null;
    const coverUrl = item.course_cover ? buildHlsUrl(item.course_cover) : null;

    return (
      <TouchableOpacity
        style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}
        onPress={() => openCourse(item.course_slug)}
        activeOpacity={0.7}
      >
        {/* Cover Image */}
        <View style={styles.coverContainer}>
          {coverUrl ? (
            <Image
              source={{ uri: coverUrl }}
              style={styles.coverImage}
              resizeMode="cover"
            />
          ) : (
            <View style={[styles.coverPlaceholder, { backgroundColor: theme.primary + '20' }]}>
              <Ionicons name="book" size={40} color={theme.primary} />
            </View>
          )}

          {/* Purchased Badge */}
          <View style={styles.purchasedBadge}>
            <Ionicons name="checkmark-circle" size={16} color="#fff" />
            <Text style={styles.purchasedText}>{t('course.purchased')}</Text>
          </View>
        </View>

        {/* Card Content */}
        <View style={styles.cardContent}>
          <View style={styles.cardHeader}>
            {thumbnailUrl ? (
              <Image
                source={{ uri: thumbnailUrl }}
                style={styles.thumbnail}
                resizeMode="cover"
              />
            ) : (
              <View style={[styles.thumbnailPlaceholder, { backgroundColor: theme.primary + '20' }]}>
                <Ionicons name="book-outline" size={24} color={theme.primary} />
              </View>
            )}

            <View style={styles.cardInfo}>
              <Text style={[styles.courseTitle, { color: theme.text }]} numberOfLines={2}>
                {item.title}
              </Text>
              <View style={styles.dateContainer}>
                <Ionicons name="calendar-outline" size={14} color={theme.text} />
                <Text style={[styles.dateText, { color: theme.text }]}>
                  {new Date(item.purchased_at).toLocaleDateString('uz-UZ', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.cardFooter}>
            <View style={[styles.typeBadge, { backgroundColor: '#2196F3' }]}>
              <Ionicons name="book" size={14} color="#fff" />
              <Text style={styles.typeBadgeText}>{t('myCourses.fullCourse', "To'liq kurs")}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={theme.text} />
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderCourseTypeCard = ({ item }) => {
    const thumbnailUrl = item.course_type_thumbnail ? buildHlsUrl(item.course_type_thumbnail) : null;
    const coverUrl = item.course_type_cover ? buildHlsUrl(item.course_type_cover) : null;

    return (
      <TouchableOpacity
        style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}
        onPress={() => openCourse(item.course_slug)}
        activeOpacity={0.7}
      >
        {/* Cover Image */}
        <View style={styles.coverContainer}>
          {coverUrl ? (
            <Image
              source={{ uri: coverUrl }}
              style={styles.coverImage}
              resizeMode="cover"
            />
          ) : (
            <View style={[styles.coverPlaceholder, { backgroundColor: theme.primary + '20' }]}>
              <Ionicons name="calendar" size={40} color={theme.primary} />
            </View>
          )}

          {/* Purchased Badge */}
          <View style={styles.purchasedBadge}>
            <Ionicons name="checkmark-circle" size={16} color="#fff" />
            <Text style={styles.purchasedText}>{t('course.purchased')}</Text>
          </View>
        </View>

        {/* Card Content */}
        <View style={styles.cardContent}>
          <View style={styles.cardHeader}>
            {thumbnailUrl ? (
              <Image
                source={{ uri: thumbnailUrl }}
                style={styles.thumbnail}
                resizeMode="cover"
              />
            ) : (
              <View style={[styles.thumbnailPlaceholder, { backgroundColor: theme.primary + '20' }]}>
                <Ionicons name="calendar-outline" size={24} color={theme.primary} />
              </View>
            )}

            <View style={styles.cardInfo}>
              <Text style={[styles.courseTitle, { color: theme.text }]} numberOfLines={1}>
                {item.course_title}
              </Text>
              <Text style={[styles.monthName, { color: theme.primary }]} numberOfLines={1}>
                {item.name}
              </Text>
              <View style={styles.dateContainer}>
                <Ionicons name="calendar-outline" size={14} color={theme.text} />
                <Text style={[styles.dateText, { color: theme.text }]}>
                  {new Date(item.purchased_at).toLocaleDateString('uz-UZ', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.cardFooter}>
            <View style={[styles.typeBadge, { backgroundColor: '#9C27B0' }]}>
              <Ionicons name="calendar" size={14} color="#fff" />
              <Text style={styles.typeBadgeText}>{t('myCourses.monthly', 'Oylik')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={theme.text} />
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmptyCourses = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="book-outline" size={64} color={theme.text} />
      <Text style={[styles.emptyText, { color: theme.text }]}>
        {t('myCourses.emptyCourses', "Sotib olingan kurslar yo'q")}
      </Text>
      <Text style={[styles.emptytext, { color: theme.text }]}>
        {t('myCourses.emptyCoursesSub', "Kurslarni sotib oling va o'rganishni boshlang")}
      </Text>
    </View>
  );

  const renderEmptyMonths = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="calendar-outline" size={64} color={theme.text} />
      <Text style={[styles.emptyText, { color: theme.text }]}>
        {t('myCourses.emptyMonths', "Sotib olingan oylar yo'q")}
      </Text>
      <Text style={[styles.emptytext, { color: theme.text }]}>
        {t('myCourses.emptyMonthsSub', "Kurs oylarini sotib oling va o'rganishni boshlang")}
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
            {t('profile.myCourses')}
          </Text>
          <View style={styles.backButton} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.text }]}>
            {t('common.loading')}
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
          {t('profile.myCourses')}
        </Text>
        <View style={styles.backButton} />
      </View>

      {/* Tabs */}
      <View style={[styles.tabsContainer, { borderBottomColor: theme.border }]}>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'courses' && { borderBottomColor: theme.primary, backgroundColor: theme.card }
          ]}
          onPress={() => setActiveTab('courses')}
        >
          <Ionicons
            name="book"
            size={20}
            color={activeTab === 'courses' ? theme.primary : theme.text}
          />
          <Text style={[
            styles.tabText,
            { color: activeTab === 'courses' ? theme.primary : theme.text }
          ]}>
            {t('myCourses.coursesTab', 'Kurslar')} ({courses.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'months' && { borderBottomColor: theme.primary, backgroundColor: theme.card }
          ]}
          onPress={() => setActiveTab('months')}
        >
          <Ionicons
            name="calendar"
            size={20}
            color={activeTab === 'months' ? theme.primary : theme.text}
          />
          <Text style={[
            styles.tabText,
            { color: activeTab === 'months' ? theme.primary : theme.text }
          ]}>
            {t('myCourses.monthsTab', 'Oylar')} ({courseTypes.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      {activeTab === 'courses' ? (
        <FlatList
          key="courses-list"
          data={courses}
          renderItem={renderCourseCard}
          keyExtractor={(item) => item.course_id.toString()}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={renderEmptyCourses}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.primary}
              colors={[theme.primary]}
            />
          }
        />
      ) : (
        <FlatList
          key="months-list"
          data={courseTypes}
          renderItem={renderCourseTypeCard}
          keyExtractor={(item) => item.course_type_id.toString()}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={renderEmptyMonths}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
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
  tabsContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 8,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabText: {
    fontSize: 16,
    fontWeight: '600',
  },
  listContainer: {
    padding: 16,
  },
  card: {
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  coverContainer: {
    width: '100%',
    height: 140,
    position: 'relative',
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  coverPlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  purchasedBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#4CAF50',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
  },
  purchasedText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  cardContent: {
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  thumbnail: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
  },
  thumbnailPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  courseTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
    lineHeight: 22,
  },
  monthName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateText: {
    fontSize: 12,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  typeBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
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
