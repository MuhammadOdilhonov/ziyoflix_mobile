// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  Modal,
  ScrollView,
  Pressable,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image as ExpoImage } from 'expo-image';
import Feather from '@expo/vector-icons/Feather';
import { LinearGradient } from 'expo-linear-gradient';
import { getCoursesByCategory, getCourseCategories, getLanguages } from '../../services/apiCourses';
import SmartMediaImage from '../../components/common/SmartMediaImage';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

const levelOptions = [
  { id: 'all', name: 'Barchasi' },
  { id: 'beginner', name: "Boshlang'ich" },
  { id: 'intermediate', name: "O'rta" },
  { id: 'advanced', name: 'Yuqori' },
];

function getLevelMeta(level) {
  switch (level) {
    case 'beginner':
      return { label: "Boshlang'ich", color: '#10b981' };
    case 'intermediate':
      return { label: "O'rta", color: '#f59e0b' };
    case 'advanced':
      return { label: 'Yuqori', color: '#ef4444' };
    default:
      return { label: level || 'Umumiy', color: '#38bdf8' };
  }
}

export default function CategoryDetailScreen() {
  const { theme } = useTheme();
  const { t, language } = useLanguage();
  const { width } = useWindowDimensions();
  const bannerWidth = Math.max(260, width - 32);
  const route = useRoute();
  const navigation = useNavigation();
  const { category } = route.params || {};

  const [categoryInfo, setCategoryInfo] = useState(category || null);
  const [selectedLevel, setSelectedLevel] = useState('all');
  const [selectedLanguage, setSelectedLanguage] = useState('all');
  const [languages, setLanguages] = useState([]);
  const [q, setQ] = useState('');
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [descModalOpen, setDescModalOpen] = useState(false);
  const [pickerType, setPickerType] = useState(null); // 'level' | 'language' | null

  const loadCourses = async () => {
    try {
      setLoading(true);
      const slug = category?.slug;
      const [cats, coursesRes, langsRes] = await Promise.all([
        getCourseCategories(),
        slug ? getCoursesByCategory({ categorySlug: slug }) : Promise.resolve({ results: [] }),
        getLanguages(),
      ]);

      if (slug && Array.isArray(cats)) {
        const matched = cats.find((c) => c.slug === slug);
        if (matched) setCategoryInfo(matched);
      }

      const list = Array.isArray(coursesRes?.results)
        ? coursesRes.results
        : Array.isArray(coursesRes)
          ? coursesRes
          : [];
      setCourses(list);
      setLanguages(Array.isArray(langsRes) ? langsRes : []);
    } catch (error) {
      console.warn('Error loading courses:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, [category?.slug, language]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadCourses();
    setRefreshing(false);
  };

  const filtered = useMemo(() => {
    return (courses || []).filter((c) => {
      const courseLevel = c.level || c.difficulty || '';
      const matchesLevel = selectedLevel === 'all' || courseLevel === selectedLevel;

      let matchesLang = true;
      if (selectedLanguage !== 'all') {
        const cLangId = String(c.language ?? c.language_info?.id ?? '');
        const selectedObj = languages.find((l) => String(l.id) === String(selectedLanguage));
        matchesLang =
          cLangId === String(selectedLanguage) ||
          (selectedObj &&
            (String(c.language_code || '').toLowerCase() === String(selectedObj.code || '').toLowerCase() ||
              String(c.display_language || '').toLowerCase() === String(selectedObj.name || '').toLowerCase()));
      }

      const textMatch =
        !q ||
        (c.display_title || c.title || '').toLowerCase().includes(q.toLowerCase()) ||
        (c.description || '').toLowerCase().includes(q.toLowerCase());

      return matchesLevel && matchesLang && textMatch;
    });
  }, [courses, selectedLevel, selectedLanguage, languages, q]);

  const totalStudents = useMemo(
    () => courses.reduce((sum, c) => sum + (Number(c.students_count) || 0), 0),
    [courses],
  );

  const heroBannerUri = categoryInfo?.category_banner || null;
  const catColor = categoryInfo?.color || '#10b981';
  const descriptionText = categoryInfo?.description || "Ushbu yo'nalishdagi sifatli video darsliklar bilan bilimlaringizni oshiring.";

  const selectedLevelLabel =
    selectedLevel === 'beginner'
      ? t('course.beginner')
      : selectedLevel === 'intermediate'
        ? t('course.intermediate')
        : selectedLevel === 'advanced'
          ? t('course.advanced')
          : t('course.allLevels');
  const selectedLangObj = languages.find((l) => String(l.id) === String(selectedLanguage));
  const selectedLangLabel = selectedLangObj ? selectedLangObj.name : t('course.allLangs');

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      {/* Fixed Clean Navigation Bar */}
      <View style={[styles.fixedTopBar, { backgroundColor: theme.background, borderBottomColor: theme.border }]}>
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
          onPress={() => navigation.goBack()}
        >
          <Feather name="arrow-left" size={20} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.topHeaderTitle, { color: theme.text }]} numberOfLines={1}>
          {categoryInfo?.display_name || categoryInfo?.name || 'Kategoriya'}
        </Text>
        <View style={{ width: 38 }} />
      </View>

      <FlatList
        data={loading ? [] : filtered}
        keyExtractor={(item) => String(item.id || item.slug)}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            {/* Hero Banner: Category Banner ONLY (never card gif), bright and explicit size */}
            <View style={[styles.heroCard, { width: bannerWidth, height: 245, borderColor: theme.border }]}>
              {heroBannerUri ? (
                <SmartMediaImage
                  uri={heroBannerUri}
                  width={bannerWidth}
                  height={245}
                  borderRadius={22}
                  contentFit="cover"
                />
              ) : (
                <LinearGradient colors={['#064e3b', '#0f172a']} style={styles.heroMediaFill} />
              )}

              <LinearGradient
                colors={['rgba(2, 6, 23, 0.08)', 'rgba(2, 6, 23, 0.45)', 'rgba(2, 6, 23, 0.84)']}
                style={[styles.heroGradientOverlay, { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: bannerWidth, height: 245 }]}
              >
                <View style={styles.heroTopRow}>
                  <View style={[styles.catColorPill, { backgroundColor: `${catColor}2e`, borderColor: `${catColor}66` }]}>
                    <Feather name="layers" size={12} color={catColor} />
                    <Text style={[styles.catColorText, { color: '#f8fafc' }]}>{t('course.direction')}</Text>
                  </View>

                  {!!descriptionText && (
                    <TouchableOpacity
                      onPress={() => setDescModalOpen(true)}
                      style={styles.expandInfoBtn}
                    >
                      <Feather name="maximize-2" size={12} color="#e2e8f0" />
                      <Text style={styles.expandInfoText}>{t('home.details')}</Text>
                    </TouchableOpacity>
                  )}
                </View>

                <View style={styles.heroBottomInfo}>
                  <Text style={styles.heroTitle} numberOfLines={2}>
                    {categoryInfo?.display_name || categoryInfo?.name || t('course.direction')}
                  </Text>

                  <TouchableOpacity activeOpacity={0.8} onPress={() => setDescModalOpen(true)}>
                    <Text style={styles.heroDesc} numberOfLines={3}>
                      {descriptionText}
                    </Text>
                    <Text style={styles.readMoreHint}>{t('course.readMore')}</Text>
                  </TouchableOpacity>

                  <View style={styles.heroStatsRow}>
                    <View style={styles.heroStatPill}>
                      <Feather name="film" size={12} color="#38bdf8" />
                      <Text style={styles.heroStatText}>
                        {categoryInfo?.course_count ?? courses.length} {t('common.coursesCount')}
                      </Text>
                    </View>
                    <View style={styles.heroStatPill}>
                      <Feather name="users" size={12} color="#10b981" />
                      <Text style={styles.heroStatText}>{totalStudents} {t('common.students')}</Text>
                    </View>
                    <View style={styles.heroStatPill}>
                      <Feather name="award" size={12} color="#facc15" />
                      <Text style={styles.heroStatText}>{t('course.certified')}</Text>
                    </View>
                  </View>
                </View>
              </LinearGradient>
            </View>

            {/* Search Input */}
            <View style={[styles.searchBox, { backgroundColor: theme.inputBackground, borderColor: theme.border }]}>
              <Feather name="search" size={17} color={theme.placeholderText} />
              <TextInput
                placeholder={t('course.searchCourses')}
                placeholderTextColor={theme.placeholderText}
                style={[styles.searchInput, { color: theme.inputText }]}
                value={q}
                onChangeText={setQ}
              />
              {!!q && (
                <TouchableOpacity onPress={() => setQ('')}>
                  <Feather name="x" size={16} color={theme.secondaryText} />
                </TouchableOpacity>
              )}
            </View>

            {/* 2 Side-by-Side Select Dropdowns: Status (Level) + Til (Language) */}
            <View style={styles.selectsRow}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setPickerType('level')}
                style={[
                  styles.selectBtn,
                  {
                    backgroundColor: theme.cardBackground,
                    borderColor: selectedLevel !== 'all' ? theme.primary : theme.border,
                  },
                ]}
              >
                <View style={styles.selectLeft}>
                  <Feather name="sliders" size={14} color={theme.primary} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.selectCaption, { color: theme.secondaryText }]}>{t('course.levelStatus')}</Text>
                    <Text style={[styles.selectVal, { color: theme.text }]} numberOfLines={1}>
                      {selectedLevelLabel}
                    </Text>
                  </View>
                </View>
                <Feather name="chevron-down" size={16} color={theme.secondaryText} />
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setPickerType('language')}
                style={[
                  styles.selectBtn,
                  {
                    backgroundColor: theme.cardBackground,
                    borderColor: selectedLanguage !== 'all' ? theme.primary : theme.border,
                  },
                ]}
              >
                <View style={styles.selectLeft}>
                  <Feather name="globe" size={14} color="#38bdf8" />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.selectCaption, { color: theme.secondaryText }]}>{t('course.language')}</Text>
                    <Text style={[styles.selectVal, { color: theme.text }]} numberOfLines={1}>
                      {selectedLangLabel}
                    </Text>
                  </View>
                </View>
                <Feather name="chevron-down" size={16} color={theme.secondaryText} />
              </TouchableOpacity>
            </View>
          </View>
        }
        renderItem={({ item }) => {
          const thumbUri = item.thumbnail || item.cover;
          const lvl = getLevelMeta(item.level || item.difficulty);
          const isFree = item.is_free || !item.price || Number(item.price) === 0;
          const langName = item.display_language || item.language_info?.name;

          return (
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={() => navigation.navigate('CourseDetail', { courseSlug: item.slug, courseId: item.id })}
              style={[styles.courseCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
            >
              <View style={[styles.thumbWrap, { width: bannerWidth, height: 175 }]}>
                {thumbUri ? (
                  <SmartMediaImage
                    uri={thumbUri}
                    width={bannerWidth}
                    height={175}
                    contentFit="cover"
                  />
                ) : (
                  <LinearGradient colors={['#0f172a', '#1e293b']} style={styles.thumbImg} />
                )}

                <View style={styles.thumbBadgesRow}>
                  {item.is_purchased ? (
                    <View style={styles.purchasedBadge}>
                      <Feather name="check-circle" size={11} color="#fff" />
                      <Text style={styles.purchasedBadgeText}>{t('course.purchased')}</Text>
                    </View>
                  ) : (
                    <View />
                  )}
                  <View style={[styles.levelBadge, { backgroundColor: lvl.color }]}>
                    <Text style={styles.levelBadgeText}>{lvl.label}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.courseBody}>
                <Text style={[styles.courseTitle, { color: theme.text }]} numberOfLines={2}>
                  {item.display_title || item.title}
                </Text>

                {!!item.channel_info?.title && (
                  <View style={styles.authorRow}>
                    <Feather name="user" size={12} color={theme.secondaryText} />
                    <Text style={[styles.authorText, { color: theme.secondaryText }]} numberOfLines={1}>
                      {item.channel_info.title}
                    </Text>
                    {!!langName && (
                      <View style={[styles.langTag, { backgroundColor: 'rgba(56,189,248,0.12)', borderColor: 'rgba(56,189,248,0.28)' }]}>
                        <Text style={styles.langTagText}>{langName}</Text>
                      </View>
                    )}
                  </View>
                )}

                <View style={styles.metaRow}>
                  <View style={styles.metaItem}>
                    <Feather name="star" size={13} color="#facc15" />
                    <Text style={[styles.metaText, { color: theme.text }]}>
                      {item.rating_avg || '0.0'}
                    </Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Feather name="book-open" size={13} color="#38bdf8" />
                    <Text style={[styles.metaText, { color: theme.secondaryText }]}>
                      {item.videos_count || item.lessons_count || 0} dars
                    </Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Feather name="users" size={13} color="#10b981" />
                    <Text style={[styles.metaText, { color: theme.secondaryText }]}>
                      {item.students_count || 0}
                    </Text>
                  </View>
                  {item.certificate_available && (
                    <View style={styles.metaItem}>
                      <Feather name="award" size={13} color="#f59e0b" />
                    </View>
                  )}

                  <View style={{ flex: 1 }} />

                  {item.is_purchased ? (
                    <View style={[styles.pricePill, { backgroundColor: 'rgba(16,185,129,0.16)' }]}>
                      <Text style={[styles.pricePillText, { color: '#10b981' }]}>Ochilgan</Text>
                    </View>
                  ) : isFree ? (
                    <View style={[styles.pricePill, { backgroundColor: 'rgba(16,185,129,0.14)' }]}>
                      <Text style={[styles.pricePillText, { color: '#10b981' }]}>Bepul</Text>
                    </View>
                  ) : (
                    <View style={[styles.pricePill, { backgroundColor: 'rgba(56,189,248,0.14)' }]}>
                      <Text style={[styles.pricePillText, { color: '#38bdf8' }]}>
                        {Number(item.price).toLocaleString()} FixCoin
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          loading ? (
            <View style={styles.emptyBox}>
              <ExpoImage source={require('../../../assets/loading.gif')} style={styles.loadingGif} contentFit="contain" autoplay />
              <Text style={[styles.emptyText, { color: theme.secondaryText }]}>Kurslar yuklanmoqda...</Text>
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <Feather name="folder" size={36} color={theme.secondaryText} />
              <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
                Mos kurslar topilmadi
              </Text>
            </View>
          )
        }
      />

      {/* Centered Expanded Description Modal */}
      <Modal
        visible={descModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDescModalOpen(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setDescModalOpen(false)}>
          <Pressable
            style={[styles.modalCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
            onPress={() => {}}
          >
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <View style={[styles.modalDot, { backgroundColor: catColor }]} />
                <Text style={[styles.modalTitle, { color: theme.text }]} numberOfLines={2}>
                  {categoryInfo?.display_name || categoryInfo?.name || 'Kategoriya'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setDescModalOpen(false)}
                style={[styles.modalCloseBtn, { backgroundColor: theme.background, borderColor: theme.border }]}
              >
                <Feather name="x" size={18} color={theme.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              <Text style={[styles.modalBodyText, { color: theme.text }]}>
                {descriptionText}
              </Text>
            </ScrollView>

            <TouchableOpacity
              onPress={() => setDescModalOpen(false)}
              style={[styles.modalPrimaryBtn, { backgroundColor: theme.primary }]}
            >
              <Text style={styles.modalPrimaryBtnText}>Yopish</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Dropdown Picker Modal for Level & Language */}
      <Modal
        visible={pickerType !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerType(null)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setPickerType(null)}>
          <Pressable
            style={[styles.modalCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
            onPress={() => {}}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {pickerType === 'level' ? 'Status / Daraja tanlash' : 'Kurs tilini tanlash'}
              </Text>
              <TouchableOpacity
                onPress={() => setPickerType(null)}
                style={[styles.modalCloseBtn, { backgroundColor: theme.background, borderColor: theme.border }]}
              >
                <Feather name="x" size={18} color={theme.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.pickerScroll} showsVerticalScrollIndicator={false}>
              {pickerType === 'level' ? (
                levelOptions.map((opt) => {
                  const active = selectedLevel === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      onPress={() => {
                        setSelectedLevel(opt.id);
                        setPickerType(null);
                      }}
                      style={[
                        styles.pickerOption,
                        { borderColor: theme.border },
                        active && { backgroundColor: 'rgba(16, 185, 129, 0.14)', borderColor: '#10b981' },
                      ]}
                    >
                      <Text style={[styles.pickerOptionText, { color: active ? '#10b981' : theme.text }]}>
                        {opt.name}
                      </Text>
                      {active && <Feather name="check" size={17} color="#10b981" />}
                    </TouchableOpacity>
                  );
                })
              ) : (
                <>
                  <TouchableOpacity
                    onPress={() => {
                      setSelectedLanguage('all');
                      setPickerType(null);
                    }}
                    style={[
                      styles.pickerOption,
                      { borderColor: theme.border },
                      selectedLanguage === 'all' && { backgroundColor: 'rgba(56, 189, 248, 0.14)', borderColor: '#38bdf8' },
                    ]}
                  >
                    <Text style={[styles.pickerOptionText, { color: selectedLanguage === 'all' ? '#38bdf8' : theme.text }]}>
                      Barcha tillar
                    </Text>
                    {selectedLanguage === 'all' && <Feather name="check" size={17} color="#38bdf8" />}
                  </TouchableOpacity>

                  {languages.map((langItem) => {
                    const active = String(selectedLanguage) === String(langItem.id);
                    return (
                      <TouchableOpacity
                        key={String(langItem.id)}
                        onPress={() => {
                          setSelectedLanguage(String(langItem.id));
                          setPickerType(null);
                        }}
                        style={[
                          styles.pickerOption,
                          { borderColor: theme.border },
                          active && { backgroundColor: 'rgba(56, 189, 248, 0.14)', borderColor: '#38bdf8' },
                        ]}
                      >
                        <Text style={[styles.pickerOptionText, { color: active ? '#38bdf8' : theme.text }]}>
                          {langItem.name}
                        </Text>
                        {active && <Feather name="check" size={17} color="#38bdf8" />}
                      </TouchableOpacity>
                    );
                  })}
                </>
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  fixedTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topHeaderTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 14,
  },
  headerBlock: {
    paddingTop: 12,
    gap: 12,
  },
  heroCard: {
    minHeight: 270,
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
    backgroundColor: '#0f172a',
    position: 'relative',
  },
  heroMediaFill: {
    ...StyleSheet.absoluteFillObject,
  },
  heroGradientOverlay: {
    flex: 1,
    minHeight: 270,
    padding: 16,
    justifyContent: 'space-between',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  catColorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  catColorText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  expandInfoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.28)',
  },
  expandInfoText: {
    color: '#f8fafc',
    fontSize: 11.5,
    fontWeight: '700',
  },
  heroBottomInfo: {
    gap: 8,
    marginTop: 22,
  },
  heroTitle: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '900',
    lineHeight: 28,
  },
  heroDesc: {
    color: '#e2e8f0',
    fontSize: 13.5,
    lineHeight: 19,
  },
  readMoreHint: {
    color: '#38bdf8',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  heroStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  heroStatPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(15, 23, 42, 0.74)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.22)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  heroStatText: {
    color: '#f1f5f9',
    fontSize: 11.5,
    fontWeight: '700',
  },
  searchBox: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  selectsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  selectBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  selectLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  selectCaption: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  selectVal: {
    fontSize: 13,
    fontWeight: '800',
    marginTop: 1,
  },
  courseCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  thumbWrap: {
    height: 175,
    backgroundColor: '#0f172a',
    position: 'relative',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  thumbBadgesRow: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  purchasedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(16, 185, 129, 0.92)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  purchasedBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '800',
  },
  levelBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  levelBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '800',
  },
  courseBody: {
    padding: 14,
    gap: 8,
  },
  courseTitle: {
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 21,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  authorText: {
    fontSize: 12.5,
    fontWeight: '600',
    flexShrink: 1,
  },
  langTag: {
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    marginLeft: 4,
  },
  langTagText: {
    color: '#38bdf8',
    fontSize: 10.5,
    fontWeight: '800',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 2,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '700',
  },
  pricePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  pricePillText: {
    fontSize: 12,
    fontWeight: '800',
  },
  emptyBox: {
    minHeight: 220,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  loadingGif: {
    width: 96,
    height: 96,
  },
  emptyText: {
    fontSize: 14,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '75%',
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
    gap: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  modalTitleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '900',
    flex: 1,
  },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScroll: {
    maxHeight: 320,
  },
  modalBodyText: {
    fontSize: 15,
    lineHeight: 23,
    fontWeight: '500',
  },
  modalPrimaryBtn: {
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalPrimaryBtnText: {
    color: '#fff',
    fontSize: 14.5,
    fontWeight: '800',
  },
  pickerScroll: {
    maxHeight: 300,
  },
  pickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  pickerOptionText: {
    fontSize: 14.5,
    fontWeight: '700',
  },
});
