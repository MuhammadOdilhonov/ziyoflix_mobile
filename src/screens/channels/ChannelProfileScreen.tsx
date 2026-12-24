// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Dimensions,
  FlatList,
  ActivityIndicator,
  Linking,
  Share
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Feather from '@expo/vector-icons/Feather';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { getChannelAbout, getChannelCourses, getChannelReels, subscribeChannel, unsubscribeChannel, getSubscriptionStatus } from '../../services/apiChannels';
import { getPodcasts, resolvePodcastMedia } from '../../services/apiPodcasts';
import { checkLogin } from '../../utils/authUtils';

const { width } = Dimensions.get('window');

export default function ChannelProfileScreen() {
  const { theme } = useTheme();
  const { t, language } = useLanguage();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const route = useRoute();
  const params = route.params || {};
  // Param turli ekranlardan har xil keladi: {channel}, {channelSlug}, {slug, channelId}
  const [channel, setChannel] = useState(
    params.channel || { slug: params.channelSlug || params.slug, id: params.channelId }
  );

  const [activeTab, setActiveTab] = useState('videos');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subscribing, setSubscribing] = useState(false);

  // API data states
  const [channelAbout, setChannelAbout] = useState(null);
  const [channelCourses, setChannelCourses] = useState([]);
  const [channelReels, setChannelReels] = useState([]);
  const [channelPodcasts, setChannelPodcasts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [reelsLoading, setReelsLoading] = useState(false);
  const [podcastsLoading, setPodcastsLoading] = useState(false);

  // Load channel data on mount
  useEffect(() => {
    if (channel?.slug) {
      loadChannelAbout();
      loadChannelCourses(); // Auto-load videos on entry
      checkSubscriptionStatus();
    }
  }, [channel?.slug, language]);

  const checkSubscriptionStatus = async () => {
    try {
      const status = await getSubscriptionStatus(channel.slug);
      // Backend may return different fields, check all potential indicators
      setIsSubscribed(status.subscribed || status.is_subscribed || status.is_subscripted || false);
    } catch (error) {
      console.log('Error checking subscription status:', error);
      // Fallback to channel object status if available
      setIsSubscribed(channel.is_subscribed || channel.is_subscripted || false);
    }
  };

  const loadChannelAbout = async () => {
    try {
      setLoading(true);
      const aboutData = await getChannelAbout(channel.slug);
      setChannelAbout(aboutData);
      // To'liq ma'lumotni header/stat'larga ham yetkazish (ayniqsa faqat slug bilan kelganda)
      if (aboutData && typeof aboutData === 'object') {
        setChannel(prev => ({ ...prev, ...aboutData }));
      }
      // Note: we track subscription status separately via checkSubscriptionStatus 
      // but if aboutData has it, we can sync too
      if (aboutData.is_subscribed !== undefined) {
        setIsSubscribed(aboutData.is_subscribed);
      } else if (aboutData.is_subscripted !== undefined) {
        setIsSubscribed(aboutData.is_subscripted);
      }
    } catch (error) {
      console.warn('Error loading channel about:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadChannelCourses = async () => {
    if (!channel?.slug || coursesLoading) return;
    try {
      setCoursesLoading(true);
      const coursesData = await getChannelCourses(channel.slug);
      setChannelCourses(coursesData.results || []);
    } catch (error) {
      console.warn('Error loading channel courses:', error);
    } finally {
      setCoursesLoading(false);
    }
  };

  const loadChannelReels = async () => {
    if (!channel?.slug || reelsLoading) return;
    try {
      setReelsLoading(true);
      const reelsData = await getChannelReels(channel.slug);
      setChannelReels(reelsData.results || []);
    } catch (error) {
      console.warn('Error loading channel reels:', error);
    } finally {
      setReelsLoading(false);
    }
  };

  const handleSubscribe = async () => {
    const isLogged = await checkLogin(navigation);
    if (!isLogged) return;
    if (subscribing) return;

    setSubscribing(true);
    try {
      if (isSubscribed) {
        await unsubscribeChannel(channel.slug);
        setIsSubscribed(false);
      } else {
        await subscribeChannel(channel.slug);
        setIsSubscribed(true);
      }
    } catch (error) {
      console.warn('Subscription action failed:', error);
      alert('Amaliyot bajarilmadi. Qaytadan urinib ko\'ring.');
    } finally {
      setSubscribing(false);
    }
  };

  const openLink = (url) => {
    if (!url) return;
    let finalUrl = String(url).trim();
    if (!/^https?:\/\//i.test(finalUrl)) finalUrl = `https://${finalUrl}`;
    Linking.openURL(finalUrl).catch((e) => console.warn('openURL error:', e));
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `${channel.title || 'Kanal'} — ZiyoFlix\nhttps://ziyo-flix-service.uz/channel/${channel.slug}`,
      });
    } catch (e) {
      console.warn('Share error:', e);
    }
  };

  const loadChannelPodcasts = async () => {
    if (!channel?.slug || podcastsLoading) return;
    try {
      setPodcastsLoading(true);
      const list = await getPodcasts({ channel: channel.slug });
      setChannelPodcasts(list || []);
    } catch {
      setChannelPodcasts([]);
    } finally {
      setPodcastsLoading(false);
    }
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    if (tab === 'reels' && channelReels.length === 0) {
      loadChannelReels();
    } else if (tab === 'podcasts' && channelPodcasts.length === 0) {
      loadChannelPodcasts();
    }
  };

  // ...

  const openReelViewer = (reel, index) => {
    // Navigate to ReelsScreen with only the selected reel
    navigation.navigate('ReelsViewer', {
      reelId: reel.id,
      channelReels: [reel], // Faqat bosilgan reelni yuborish
      startIndex: 0, // Faqat bitta reel bo'lgani uchun index 0
      fromChannel: true,
      channelInfo: {
        name: channel.title,
        slug: channel.slug,
        avatar: channel.avatar
      }
    });
  };

  const renderVideosTab = () => (
    <View style={styles.tabContent}>
      <Text style={[styles.tabTitle, { color: theme.text }]}>
        {t('tabs.courses')} ({channelCourses.length})
      </Text>

      {coursesLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.secondaryText }]}>{t('common.loading')}</Text>
        </View>
      ) : channelCourses.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Feather name="video-off" size={48} color={theme.placeholderText} />
          <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
            {t('common.empty')}
          </Text>
        </View>
      ) : (
        <View style={styles.videoGrid}>
          {channelCourses.map((course) => (
            <TouchableOpacity
              key={course.id}
              style={[styles.videoCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
              onPress={() => navigation.navigate('CourseDetail', { courseSlug: course.slug })}
              activeOpacity={0.8}
            >
              <View style={styles.videoImageContainer}>
                <Image
                  source={{ uri: course.thumbnail || course.cover }}
                  style={styles.videoThumb}
                />
                <LinearGradient
                  colors={['transparent', 'rgba(0,0,0,0.7)']}
                  style={styles.videoGradient}
                >
                  <View style={styles.videoBadges}>
                    {course.is_free && (
                      <View style={styles.freeBadge}>
                        <Text style={styles.freeBadgeText}>BEPUL</Text>
                      </View>
                    )}
                    {course.is_new && (
                      <View style={styles.newBadge}>
                        <Text style={styles.newBadgeText}>YANGI</Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.playButton}>
                    <Feather name="play" size={24} color="#fff" />
                  </View>
                </LinearGradient>
              </View>

              <View style={styles.videoInfo}>
                <Text style={[styles.videoTitle, { color: theme.text }]} numberOfLines={2}>
                  {course.title}
                </Text>
                <Text style={[styles.videoMeta, { color: theme.secondaryText }]} numberOfLines={2}>
                  {course.description || t('common.noDesc')}
                </Text>

                <View style={styles.courseStatsRow}>
                  <View style={styles.courseStatItem}>
                    <Feather name="users" size={12} color="#22c55e" />
                    <Text style={[styles.courseStat, { color: theme.secondaryText }]}>
                      {course.students_count || 0}
                    </Text>
                  </View>
                  <View style={styles.courseStatItem}>
                    <Feather name="book" size={12} color="#3b82f6" />
                    <Text style={[styles.courseStat, { color: theme.secondaryText }]}>
                      {course.lessons_count || 0} {t('common.lessons')}
                    </Text>
                  </View>
                  <View style={styles.courseStatItem}>
                    <Feather name="star" size={12} color="#facc15" />
                    <Text style={[styles.courseStat, { color: theme.secondaryText }]}>
                      {course.rating_avg || '0.0'}
                    </Text>
                  </View>
                </View>

                <View style={styles.coursePriceRow}>
                  {course.is_free ? (
                    <Text style={[styles.courseFreeText, { color: '#22c55e' }]}>
                      {t('common.free')}
                    </Text>
                  ) : (
                    <Text style={[styles.coursePrice, { color: '#22c55e' }]}>
                      {course.price ? `${course.price} FixCoin` : t('common.paid')}
                    </Text>
                  )}

                  <TouchableOpacity style={styles.courseActionBtn}>
                    <Feather name="bookmark" size={14} color={theme.primary} />
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );

  const renderReelsTab = () => (
    <View style={styles.tabContent}>
      <Text style={[styles.tabTitle, { color: theme.text }]}>
        Reels ({channelReels.length})
      </Text>

      {reelsLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.secondaryText }]}>Yuklanmoqda...</Text>
        </View>
      ) : channelReels.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Feather name="film" size={48} color={theme.placeholderText} />
          <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
            Hozircha reelslar yo'q
          </Text>
        </View>
      ) : (
        <View style={styles.reelsGrid}>
          {channelReels.map((reel, index) => (
            <TouchableOpacity
              key={reel.id}
              style={styles.reelCard}
              onPress={() => openReelViewer(reel, index)}
              activeOpacity={0.9}
            >
              <Image
                source={{ uri: reel.thumbnail || channel.banner || channel.avatar }}
                style={styles.reelThumb}
              />
              <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.8)']}
                style={styles.reelGradient}
              >
                <View style={styles.reelPlayIcon}>
                  <Feather name="play" size={20} color="#fff" />
                </View>

                <View style={styles.reelBottomInfo}>
                  <View style={styles.reelStats}>
                    <Feather name="eye" size={10} color="#fff" />
                    <Text style={styles.reelViews}>
                      {reel.views > 1000 ? `${(reel.views / 1000).toFixed(1)}k` : reel.views || 0}
                    </Text>
                  </View>
                  <View style={styles.reelLikes}>
                    <Feather name="heart" size={10} color="#ef4444" />
                    <Text style={styles.reelLikesText}>
                      {reel.likes > 1000 ? `${(reel.likes / 1000).toFixed(1)}k` : reel.likes || 0}
                    </Text>
                  </View>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );

  const renderPodcastsTab = () => (
    <View style={styles.tabContent}>
      <Text style={[styles.tabTitle, { color: theme.text }]}>
        Podkastlar ({channelPodcasts.length})
      </Text>
      {podcastsLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.secondaryText }]}>{t('common.loading')}</Text>
        </View>
      ) : channelPodcasts.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Feather name="video" size={48} color={theme.placeholderText} />
          <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
            {t('common.empty')}
          </Text>
        </View>
      ) : (
        <View style={styles.videoGrid}>
          {channelPodcasts.map((pod) => (
            <TouchableOpacity
              key={pod.id}
              style={[styles.videoCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
              onPress={() => navigation.navigate('PodcastDetail', { slug: pod.slug, podcast: pod })}
              activeOpacity={0.85}
            >
              <View style={styles.videoImageContainer}>
                {pod.cover ? (
                  <Image source={{ uri: resolvePodcastMedia(pod.cover) }} style={styles.videoThumb} />
                ) : (
                  <LinearGradient
                    colors={['#10b981', '#0f766e']}
                    style={[styles.videoThumb, { alignItems: 'center', justifyContent: 'center' }]}
                  >
                    <Feather name="video" size={36} color="#fff" />
                  </LinearGradient>
                )}
              </View>
              <View style={styles.videoInfo}>
                <Text style={[styles.videoTitle, { color: theme.text }]} numberOfLines={2}>
                  {pod.title}
                </Text>
                <Text style={[styles.videoMeta, { color: theme.secondaryText }]} numberOfLines={2}>
                  Video podkast • {pod.type === 'series' ? `${pod.episodes?.length || 0} qism` : 'Yakka'}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );

  const renderAboutTab = () => {
    const aboutData = channelAbout || channel;

    return (
      <View style={styles.tabContent}>
        <Text style={[styles.tabTitle, { color: theme.text }]}>{t('channelDetail.aboutTab', 'Haqida')}</Text>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.primary} />
            <Text style={[styles.loadingText, { color: theme.secondaryText }]}>{t('common.loading')}</Text>
          </View>
        ) : (
          <>
            <View style={[styles.aboutSection, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
              <View style={styles.aboutHeader}>
                <MaterialIcons name="emoji-objects" size={20} color="#facc15" />
                <Text style={[styles.aboutSectionTitle, { color: theme.text }]}>Maqsad</Text>
              </View>
              <Text style={[styles.aboutText, { color: theme.secondaryText }]}>
                {aboutData.description || '- Ma\'lumot berilmagan'}
              </Text>
            </View>

            <View style={[styles.aboutSection, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
              <View style={styles.aboutHeader}>
                <MaterialIcons name="school" size={20} color="#3b82f6" />
                <Text style={[styles.aboutSectionTitle, { color: theme.text }]}>Kanal Muallifi</Text>
              </View>
              <View style={styles.authorRow}>
                <Image source={{ uri: aboutData.avatar }} style={styles.authorAvatar} />
                <View style={styles.authorInfo}>
                  <Text style={[styles.authorName, { color: theme.text }]}>{aboutData.title || '- Ma\'lumot berilmagan'}</Text>
                  <Text style={[styles.authorBadge, { color: theme.primary }]}>
                    {aboutData.badge || '- Ma\'lumot berilmagan'}
                  </Text>
                </View>
              </View>
            </View>

            <View style={[styles.aboutSection, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
              <View style={styles.aboutHeader}>
                <MaterialIcons name="info" size={20} color="#8b5cf6" />
                <Text style={[styles.aboutSectionTitle, { color: theme.text }]}>{t('channelDetail.infoTitle', "Kanal Ma'lumotlari")}</Text>
              </View>
              <View style={styles.aboutInfoGrid}>
                <View style={styles.aboutInfoItem}>
                  <Text style={[styles.aboutInfoLabel, { color: theme.secondaryText }]}>{t('channelDetail.createdAt', 'Yaratilgan sana:')}</Text>
                  <Text style={[styles.aboutInfoValue, { color: theme.text }]}>
                    {aboutData.created_at ? new Date(aboutData.created_at).toLocaleDateString('uz-UZ') : t('channelDetail.noInfo', "- Ma'lumot berilmagan")}
                  </Text>
                </View>
                {(aboutData.location_city || aboutData.location_country) && (
                  <View style={styles.aboutInfoItem}>
                    <Text style={[styles.aboutInfoLabel, { color: theme.secondaryText }]}>{t('channelDetail.location', 'Joylashuv:')}</Text>
                    <Text style={[styles.aboutInfoValue, { color: theme.text }]}>
                      {[aboutData.location_city, aboutData.location_country].filter(Boolean).join(', ')}
                    </Text>
                  </View>
                )}
                {aboutData.years_experience != null && (
                  <View style={styles.aboutInfoItem}>
                    <Text style={[styles.aboutInfoLabel, { color: theme.secondaryText }]}>{t('channelDetail.experience', 'Tajriba:')}</Text>
                    <Text style={[styles.aboutInfoValue, { color: theme.text }]}>
                      {aboutData.years_experience} {t('channelDetail.yearsSuffix', 'yil')}
                    </Text>
                  </View>
                )}
                {aboutData.rating_avg != null && (
                  <View style={styles.aboutInfoItem}>
                    <Text style={[styles.aboutInfoLabel, { color: theme.secondaryText }]}>{t('channelDetail.ratingLabel', 'Reyting:')}</Text>
                    <Text style={[styles.aboutInfoValue, { color: theme.text }]}>
                      {aboutData.rating_avg}
                    </Text>
                  </View>
                )}
              </View>
            </View>

            {(aboutData.website || aboutData.telegram || aboutData.instagram || aboutData.github || aboutData.linkedin) ? (
              <View style={[styles.aboutSection, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
                <View style={styles.aboutHeader}>
                  <MaterialIcons name="link" size={20} color="#8b5cf6" />
                  <Text style={[styles.aboutSectionTitle, { color: theme.text }]}>{t('channelDetail.socialLinks', 'Ijtimoiy tarmoqlar')}</Text>
                </View>
                <View style={styles.socialLinks}>
                  {aboutData.telegram && (
                    <TouchableOpacity style={[styles.socialBtn, { backgroundColor: 'rgba(59, 130, 246, 0.15)' }]} onPress={() => openLink(aboutData.telegram)}>
                      <MaterialIcons name="telegram" size={20} color="#3b82f6" />
                      <Text style={[styles.socialText, { color: '#3b82f6' }]}>Telegram</Text>
                    </TouchableOpacity>
                  )}
                  {aboutData.website && (
                    <TouchableOpacity style={[styles.socialBtn, { backgroundColor: 'rgba(34, 197, 94, 0.15)' }]} onPress={() => openLink(aboutData.website)}>
                      <MaterialIcons name="language" size={20} color="#22c55e" />
                      <Text style={[styles.socialText, { color: '#22c55e' }]}>Website</Text>
                    </TouchableOpacity>
                  )}
                  {aboutData.instagram && (
                    <TouchableOpacity style={[styles.socialBtn, { backgroundColor: 'rgba(236, 72, 153, 0.15)' }]} onPress={() => openLink(aboutData.instagram)}>
                      <MaterialIcons name="camera-alt" size={20} color="#ec4899" />
                      <Text style={[styles.socialText, { color: '#ec4899' }]}>Instagram</Text>
                    </TouchableOpacity>
                  )}
                  {aboutData.github && (
                    <TouchableOpacity style={[styles.socialBtn, { backgroundColor: 'rgba(148, 163, 184, 0.15)' }]} onPress={() => openLink(aboutData.github)}>
                      <MaterialIcons name="code" size={20} color="#cbd5e1" />
                      <Text style={[styles.socialText, { color: '#cbd5e1' }]}>GitHub</Text>
                    </TouchableOpacity>
                  )}
                  {aboutData.linkedin && (
                    <TouchableOpacity style={[styles.socialBtn, { backgroundColor: 'rgba(14, 118, 168, 0.15)' }]} onPress={() => openLink(aboutData.linkedin)}>
                      <MaterialIcons name="business" size={20} color="#0e76a8" />
                      <Text style={[styles.socialText, { color: '#0e76a8' }]}>LinkedIn</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ) : (
              <View style={[styles.aboutSection, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
                <View style={styles.aboutHeader}>
                  <MaterialIcons name="link" size={20} color="#8b5cf6" />
                  <Text style={[styles.aboutSectionTitle, { color: theme.text }]}>{t('channelDetail.socialLinks', 'Ijtimoiy tarmoqlar')}</Text>
                </View>
                <Text style={[styles.aboutText, { color: theme.secondaryText }]}>
                  - Ma'lumot berilmagan
                </Text>
              </View>
            )}
          </>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['bottom']}>
      {/* Floating back button inside full-bleed top banner */}
      <View style={[styles.header, { top: Math.max(insets.top, 10) + 6 }]}>
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: 'rgba(2, 6, 23, 0.56)' }]}
          onPress={() => navigation.goBack()}
        >
          <Feather name="arrow-left" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Full-bleed banner sticking to top, left, and right edges */}
        <View style={[styles.bannerContainer, { height: 175 + Math.max(insets.top, 12) }]}>
          <Image
            source={{ uri: channel.banner || channel.avatar }}
            style={styles.banner}
          />
          <LinearGradient
            colors={['transparent', 'rgba(11,18,32,0.45)', theme.background]}
            style={styles.bannerGradient}
          />
        </View>

        {/* Centered Avatar overlapping halfway above the bottom edge of the banner */}
        <View style={styles.avatarContainer}>
          <View style={[styles.avatarWrapper, { backgroundColor: theme.background }]}>
            <Image source={{ uri: channel.avatar }} style={styles.avatar} />
            {channel.verified && (
              <View style={styles.verifiedBadge}>
                <Feather name="check" size={18} color="#fff" />
              </View>
            )}
          </View>
        </View>

        {/* Channel Info */}
        <View style={styles.infoContainer}>
          <Text style={[styles.channelName, { color: '#22c55e' }]}>{channel.title}</Text>
          <Text style={[styles.channelSlug, { color: theme.secondaryText }]}>@{channel.slug}</Text>

          {(!!channel.badge || channel.featured) && (
            <View style={styles.badgeChipWrap}>
              {!!channel.badge && (
                <View style={styles.badgeChip}>
                  <Feather name="award" size={12} color="#22c55e" />
                  <Text style={styles.badgeChipText}>{channel.badge}</Text>
                </View>
              )}
              {channel.featured && (
                <View style={[styles.badgeChip, { borderColor: '#f59e0b' }]}>
                  <Feather name="star" size={12} color="#f59e0b" />
                  <Text style={[styles.badgeChipText, { color: '#fcd34d' }]}>{t('channelDetail.featured', 'Tanlangan')}</Text>
                </View>
              )}
            </View>
          )}

          {/* Stats Grid */}
          <View style={styles.statsGrid}>
            <View style={[styles.statBox, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
              <Text style={[styles.statValue, { color: theme.text }]}>{channel.subscriber_count || 0}</Text>
              <Text style={[styles.statLabel, { color: theme.secondaryText }]}>{t('channelDetail.subscriberStat', 'obunachi')}</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
              <Text style={[styles.statValue, { color: theme.text }]}>{channel.videos_count || 0}</Text>
              <Text style={[styles.statLabel, { color: theme.secondaryText }]}>{t('channelDetail.videoStat', 'video')}</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
              <Text style={[styles.statValue, { color: theme.text }]}>{channel.reels_count || 0}</Text>
              <Text style={[styles.statLabel, { color: theme.secondaryText }]}>{t('channelDetail.reelsStat', 'reels')}</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
              <Text style={[styles.statValue, { color: theme.text }]}>{channel.rating_avg || 0.0}</Text>
              <Text style={[styles.statLabel, { color: theme.secondaryText }]}>{t('channelDetail.ratingStat', 'reyting')}</Text>
            </View>
          </View>

          {/* Description */}
          <Text style={[styles.description, { color: theme.secondaryText }]} numberOfLines={3}>
            {channel.description}
          </Text>

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.subscribeBtn, { backgroundColor: isSubscribed ? theme.border : '#22c55e' }]}
              onPress={handleSubscribe}
            >
              {subscribing ? (
                <ActivityIndicator size="small" color={isSubscribed ? theme.text : '#fff'} />
              ) : (
                <Text style={[styles.subscribeBtnText, { color: isSubscribed ? theme.text : '#fff' }]}>
                  {isSubscribed ? t('home.subscribed') : t('home.subscribe')}
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.iconActionBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
              onPress={handleShare}
            >
              <Feather name="share-2" size={18} color={theme.primary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Tabs */}
        <View style={[styles.tabsContainer, { borderBottomColor: theme.border }]}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'videos' && { borderBottomColor: '#22c55e' }]}
            onPress={() => handleTabChange('videos')}
          >
            <Feather name="video" size={16} color={activeTab === 'videos' ? '#22c55e' : theme.secondaryText} />
            <Text style={[styles.tabText, { color: activeTab === 'videos' ? '#22c55e' : theme.secondaryText }]}>
              {t('channelDetail.lessonsTab', 'Darslar')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tab, activeTab === 'podcasts' && { borderBottomColor: '#22c55e' }]}
            onPress={() => handleTabChange('podcasts')}
          >
            <Feather name="video" size={16} color={activeTab === 'podcasts' ? '#22c55e' : theme.secondaryText} />
            <Text style={[styles.tabText, { color: activeTab === 'podcasts' ? '#22c55e' : theme.secondaryText }]}>
              {t('channelDetail.podcastsTab', 'Podkast')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tab, activeTab === 'reels' && { borderBottomColor: '#22c55e' }]}
            onPress={() => handleTabChange('reels')}
          >
            <Feather name="film" size={16} color={activeTab === 'reels' ? '#22c55e' : theme.secondaryText} />
            <Text style={[styles.tabText, { color: activeTab === 'reels' ? '#22c55e' : theme.secondaryText }]}>
              {t('channelDetail.reelsTab', 'Reels')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tab, activeTab === 'about' && { borderBottomColor: '#22c55e' }]}
            onPress={() => setActiveTab('about')}
          >
            <Feather name="info" size={16} color={activeTab === 'about' ? '#22c55e' : theme.secondaryText} />
            <Text style={[styles.tabText, { color: activeTab === 'about' ? '#22c55e' : theme.secondaryText }]}>
              {t('channelDetail.aboutTab', 'Haqida')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Tab Content */}
        {activeTab === 'videos' && renderVideosTab()}
        {activeTab === 'podcasts' && renderPodcastsTab()}
        {activeTab === 'reels' && renderReelsTab()}
        {activeTab === 'about' && renderAboutTab()}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0b1220',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    position: 'absolute',
    top: 10,
    left: 16,
    zIndex: 10,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bannerContainer: {
    width: '100%',
    height: 185,
    marginTop: 0,
    marginHorizontal: 0,
    borderRadius: 0,
    overflow: 'hidden',
    position: 'relative',
  },
  banner: {
    width: '100%',
    height: '100%',
  },
  bannerGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 90,
  },
  avatarContainer: {
    alignItems: 'center',
    marginTop: -44,
    marginBottom: 8,
    zIndex: 10,
    elevation: 10,
  },
  avatarWrapper: {
    position: 'relative',
    padding: 3.5,
    borderRadius: 46,
    backgroundColor: '#0b1220',
  },
  avatar: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 3,
    borderColor: '#22c55e',
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 24,
    height: 24,
    borderRadius: 16,
    backgroundColor: '#22c55e',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#0b1220',
  },
  infoContainer: {
    paddingHorizontal: 16,
  },
  channelName: {
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 2,
    color: '#22c55e',
  },
  channelSlug: {
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 8,
    color: '#94a3b8',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 10,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1f2937',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 14,
    fontWeight: '900',
    color: '#e5e7eb',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 10.5,
    color: '#94a3b8',
    fontWeight: '600',
  },
  description: {
    fontSize: 12.5,
    lineHeight: 18,
    textAlign: 'center',
    marginBottom: 10,
    color: '#94a3b8',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  subscribeBtn: {
    flex: 1,
    backgroundColor: '#22c55e',
    paddingVertical: 11,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subscribeBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
  },
  iconActionBtn: {
    width: 44,
    height: 44,
    borderRadius: 11,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1f2937',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabsContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#1f2937',
    marginBottom: 10,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabText: {
    fontSize: 10,
    fontWeight: '700',
  },
  tabContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  tabTitle: {
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 16,
    color: '#e5e7eb',
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    marginTop: 12,
    fontSize: 14,
    textAlign: 'center',
  },
  videoGrid: {
    gap: 16,
  },
  videoCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1f2937',
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  videoImageContainer: {
    position: 'relative',
  },
  videoThumb: {
    width: '100%',
    height: 200,
  },
  videoGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    padding: 12,
    flexDirection: 'row',
  },
  videoBadges: {
    flexDirection: 'row',
    gap: 8,
    alignSelf: 'flex-start',
  },
  playButton: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -20 }, { translateY: -20 }],
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  freeBadge: {
    backgroundColor: '#22c55e',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  freeBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
  },
  newBadge: {
    backgroundColor: '#f59e0b',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  newBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
  },
  videoInfo: {
    padding: 16,
  },
  videoTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#e5e7eb',
    marginBottom: 8,
    lineHeight: 22,
  },
  videoMeta: {
    fontSize: 13,
    color: '#94a3b8',
    marginBottom: 12,
    lineHeight: 18,
  },
  courseStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  courseStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  courseStat: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '600',
  },
  coursePriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  coursePrice: {
    fontSize: 15,
    fontWeight: '800',
    color: '#22c55e',
  },
  courseFreeText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#22c55e',
  },
  courseActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  reelsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  reelCard: {
    width: Math.floor((width - 48) / 3),
    aspectRatio: 9 / 15,
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 4,
  },
  reelThumb: {
    width: '100%',
    height: '100%',
  },
  reelGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 8,
  },
  reelPlayIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  reelBottomInfo: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  reelStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  reelViews: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '700',
  },
  reelLikes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  reelLikesText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '700',
  },
  aboutSection: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1f2937',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  aboutHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  aboutSectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#e5e7eb',
  },
  aboutText: {
    fontSize: 13,
    lineHeight: 20,
    color: '#94a3b8',
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  authorAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: '#3b82f6',
  },
  authorInfo: {
    flex: 1,
  },
  authorName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#e5e7eb',
    marginBottom: 4,
  },
  authorBadge: {
    fontSize: 12,
    color: '#60a5fa',
    fontWeight: '600',
  },
  socialLinks: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  socialBtn: {
    flexBasis: '47%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 10,
  },
  badgeChipWrap: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
    marginTop: -8,
  },
  badgeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#22c55e',
    backgroundColor: 'rgba(34,197,94,0.12)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  badgeChipText: {
    color: '#86efac',
    fontSize: 12,
    fontWeight: '700',
  },
  socialText: {
    fontSize: 14,
    fontWeight: '700',
  },
  aboutInfoGrid: {
    gap: 12,
  },
  aboutInfoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  aboutInfoLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94a3b8',
  },
  aboutInfoValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#e5e7eb',
    textAlign: 'right',
    flex: 1,
    marginLeft: 16,
  },
});
