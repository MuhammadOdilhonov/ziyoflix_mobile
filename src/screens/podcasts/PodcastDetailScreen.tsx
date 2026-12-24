import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Pressable,
  Image,
  TextInput,
  ActivityIndicator,
  Alert,
  Modal,
  StatusBar,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import * as ScreenOrientation from 'expo-screen-orientation';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import CompatVideo, { type VideoRef } from '../../components/video/CompatVideo';
import {
  commentOnPodcast,
  getPodcast,
  getPodcastComments,
  ratePodcast,
  resolvePodcastMedia,
  savePodcastProgress,
  setPodcastSaved,
  type Podcast,
  type PodcastComment,
  type PodcastEpisode,
} from '../../services/apiPodcasts';
import { useAuth } from '../../context/AuthContext';
import { recordWatchedSeconds, toggleLocalSavedPodcast } from '../../utils/dailyProgress';

type PlayerMode = 'idle' | 'inline' | 'fullscreen' | 'mini';

function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const mins = Math.floor(sec / 60);
  const secs = Math.floor(sec % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function PodcastDetailScreen() {
  const { theme, isDarkMode } = useTheme();
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();

  const slug: string = route.params?.slug || '';
  const initialPodcast: Podcast | undefined = route.params?.podcast;

  const [podcast, setPodcast] = useState<Podcast | null>(initialPodcast || null);
  const [loading, setLoading] = useState(!initialPodcast);
  const [activeEpisode, setActiveEpisode] = useState<PodcastEpisode | null>(null);
  const [playerMode, setPlayerMode] = useState<PlayerMode>('idle');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [positionSec, setPositionSec] = useState(0);
  const [durationSec, setDurationSec] = useState(0);

  const [saved, setSaved] = useState(Boolean(initialPodcast?.saved));
  const [selectedRating, setSelectedRating] = useState(0);
  const [commentText, setCommentText] = useState('');
  const [comments, setComments] = useState<PodcastComment[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [selectedSeason, setSelectedSeason] = useState<number>(1);

  const videoRef = useRef<VideoRef>(null);
  const resumePositionRef = useRef<number>(0);
  const trackedWatchSecRef = useRef<number>(0);

  const lockLandscape = useCallback(() => {
    try {
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE).catch(() => {});
      StatusBar.setHidden(true);
    } catch {
      // ignore on unsupported environment
    }
  }, []);

  const lockPortrait = useCallback(() => {
    try {
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
      StatusBar.setHidden(false);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    return () => {
      lockPortrait();
    };
  }, [lockPortrait]);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    Promise.all([getPodcast(slug), getPodcastComments(slug)])
      .then(([res, commentList]) => {
        if (!active) return;
        if (res) {
          setPodcast(res);
          setSaved(Boolean(res.saved));
        }
        setComments(commentList || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, language]);

  const episodes = useMemo(() => {
    return [...(podcast?.episodes || [])].sort(
      (a, b) => (a.season ?? 1) - (b.season ?? 1) || a.order - b.order,
    );
  }, [podcast]);

  const showEpisodesSection = useMemo(() => {
    if (!podcast) return false;
    return podcast.type !== 'single' && episodes.length > 1;
  }, [podcast, episodes.length]);

  const seasons = useMemo(() => {
    const s = Array.from(new Set(episodes.map((ep) => ep.season ?? 1)));
    return s.length ? s : [1];
  }, [episodes]);

  const seasonEpisodes = useMemo(
    () => episodes.filter((ep) => (ep.season ?? 1) === selectedSeason),
    [episodes, selectedSeason],
  );

  const openFullscreenPlayer = useCallback(
    (ep?: PodcastEpisode) => {
      const target = ep || activeEpisode || episodes[0];
      if (!target) return;
      if (ep && ep.id !== activeEpisode?.id) {
        resumePositionRef.current = 0;
        setPositionSec(0);
      }
      setActiveEpisode(target);
      setIsPlaying(true);
      setControlsVisible(true);
      setPlayerMode('fullscreen');
      lockLandscape();
    },
    [activeEpisode, episodes, lockLandscape],
  );

  const switchToMiniPlayer = useCallback(() => {
    resumePositionRef.current = positionSec;
    lockPortrait();
    setPlayerMode('mini');
  }, [lockPortrait, positionSec]);

  const switchToInlinePlayer = useCallback(() => {
    resumePositionRef.current = positionSec;
    lockPortrait();
    setPlayerMode('inline');
  }, [lockPortrait, positionSec]);

  const closePlayer = useCallback(() => {
    lockPortrait();
    setIsPlaying(false);
    setPlayerMode('idle');
    setActiveEpisode(null);
    resumePositionRef.current = 0;
    setPositionSec(0);
  }, [lockPortrait]);

  const seekBy = useCallback(
    (deltaSec: number) => {
      const next = Math.max(0, Math.min(durationSec || 99999, positionSec + deltaSec));
      resumePositionRef.current = next;
      setPositionSec(next);
      videoRef.current?.seek?.(next);
    },
    [durationSec, positionSec],
  );

  const handleToggleSave = async () => {
    const next = !saved;
    setSaved(next);
    toggleLocalSavedPodcast(slug, next).catch(() => {});
    try {
      await setPodcastSaved(slug, next);
    } catch {
      if (podcast && podcast.id > 0) {
        setSaved(!next);
        toggleLocalSavedPodcast(slug, !next).catch(() => {});
        Alert.alert('Xatolik', "Saqlab bo'lmadi. Iltimos tizimga kiring.");
      }
    }
  };

  const handleRate = async (value: number) => {
    setSelectedRating(value);
    try {
      await ratePodcast(slug, value);
      Alert.alert('Rahmat', `${value} yulduz baho yuborildi.`);
    } catch {
      if (podcast && podcast.id < 0) {
        Alert.alert('Namuna', `${value} yulduz tanlandi.`);
      } else {
        Alert.alert('Xatolik', 'Baho yuborish uchun tizimga kiring.');
      }
    }
  };

  const handleCommentSubmit = async () => {
    const clean = commentText.trim();
    if (!clean || submitting) return;
    setSubmitting(true);
    const localAuthor =
      [user?.first_name, user?.last_name].filter(Boolean).join(' ').trim() ||
      user?.username ||
      'Siz';
    try {
      const created = await commentOnPodcast(slug, clean);
      setComments((prev) => [
        {
          id: created?.id ?? `c-${Date.now()}`,
          author_name: created?.author_name || localAuthor,
          text: created?.text || clean,
          created_at: created?.created_at || 'Hozirgina',
        },
        ...prev,
      ]);
      setCommentText('');
    } catch {
      if (podcast && podcast.id < 0) {
        setComments((prev) => [
          {
            id: `local-${Date.now()}`,
            author_name: localAuthor,
            text: clean,
            created_at: 'Hozirgina',
          },
          ...prev,
        ]);
        setCommentText('');
      } else {
        Alert.alert('Xatolik', 'Izoh yuborish uchun tizimga kiring.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.safe, styles.center, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </SafeAreaView>
    );
  }

  if (!podcast) {
    return (
      <SafeAreaView style={[styles.safe, styles.center, { backgroundColor: theme.background, padding: 24 }]}>
        <Feather name="video" size={44} color={theme.secondaryText} />
        <Text style={[styles.emptyTitle, { color: theme.text }]}>Podkast topilmadi</Text>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.primaryBtn, { backgroundColor: theme.primary, marginTop: 12, paddingHorizontal: 18 }]}
        >
          <Text style={styles.primaryBtnText}>{t('common.back')}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const coverUri = resolvePodcastMedia(podcast.cover);
  const mediaUri = resolvePodcastMedia(activeEpisode?.media_url);
  const progressPct = durationSec > 0 ? Math.min(100, (positionSec / durationSec) * 100) : 0;

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.safe, { backgroundColor: theme.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: playerMode === 'mini' ? Math.max(insets.bottom, 20) + 110 : Math.max(insets.bottom, 20) + 28,
        }}
      >
        {/* Top Hero / Inline Player */}
        <View style={styles.heroWrap}>
          {playerMode === 'inline' && activeEpisode && mediaUri ? (
            <View style={[styles.playerBox, { paddingTop: insets.top }]}>
              <CompatVideo
                ref={videoRef}
                source={mediaUri}
                paused={!isPlaying}
                muted={isMuted}
                controls={false}
                resizeMode="contain"
                style={styles.videoPlayer}
                onLoad={(meta: { duration?: number }) => {
                  if (meta?.duration) setDurationSec(meta.duration);
                  if (resumePositionRef.current > 0.5) {
                    videoRef.current?.seek?.(resumePositionRef.current);
                  }
                }}
                onProgress={({ currentTime, seekableDuration }) => {
                  setPositionSec(currentTime);
                  if (seekableDuration) setDurationSec(seekableDuration);
                  const whole = Math.floor(currentTime);
                  if (isPlaying && whole - trackedWatchSecRef.current >= 5) {
                    const delta = Math.min(10, whole - trackedWatchSecRef.current);
                    trackedWatchSecRef.current = whole;
                    recordWatchedSeconds(delta).catch(() => {});
                  }
                  if (activeEpisode.id > 0 && seekableDuration && currentTime > 2) {
                    savePodcastProgress(activeEpisode.id, Math.floor(currentTime), Math.floor(seekableDuration));
                  }
                }}
              />
              {/* Inline quick bar */}
              <View style={styles.inlineControlBar}>
                <TouchableOpacity onPress={() => setIsPlaying((p) => !p)} style={styles.inlineCtrlBtn}>
                  <Feather name={isPlaying ? 'pause' : 'play'} size={15} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.inlineTime}>
                  {formatClock(positionSec)} / {formatClock(durationSec)}
                </Text>
                <View style={{ flex: 1 }} />
                <TouchableOpacity onPress={switchToMiniPlayer} style={styles.inlineModeBtn}>
                  <Feather name="minimize-2" size={14} color="#fff" />
                  <Text style={styles.inlineModeText}>Mini</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => openFullscreenPlayer(activeEpisode)} style={styles.inlineModeBtn}>
                  <Feather name="maximize-2" size={14} color="#fff" />
                  <Text style={styles.inlineModeText}>Katta ekran</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={styles.coverHero}>
              {coverUri ? (
                <Image source={{ uri: coverUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
              ) : (
                <LinearGradient
                  colors={['#10b981', '#0f766e']}
                  style={[StyleSheet.absoluteFill, styles.center]}
                >
                  <Feather name="video" size={54} color="rgba(255,255,255,0.88)" />
                </LinearGradient>
              )}
              <LinearGradient colors={['rgba(0,0,0,0.35)', theme.background]} style={StyleSheet.absoluteFill} />
            </View>
          )}

          {/* Top Navigation Bar */}
          <View style={[styles.topOverlayBar, { top: Math.max(insets.top, 10) + 6 }]}>
            <TouchableOpacity style={styles.circleBtn} onPress={() => navigation.goBack()}>
              <Feather name="arrow-left" size={20} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.circleBtn} onPress={handleToggleSave}>
              <Feather name="bookmark" size={19} color={saved ? '#22c55e' : '#fff'} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Podcast Info */}
        <View style={styles.content}>
          <View style={styles.pillsRow}>
            <View style={[styles.pill, { backgroundColor: isDarkMode ? 'rgba(6,182,212,0.16)' : 'rgba(16,185,129,0.14)' }]}>
              <Feather name="video" size={12} color={theme.primary} />
              <Text style={[styles.pillText, { color: theme.primary }]}>Video</Text>
            </View>
            <View style={[styles.pill, { backgroundColor: theme.cardBackground, borderColor: theme.border, borderWidth: 1 }]}>
              <Text style={[styles.pillText, { color: theme.secondaryText }]}>
                {showEpisodesSection ? t('podcastDetail.series', 'Qismli') : t('podcastDetail.single', 'Yakka video')}
              </Text>
            </View>
            {!!podcast.category?.name && (
              <View style={[styles.pill, { backgroundColor: theme.cardBackground, borderColor: theme.border, borderWidth: 1 }]}>
                <Text style={[styles.pillText, { color: theme.secondaryText }]}>{podcast.category.name}</Text>
              </View>
            )}
          </View>

          <Text style={[styles.title, { color: theme.text }]}>{podcast.title}</Text>
          {!!podcast.description && (
            <Text style={[styles.desc, { color: theme.secondaryText }]}>{podcast.description}</Text>
          )}

          {/* Primary Action Buttons */}
          <View style={styles.actionsRow}>
            <TouchableOpacity
              disabled={!episodes.length}
              onPress={() => openFullscreenPlayer(activeEpisode || episodes[0])}
              style={[styles.primaryBtn, { flex: 1, backgroundColor: theme.primary, opacity: episodes.length ? 1 : 0.5 }]}
            >
              <Feather name="play" size={16} color="#fff" />
              <Text style={styles.primaryBtnText}>{t('home.watch')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleToggleSave}
              style={[styles.saveBtn, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
            >
              <Feather name={saved ? 'check' : 'bookmark'} size={16} color={saved ? '#22c55e' : theme.text} />
              <Text style={[styles.saveBtnText, { color: saved ? '#22c55e' : theme.text }]}>
                {saved ? t('podcastDetail.saved', 'Saqlangan') : t('podcastDetail.save', 'Saqlash')}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Channel & Related Course Links */}
          {!!podcast.channel && (
            <TouchableOpacity
              onPress={() =>
                navigation.navigate('ChannelProfile', {
                  slug: podcast.channel?.username || podcast.channel?.slug,
                })
              }
              style={[styles.linkCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
            >
              <View style={[styles.linkIcon, { backgroundColor: 'rgba(16,185,129,0.14)' }]}>
                <Feather name="video" size={18} color="#10b981" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.linkLabel, { color: theme.secondaryText }]}>{t('podcastDetail.authorChannel', 'Muallif kanali')}</Text>
                <Text style={[styles.linkValue, { color: theme.text }]}>
                  {podcast.channel.name || podcast.channel.title}
                </Text>
              </View>
              <Feather name="chevron-right" size={18} color={theme.secondaryText} />
            </TouchableOpacity>
          )}

          {!!podcast.related_course && (
            <TouchableOpacity
              onPress={() => navigation.navigate('CourseDetail', { courseSlug: podcast.related_course?.slug })}
              style={[styles.linkCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
            >
              <View style={[styles.linkIcon, { backgroundColor: 'rgba(59,130,246,0.14)' }]}>
                <Feather name="book-open" size={18} color="#3b82f6" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.linkLabel, { color: theme.secondaryText }]}>Bog'liq kurs</Text>
                <Text style={[styles.linkValue, { color: theme.text }]}>{podcast.related_course.title}</Text>
              </View>
              <Feather name="chevron-right" size={18} color={theme.secondaryText} />
            </TouchableOpacity>
          )}

          {/* Episodes List ONLY when series / more than 1 episode */}
          {showEpisodesSection && (
            <View style={styles.sectionBlock}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('podcastDetail.episodes', 'Epizodlar')} ({episodes.length})</Text>
              {seasons.length > 1 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {seasons.map((s) => (
                    <TouchableOpacity
                      key={s}
                      onPress={() => setSelectedSeason(s)}
                      style={[
                        styles.seasonChip,
                        {
                          backgroundColor: selectedSeason === s ? theme.primary : theme.cardBackground,
                          borderColor: selectedSeason === s ? theme.primary : theme.border,
                        },
                      ]}
                    >
                      <Text style={{ color: selectedSeason === s ? '#fff' : theme.secondaryText, fontWeight: '700', fontSize: 12.5 }}>
                        {s}-mavsum
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}

              <View style={{ gap: 10 }}>
                {seasonEpisodes.map((ep) => {
                  const isCurrent = activeEpisode?.id === ep.id;
                  const pct = Math.round(ep.progress_percent || 0);
                  return (
                    <TouchableOpacity
                      key={ep.id}
                      onPress={() => openFullscreenPlayer(ep)}
                      style={[
                        styles.episodeCard,
                        {
                          backgroundColor: theme.cardBackground,
                          borderColor: isCurrent ? theme.primary : theme.border,
                        },
                      ]}
                    >
                      <View style={[styles.epIndex, { backgroundColor: isCurrent ? theme.primary : theme.secondary }]}>
                        <Feather name={isCurrent ? 'video' : 'play'} size={14} color={isCurrent ? '#fff' : theme.text} />
                      </View>
                      <View style={{ flex: 1, gap: 4 }}>
                        <Text style={[styles.epTitle, { color: theme.text }]}>
                          {ep.order}. {ep.title}
                        </Text>
                        <View style={styles.epMetaRow}>
                          {!!ep.duration && (
                            <Text style={[styles.epMeta, { color: theme.secondaryText }]}>{ep.duration} daq</Text>
                          )}
                          <Text style={[styles.epMeta, { color: theme.primary }]}>{pct}%</Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {/* Rating & Modern Comments Section */}
          <View style={[styles.sectionCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
            <View style={styles.ratingHeaderRow}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('podcastDetail.rating', 'Baholash')}</Text>
              {selectedRating > 0 && (
                <Text style={[styles.ratingSelectedTag, { color: '#facc15' }]}>
                  {selectedRating} / 5 ★
                </Text>
              )}
            </View>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity
                  key={star}
                  onPress={() => handleRate(star)}
                  style={[
                    styles.starBtn,
                    {
                      backgroundColor: selectedRating >= star ? 'rgba(250,204,21,0.16)' : theme.background,
                      borderColor: selectedRating >= star ? '#facc15' : theme.border,
                    },
                  ]}
                >
                  <Feather name="star" size={17} color={selectedRating >= star ? '#facc15' : theme.secondaryText} />
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={[styles.sectionCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
            <View style={styles.commentsHeaderRow}>
              <View style={styles.commentsTitleWrap}>
                <Feather name="message-circle" size={17} color="#10b981" />
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  {t('podcastDetail.comments', 'Izohlar')} ({comments.length})
                </Text>
              </View>
            </View>

            {/* Sleek Inline Pill Composer */}
            <View style={[styles.composerRow, { backgroundColor: theme.background, borderColor: theme.border }]}>
              <View style={styles.composerAvatar}>
                <Text style={styles.composerAvatarLetter}>
                  {(user?.first_name?.[0] || user?.username?.[0] || 'Z').toUpperCase()}
                </Text>
              </View>
              <TextInput
                value={commentText}
                onChangeText={setCommentText}
                placeholder={t('podcastDetail.writeComment', 'Fikringizni yozing...')}
                placeholderTextColor={theme.placeholderText}
                multiline
                maxLength={500}
                style={[styles.commentPillInput, { color: theme.inputText }]}
              />
              <TouchableOpacity
                onPress={handleCommentSubmit}
                disabled={submitting || !commentText.trim()}
                style={[
                  styles.sendCircleBtn,
                  {
                    backgroundColor: commentText.trim() ? '#10b981' : 'rgba(148,163,184,0.22)',
                  },
                ]}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Feather
                    name="send"
                    size={16}
                    color={commentText.trim() ? '#fff' : theme.secondaryText}
                  />
                )}
              </TouchableOpacity>
            </View>

            {/* Comments List */}
            {comments.length > 0 ? (
              <View style={styles.commentsListWrap}>
                {comments.map((c, idx) => {
                  const initials = (c.author_name || 'F').trim()[0]?.toUpperCase() || 'F';
                  return (
                    <View
                      key={String(c.id)}
                      style={[
                        styles.commentItemRow,
                        idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border },
                      ]}
                    >
                      <View style={styles.commentAuthorAvatar}>
                        <Text style={styles.commentAuthorAvatarText}>{initials}</Text>
                      </View>
                      <View style={styles.commentBodyCol}>
                        <View style={styles.commentMetaTop}>
                          <Text style={[styles.commentAuthorName, { color: theme.text }]} numberOfLines={1}>
                            {c.author_name}
                          </Text>
                          {!!c.created_at && (
                            <Text style={[styles.commentTime, { color: theme.secondaryText }]}>
                              {c.created_at}
                            </Text>
                          )}
                        </View>
                        <Text style={[styles.commentBodyText, { color: theme.text }]}>
                          {c.text}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : (
              <View style={styles.emptyCommentsRow}>
                <Feather name="message-square" size={16} color={theme.secondaryText} />
                <Text style={[styles.emptyCommentsText, { color: theme.secondaryText }]}>
                  {t('podcastDetail.emptyComments', "Hozircha izohlar yo'q. Birinchi bo'lib fikr bildiring!")}
                </Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      {/* Rotated Landscape Fullscreen Modal Player */}
      <Modal
        visible={playerMode === 'fullscreen' && Boolean(mediaUri)}
        supportedOrientations={['landscape', 'portrait']}
        statusBarTranslucent
        animationType="fade"
        onRequestClose={switchToMiniPlayer}
      >
        <View style={styles.fsContainer}>
          {mediaUri && (
            <CompatVideo
              ref={videoRef}
              source={mediaUri}
              paused={!isPlaying}
              muted={isMuted}
              controls={false}
              resizeMode="contain"
              style={StyleSheet.absoluteFill}
              onLoad={(meta: { duration?: number }) => {
                if (meta?.duration) setDurationSec(meta.duration);
                if (resumePositionRef.current > 0.5) {
                  videoRef.current?.seek?.(resumePositionRef.current);
                }
              }}
              onProgress={({ currentTime, seekableDuration }) => {
                setPositionSec(currentTime);
                if (seekableDuration) setDurationSec(seekableDuration);
                if (activeEpisode && activeEpisode.id > 0 && seekableDuration && currentTime > 2) {
                  savePodcastProgress(activeEpisode.id, Math.floor(currentTime), Math.floor(seekableDuration));
                }
              }}
            />
          )}

          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setControlsVisible((v) => !v)}
          >
            {controlsVisible && (
              <View style={styles.fsOverlay}>
                {/* Fullscreen Top Controls */}
                <View style={styles.fsTopBar}>
                  <TouchableOpacity onPress={switchToMiniPlayer} style={styles.fsBackBtn}>
                    <Feather name="chevron-down" size={20} color="#fff" />
                    <Text style={styles.fsMiniLabel}>{t('podcastDetail.miniWindow', 'Kichik oyna')}</Text>
                  </TouchableOpacity>

                  <Text style={styles.fsTitle} numberOfLines={1}>
                    {showEpisodesSection && activeEpisode ? activeEpisode.title : podcast.title}
                  </Text>

                  <TouchableOpacity onPress={switchToInlinePlayer} style={styles.fsIconBtn}>
                    <Feather name="smartphone" size={18} color="#fff" />
                  </TouchableOpacity>
                </View>

                {/* Fullscreen Center Playback Controls */}
                <View style={styles.fsCenterRow}>
                  <TouchableOpacity onPress={() => seekBy(-10)} style={styles.fsSeekBtn}>
                    <Feather name="rotate-ccw" size={24} color="#fff" />
                    <Text style={styles.fsSeekLabel}>10s</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setIsPlaying((p) => !p)}
                    style={styles.fsPlayBtn}
                  >
                    <Feather name={isPlaying ? 'pause' : 'play'} size={30} color="#0b1220" />
                  </TouchableOpacity>

                  <TouchableOpacity onPress={() => seekBy(10)} style={styles.fsSeekBtn}>
                    <Feather name="rotate-cw" size={24} color="#fff" />
                    <Text style={styles.fsSeekLabel}>10s</Text>
                  </TouchableOpacity>
                </View>

                {/* Fullscreen Bottom Progress & Controls */}
                <View style={styles.fsBottomBar}>
                  <Text style={styles.fsTime}>
                    {formatClock(positionSec)} / {formatClock(durationSec)}
                  </Text>

                  <View style={styles.fsProgressTrack}>
                    <View style={[styles.fsProgressFill, { width: `${progressPct}%` }]} />
                  </View>

                  <TouchableOpacity onPress={() => setIsMuted((m) => !m)} style={styles.fsIconBtn}>
                    <Feather name={isMuted ? 'volume-x' : 'volume-2'} size={18} color="#fff" />
                  </TouchableOpacity>

                  <TouchableOpacity onPress={switchToMiniPlayer} style={styles.fsIconBtn}>
                    <Feather name="minimize-2" size={18} color="#fff" />
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </Pressable>
        </View>
      </Modal>

      {/* YouTube-style Floating Mini-Player at Bottom */}
      {playerMode === 'mini' && activeEpisode && mediaUri && (
        <View
          style={[
            styles.miniPlayerCard,
            {
              bottom: Math.max(insets.bottom, 12) + 8,
              backgroundColor: '#0f172a',
              borderColor: 'rgba(16, 185, 129, 0.45)',
            },
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => openFullscreenPlayer(activeEpisode)}
            style={styles.miniVideoWrap}
          >
            <CompatVideo
              ref={videoRef}
              source={mediaUri}
              paused={!isPlaying}
              muted={isMuted}
              controls={false}
              resizeMode="cover"
              style={styles.miniVideo}
              onLoad={(meta: { duration?: number }) => {
                if (meta?.duration) setDurationSec(meta.duration);
                if (resumePositionRef.current > 0.5) {
                  videoRef.current?.seek?.(resumePositionRef.current);
                }
              }}
              onProgress={({ currentTime, seekableDuration }) => {
                setPositionSec(currentTime);
                if (seekableDuration) setDurationSec(seekableDuration);
              }}
            />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => openFullscreenPlayer(activeEpisode)}
            style={styles.miniMetaCol}
          >
            <Text style={styles.miniTitle} numberOfLines={1}>
              {showEpisodesSection ? activeEpisode.title : podcast.title}
            </Text>
            <Text style={styles.miniChannel} numberOfLines={1}>
              {podcast.channel?.name || 'ZiyoFlix Video'} • {formatClock(positionSec)}
            </Text>
          </TouchableOpacity>

          <View style={styles.miniActionsRow}>
            <TouchableOpacity
              onPress={() => setIsPlaying((p) => !p)}
              style={styles.miniActionBtn}
            >
              <Feather name={isPlaying ? 'pause' : 'play'} size={18} color="#fff" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => openFullscreenPlayer(activeEpisode)}
              style={styles.miniActionBtn}
            >
              <Feather name="maximize-2" size={16} color="#10b981" />
            </TouchableOpacity>

            <TouchableOpacity onPress={closePlayer} style={styles.miniActionBtn}>
              <Feather name="x" size={18} color="#94a3b8" />
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  heroWrap: { position: 'relative' },
  coverHero: { height: 250, width: '100%' },
  playerBox: { backgroundColor: '#000', width: '100%' },
  videoPlayer: { width: '100%', height: 230, backgroundColor: '#000' },
  inlineControlBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#0f172a',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  inlineCtrlBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#10b981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineTime: { color: '#cbd5e1', fontSize: 12, fontWeight: '600' },
  inlineModeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  inlineModeText: { color: '#fff', fontSize: 11.5, fontWeight: '700' },
  topOverlayBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { padding: 16, gap: 14 },
  pillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  pillText: { fontSize: 12, fontWeight: '700' },
  title: { fontSize: 22, fontWeight: '900', lineHeight: 28 },
  desc: { fontSize: 14, lineHeight: 20 },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
  },
  primaryBtnText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  saveBtnText: { fontWeight: '700', fontSize: 13.5 },
  linkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  linkIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkLabel: { fontSize: 11.5, fontWeight: '600' },
  linkValue: { fontSize: 14, fontWeight: '800', marginTop: 1 },
  sectionBlock: { gap: 10, marginTop: 4 },
  sectionTitle: { fontSize: 17, fontWeight: '800' },
  seasonChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  episodeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  epIndex: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  epTitle: { fontSize: 14, fontWeight: '700' },
  epMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  epMeta: { fontSize: 12, fontWeight: '600' },
  sectionCard: { padding: 14, borderRadius: 18, borderWidth: 1, gap: 12 },
  ratingHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  ratingSelectedTag: { fontSize: 13, fontWeight: '800' },
  starsRow: { flexDirection: 'row', gap: 8 },
  starBtn: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 12, borderWidth: 1 },
  commentsHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  commentsTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 24,
    borderWidth: 1,
  },
  composerAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(16, 185, 129, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  composerAvatarLetter: {
    color: '#10b981',
    fontSize: 13,
    fontWeight: '900',
  },
  commentPillInput: {
    flex: 1,
    minHeight: 34,
    maxHeight: 96,
    fontSize: 14,
    paddingVertical: 4,
  },
  sendCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentsListWrap: {
    marginTop: 2,
  },
  commentItemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 11,
  },
  commentAuthorAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  commentAuthorAvatarText: {
    color: '#38bdf8',
    fontSize: 13.5,
    fontWeight: '800',
  },
  commentBodyCol: {
    flex: 1,
    gap: 3,
  },
  commentMetaTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  commentAuthorName: {
    fontSize: 13.5,
    fontWeight: '800',
    flex: 1,
  },
  commentTime: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  commentBodyText: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  emptyCommentsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
  },
  emptyCommentsText: {
    fontSize: 13,
    fontWeight: '600',
  },
  emptyTitle: { fontSize: 18, fontWeight: '800', marginTop: 12 },

  // Landscape Fullscreen Modal
  fsContainer: { flex: 1, backgroundColor: '#000' },
  fsOverlay: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.42)',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 18,
  },
  fsTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  fsBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  fsMiniLabel: { color: '#fff', fontSize: 13, fontWeight: '700' },
  fsTitle: { flex: 1, color: '#fff', fontSize: 16, fontWeight: '800' },
  fsIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fsCenterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 36,
  },
  fsSeekBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
  },
  fsSeekLabel: { color: '#fff', fontSize: 10, fontWeight: '800', marginTop: 2 },
  fsPlayBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#10b981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fsBottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  fsTime: { color: '#f8fafc', fontSize: 12.5, fontWeight: '700', minWidth: 86 },
  fsProgressTrack: {
    flex: 1,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.28)',
    overflow: 'hidden',
  },
  fsProgressFill: {
    height: '100%',
    backgroundColor: '#10b981',
  },

  // YouTube-style Floating Mini-Player
  miniPlayerCard: {
    position: 'absolute',
    left: 12,
    right: 12,
    borderRadius: 16,
    borderWidth: 1,
    padding: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 16,
  },
  miniVideoWrap: {
    width: 112,
    height: 64,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  miniVideo: {
    width: '100%',
    height: '100%',
  },
  miniMetaCol: {
    flex: 1,
  },
  miniTitle: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
  miniChannel: {
    color: '#94a3b8',
    fontSize: 11.5,
    marginTop: 3,
  },
  miniActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  miniActionBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
