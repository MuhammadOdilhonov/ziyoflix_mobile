// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    Image,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    Dimensions,
    StatusBar,
    Animated,
    SafeAreaView
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Feather from '@expo/vector-icons/Feather';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import FontAwesome5 from '@expo/vector-icons/FontAwesome5';
import { LinearGradient } from 'expo-linear-gradient';
import { getMovieDetail } from '../../services/apiMovies';
import { useTheme } from '../../context/ThemeContext';
import { checkLogin } from '../../utils/authUtils';

const { width, height } = Dimensions.get('window');

export default function MovieDetailsScreen() {
    const { theme } = useTheme();
    const navigation = useNavigation();
    const route = useRoute();
    const { movieSlug } = route.params || {};

    const [movie, setMovie] = useState(null);
    const [loading, setLoading] = useState(true);
    const [expandedSeasons, setExpandedSeasons] = useState({});
    const [scrollY] = useState(new Animated.Value(0));
    const [headerOpacity, setHeaderOpacity] = useState(0);

    useEffect(() => {
        StatusBar.setBarStyle('light-content');
        if (movieSlug) {
            loadMovieDetails();
        } else {
            Alert.alert('Xatolik', 'Film identifikatori topilmadi');
        }

        return () => {
            StatusBar.setBarStyle('default');
        };
    }, [movieSlug]);

    const loadMovieDetails = async () => {
        try {
            setLoading(true);
            const result = await getMovieDetail(movieSlug);

            if (result.success) {
                setMovie(result.data);
                if (result.data.type === 'serial' && result.data.grouped_files?.length > 0) {
                    setExpandedSeasons({ [result.data.grouped_files[0].season]: true });
                }
            } else {
                Alert.alert('Xatolik', result.error || 'Film ma\'lumotlarini yuklashda xatolik yuz berdi');
            }
        } catch (error) {
            console.error('Error loading movie details:', error);
            Alert.alert('Xatolik', 'Film ma\'lumotlarini yuklashda xatolik yuz berdi');
        } finally {
            setLoading(false);
        }
    };

    const toggleSeason = (seasonNumber) => {
        setExpandedSeasons(prev => ({
            ...prev,
            [seasonNumber]: !prev[seasonNumber]
        }));
    };

    const playVideo = async (episode = null) => {
        const isLogged = await checkLogin(navigation);
        if (!isLogged) return;

        if (movie.type === 'movie') {
            // Film fayllari yassi (flat) yoki serial kabi `episodes` ichida bo'lishi mumkin — ikkalasini ham qo'llab-quvvatlaymiz
            const first = movie.grouped_files?.[0];
            const candidates = first?.episodes?.length ? first.episodes : (movie.grouped_files || []);
            const movieFile = candidates.find(f => !f.is_trailer && f.hls_playlist_url)
                || candidates.find(f => f.hls_playlist_url);

            if (movieFile?.hls_playlist_url) {
                navigation.navigate('MovieVideo', {
                    title: movie.title,
                    videoUrl: movieFile.hls_playlist_url,
                    isMovie: true,
                    movieData: movie
                });
            } else {
                Alert.alert('Xatolik', 'Video fayl topilmadi');
            }
        } else if (episode && episode.hls_playlist_url) {
            navigation.navigate('MovieVideo', {
                title: `${movie.title} - ${episode.season} fasl ${episode.episode} qism`,
                videoUrl: episode.hls_playlist_url,
                isMovie: false,
                episode: episode,
                movieData: movie
            });
        } else {
            Alert.alert('Xatolik', 'Video fayl topilmadi');
        }
    };

    const playTrailer = (file) => {
        if (!file?.hls_playlist_url) return;
        navigation.navigate('MovieVideo', {
            title: `${movie.title} — Treyler`,
            videoUrl: file.hls_playlist_url,
            isMovie: true,
            movieData: movie,
        });
    };

    const handleScroll = Animated.event(
        [{ nativeEvent: { contentOffset: { y: scrollY } } }],
        {
            useNativeDriver: false,
            listener: (event) => {
                const offsetY = event.nativeEvent.contentOffset.y;
                const opacity = Math.min(offsetY / 150, 1);
                setHeaderOpacity(opacity);
            }
        }
    );

    const renderSeasonAccordion = (seasonData) => {
        const isExpanded = expandedSeasons[seasonData.season];

        return (
            <View key={seasonData.season} style={[styles.seasonContainer, { backgroundColor: theme.cardBackground }]}>
                <TouchableOpacity
                    style={[styles.seasonHeader, { backgroundColor: theme.cardBackground }]}
                    onPress={() => toggleSeason(seasonData.season)}
                    activeOpacity={0.7}
                >
                    <View style={[styles.seasonLeftContent, { borderColor: theme.border }]}>
                        <MaterialIcons name="tv" size={20} color="#10b981" />
                        <View style={[styles.seasonInfo, { borderColor: theme.border }]}>
                            <Text style={[styles.seasonTitle, { color: theme.text }]}>{seasonData.season} fasl</Text>
                            <Text style={[styles.episodeCount, { color: theme.text }]}>{seasonData.episodes.length} qism</Text>
                        </View>
                    </View>
                    <Animated.View>
                        <MaterialIcons
                            name={isExpanded ? "keyboard-arrow-up" : "keyboard-arrow-down"}
                            size={26}
                            color="#10b981"
                        />
                    </Animated.View>
                </TouchableOpacity>

                {isExpanded && (
                    <View style={[styles.episodesList, { backgroundColor: theme.cardBackground }]}>
                        {seasonData.episodes.map((episode, idx) => (
                            <TouchableOpacity
                                key={episode.id}
                                style={[
                                    styles.episodeItem,
                                    idx === seasonData.episodes.length - 1 && styles.lastEpisode
                                ]}
                                onPress={() => playVideo(episode)}
                                activeOpacity={0.7}
                            >
                                <View style={[styles.episodeBadge, { backgroundColor: theme.cardBackground }]}>
                                    <Text style={[styles.episodeNumber, { color: theme.text }]}>{episode.episode}</Text>
                                </View>

                                <View style={[styles.episodeContent, { borderColor: theme.border }]}>
                                    <Text style={[styles.episodeTitle, { color: theme.text }]} numberOfLines={1}>
                                        {episode.title || `Qism ${episode.episode}`}
                                    </Text>
                                    <View style={[styles.episodeMeta, { borderColor: theme.border }]}>
                                        <FontAwesome5 name="clock" size={11} color="#9ca3af" />
                                        <Text style={[styles.episodeMetaText, { color: theme.text }]}>
                                            {episode.duration ? `${episode.duration} min` : 'Davomiyligi noma\'lum'}
                                        </Text>
                                    </View>
                                </View>

                                <View style={[styles.playIconContainer, { backgroundColor: theme.cardBackground }]}>
                                    <MaterialIcons name="play-arrow" size={18} color="#fff" />
                                </View>
                            </TouchableOpacity>
                        ))}
                    </View>
                )}
            </View>
        );
    };

    if (loading) {
        return (
            <View style={styles.container}>
                <StatusBar barStyle="light-content" backgroundColor="#000" />
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#10b981" />
                    <Text style={styles.loadingText}>Film ma'lumotlari yuklanmoqda...</Text>
                </View>
            </View>
        );
    }

    if (!movie) {
        return (
            <View style={styles.container}>
                <StatusBar barStyle="light-content" backgroundColor="#000" />
                <View style={styles.errorContainer}>
                    <MaterialIcons name="error-outline" size={64} color="#10b981" />
                    <Text style={styles.errorText}>Film ma'lumotlari topilmadi</Text>
                    <TouchableOpacity style={styles.retryButton} onPress={loadMovieDetails}>
                        <LinearGradient colors={['#10b981', '#06b6d4']} style={styles.retryGradient}>
                            <Text style={styles.retryButtonText}>Qayta urinish</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    // Film fayl ma'lumotlarini ajratib olish (yassi yoki episodes ichida)
    const firstGroup = movie.grouped_files?.[0];
    const flatFiles = firstGroup?.episodes?.length ? firstGroup.episodes : (movie.grouped_files || []);
    const primaryFile = flatFiles.find(f => !f.is_trailer && f.hls_playlist_url) || flatFiles[0];
    const trailerFile = flatFiles.find(f => f.is_trailer && f.hls_playlist_url);
    const movieDuration = movie.type === 'movie' ? primaryFile?.duration : null;
    const quality = primaryFile?.quality;
    const fileLanguage = primaryFile?.language_name;
    const ratingValue = movie.average_rating ?? (movie.imdb_rating ? parseFloat(movie.imdb_rating) : null);
    const totalEpisodes = movie.type === 'serial'
        ? (movie.grouped_files || []).reduce((sum, s) => sum + (s.episodes?.length || 0), 0)
        : 0;

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

            {/* Animated Header */}
            <Animated.View style={[styles.animatedHeader, { opacity: headerOpacity }]}>
                <TouchableOpacity style={styles.headerBackButton} onPress={() => navigation.goBack()}>
                    <Feather name="arrow-left" size={24} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.headerTitle} numberOfLines={1}>{movie.title}</Text>
                <View style={styles.headerSpacer} />
            </Animated.View>

            <Animated.ScrollView
                showsVerticalScrollIndicator={false}
                onScroll={handleScroll}
                scrollEventThrottle={16}
            >
                {/* Hero Banner */}
                <View style={styles.heroBanner}>
                    <View style={styles.bannerImage}>
                        <Image
                            source={{ uri: movie.cover || movie.poster }}
                            style={StyleSheet.absoluteFillObject}
                            resizeMode="cover"
                        />
                        <LinearGradient
                            colors={['transparent', 'rgba(10,10,10,0.5)', 'rgba(10,10,10,0.95)']}
                            style={styles.bannerGradient}
                        >
                            <TouchableOpacity
                                style={styles.backButton}
                                onPress={() => navigation.goBack()}
                            >
                                <View style={styles.backButtonInner}>
                                    <Feather name="arrow-left" size={22} color="#fff" />
                                </View>
                            </TouchableOpacity>

                            <View style={styles.bannerContent}>
                                <View style={styles.movieInfoContainer}>
                                    {/* Poster */}
                                    <View style={styles.posterWrapper}>
                                        <View style={styles.posterShadow}>
                                            <View style={styles.posterImage}>
                                                <Image
                                                    source={{ uri: movie.poster || movie.cover }}
                                                    style={StyleSheet.absoluteFillObject}
                                                    resizeMode="cover"
                                                />
                                                <LinearGradient
                                                    colors={['transparent', 'rgba(0,0,0,0.3)']}
                                                    style={styles.posterGradient}
                                                >
                                                    <View style={[
                                                        styles.typeBadge,
                                                        { backgroundColor: movie.type === 'serial' ? 'rgba(59,130,246,0.9)' : 'rgba(16,185,129,0.9)' }
                                                    ]}>
                                                        <MaterialIcons
                                                            name={movie.type === 'serial' ? 'tv' : 'movie'}
                                                            size={12}
                                                            color="#fff"
                                                        />
                                                        <Text style={styles.typeBadgeText}>
                                                            {movie.type === 'serial' ? 'SERIAL' : 'FILM'}
                                                        </Text>
                                                    </View>
                                                </LinearGradient>
                                            </View>
                                        </View>
                                    </View>

                                    {/* Movie Info */}
                                    <View style={styles.movieInfo}>
                                        <Text style={styles.movieTitle} numberOfLines={3}>{movie.title}</Text>

                                        <View style={styles.ratingContainer}>
                                            {ratingValue ? (
                                                <View style={styles.ratingBox}>
                                                    <FontAwesome5 name="star" size={16} color="#facc15" />
                                                    <Text style={styles.ratingText}>
                                                        {ratingValue.toFixed(1)}
                                                    </Text>
                                                </View>
                                            ) : null}
                                            {movie.imdb_rating ? (
                                                <View style={styles.imdbBox}>
                                                    <Text style={styles.imdbLabel}>IMDb</Text>
                                                    <Text style={styles.imdbText}>{movie.imdb_rating}</Text>
                                                </View>
                                            ) : null}
                                        </View>

                                        <View style={styles.movieMeta}>
                                            {movie.release_date && (
                                                <View style={styles.metaItem}>
                                                    <Feather name="calendar" size={13} color="#cbd5e1" />
                                                    <Text style={styles.metaText}>{String(movie.release_date).slice(0, 4)}</Text>
                                                </View>
                                            )}

                                            {movieDuration ? (
                                                <View style={styles.metaItem}>
                                                    <Feather name="clock" size={13} color="#cbd5e1" />
                                                    <Text style={styles.metaText}>{movieDuration} min</Text>
                                                </View>
                                            ) : null}

                                            {movie.type === 'serial' && movie.total_seasons > 0 ? (
                                                <View style={styles.metaItem}>
                                                    <MaterialIcons name="tv" size={13} color="#cbd5e1" />
                                                    <Text style={styles.metaText}>{movie.total_seasons} fasl</Text>
                                                </View>
                                            ) : null}

                                            {quality ? (
                                                <View style={styles.metaItem}>
                                                    <Feather name="film" size={13} color="#cbd5e1" />
                                                    <Text style={styles.metaText}>{String(quality).split(',')[0]}</Text>
                                                </View>
                                            ) : null}

                                            {fileLanguage ? (
                                                <View style={styles.metaItem}>
                                                    <Feather name="globe" size={13} color="#cbd5e1" />
                                                    <Text style={styles.metaText}>{fileLanguage}</Text>
                                                </View>
                                            ) : null}
                                        </View>

                                        {/* Play / Trailer buttons */}
                                        <View style={styles.actionRow}>
                                            {movie.type === 'movie' && (
                                                <TouchableOpacity
                                                    style={styles.playButton}
                                                    onPress={() => playVideo()}
                                                    activeOpacity={0.85}
                                                >
                                                    <LinearGradient
                                                        colors={['#10b981', '#06b6d4']}
                                                        start={{ x: 0, y: 0 }}
                                                        end={{ x: 1, y: 1 }}
                                                        style={styles.playButtonGradient}
                                                    >
                                                        <MaterialIcons name="play-arrow" size={24} color="#fff" />
                                                        <Text style={styles.playButtonText}>Ko'rish</Text>
                                                    </LinearGradient>
                                                </TouchableOpacity>
                                            )}

                                            {trailerFile ? (
                                                <TouchableOpacity
                                                    style={styles.trailerButton}
                                                    onPress={() => playTrailer(trailerFile)}
                                                    activeOpacity={0.85}
                                                >
                                                    <Feather name="film" size={16} color="#10b981" />
                                                    <Text style={styles.trailerButtonText}>Treyler</Text>
                                                </TouchableOpacity>
                                            ) : null}
                                        </View>
                                    </View>
                                </View>
                            </View>
                        </LinearGradient>
                    </View>
                </View>

                {/* Content Container */}
                <View style={[styles.contentContainer, { backgroundColor: theme.background }]}>
                    {/* Description Section */}
                    {movie.description && (
                        <View style={styles.section}>
                            <Text style={[styles.sectionTitle, { color: theme.text }]}>Tavsif</Text>
                            <View style={styles.descriptionBox}>
                                <Text style={[styles.description, { color: theme.text }]}>{movie.description}</Text>
                            </View>
                        </View>
                    )}

                    {/* Movie Info Section */}
                    <View style={styles.section}>
                        <Text style={[styles.sectionTitle, { color: theme.text }]}>Ma'lumotlar</Text>
                        <View style={styles.infoGrid}>
                            {movie.director && (
                                <View style={styles.infoRow}>
                                    <View style={styles.infoIconBox}>
                                        <FontAwesome5 name="user-tie" size={14} color="#10b981" />
                                    </View>
                                    <View style={styles.infoContent}>
                                        <Text style={[styles.infoLabel, { color: theme.text }]}>Rejissyor</Text>
                                        <Text style={[styles.infoValue, { color: theme.text }]}>{movie.director}</Text>
                                    </View>
                                </View>
                            )}

                            {movie.actors && (
                                <View style={styles.infoRow}>
                                    <View style={styles.infoIconBox}>
                                        <FontAwesome5 name="users" size={14} color="#10b981" />
                                    </View>
                                    <View style={styles.infoContent}>
                                        <Text style={[styles.infoLabel, { color: theme.text }]}>Aktyorlar</Text>
                                        <Text style={[styles.infoValue, { color: theme.text }]}>{movie.actors}</Text>
                                    </View>
                                </View>
                            )}

                            {movie.country && (
                                <View style={styles.infoRow}>
                                    <View style={styles.infoIconBox}>
                                        <FontAwesome5 name="globe" size={14} color="#10b981" />
                                    </View>
                                    <View style={styles.infoContent}>
                                        <Text style={[styles.infoLabel, { color: theme.text }]}>Mamlakat</Text>
                                        <Text style={[styles.infoValue, { color: theme.text }]}>{movie.country}</Text>
                                    </View>
                                </View>
                            )}

                            {movie.languages_list?.length > 0 && (
                                <View style={styles.infoRow}>
                                    <View style={styles.infoIconBox}>
                                        <FontAwesome5 name="language" size={14} color="#10b981" />
                                    </View>
                                    <View style={styles.infoContent}>
                                        <Text style={[styles.infoLabel, { color: theme.text }]}>Tillar</Text>
                                        <Text style={[styles.infoValue, { color: theme.text }]}>{movie.languages_list.map(l => l.name).join(', ')}</Text>
                                    </View>
                                </View>
                            )}

                            {movie.categories?.length > 0 && (
                                <View style={styles.infoRow}>
                                    <View style={styles.infoIconBox}>
                                        <MaterialIcons name="category" size={14} color="#10b981" />
                                    </View>
                                    <View style={styles.infoContent}>
                                        <Text style={[styles.infoLabel, { color: theme.text }]}>Janrlar</Text>
                                        <Text style={[styles.infoValue, { color: theme.text }]}>{movie.categories.join(', ')}</Text>
                                    </View>
                                </View>
                            )}
                        </View>
                    </View>

                    {/* Episodes Section */}
                    {movie.type === 'serial' && movie.grouped_files?.length > 0 && (
                        <View style={styles.section}>
                            <Text style={[styles.sectionTitle, { color: theme.text }]}>
                                Qismlar{totalEpisodes > 0 ? ` (${totalEpisodes})` : ''}
                            </Text>
                            {movie.grouped_files.map(renderSeasonAccordion)}
                        </View>
                    )}

                    <View style={{ height: 40 }} />
                </View>
            </Animated.ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0a0a0a',
    },

    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
        marginTop: 16,
    },
    errorContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 32,
    },
    errorText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '600',
        textAlign: 'center',
        marginTop: 16,
    },
    retryButton: {
        borderRadius: 25,
        overflow: 'hidden',
        marginTop: 24,
    },
    retryGradient: {
        paddingHorizontal: 32,
        paddingVertical: 14,
    },
    retryButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
        textAlign: 'center',
    },

    animatedHeader: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 80,
        backgroundColor: 'rgba(10,10,10,0.95)',
        flexDirection: 'row',
        alignItems: 'center',
        paddingBottom: 12,
        paddingHorizontal: 16,
        zIndex: 1000,
        paddingTop: StatusBar.currentHeight || 44,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,107,157,0.15)',
    },
    headerBackButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,107,157,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitle: {
        flex: 1,
        color: '#fff',
        fontSize: 18,
        fontWeight: '700',
        marginLeft: 16,
    },
    headerSpacer: {
        width: 40,
    },

    heroBanner: {
        width: '100%',
        height: 350,
        marginTop: StatusBar.currentHeight || 0,
    },
    bannerImage: {
        flex: 1,
    },
    bannerGradient: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    backButton: {
        position: 'absolute',
        top: (StatusBar.currentHeight || 44) + 12,
        left: 16,
        zIndex: 100,
    },
    backButtonInner: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
    },
    bannerContent: {
        padding: 24,
        paddingBottom: 40,
    },
    movieInfoContainer: {
        flexDirection: 'row',
        gap: 16,
        alignItems: 'flex-start',
    },
    posterWrapper: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.4,
        shadowRadius: 15,
        elevation: 12,
    },
    posterShadow: {
        borderRadius: 14,
        overflow: 'hidden',
        borderWidth: 2,
        borderColor: 'rgba(255,107,157,0.3)',
    },
    posterImage: {
        width: 110,
        height: 165,
        borderRadius: 12,
        overflow: 'hidden',
    },
    posterGradient: {
        flex: 1,
        justifyContent: 'flex-start',
        padding: 8,
    },
    typeBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        gap: 4,
        alignSelf: 'flex-start',
    },
    typeBadgeText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: '700',
    },
    movieInfo: {
        flex: 1,
    },
    movieTitle: {
        fontSize: 22,
        fontWeight: '900',
        color: '#fff',
        marginBottom: 8,
        textShadowColor: 'rgba(0,0,0,0.9)',
        textShadowOffset: { width: 0, height: 2 },
        textShadowRadius: 4,
    },
    ratingContainer: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 12,
    },
    ratingBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: 'rgba(250,204,21,0.15)',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: 'rgba(250,204,21,0.3)',
    },
    ratingText: {
        color: '#facc15',
        fontSize: 14,
        fontWeight: '700',
    },
    movieMeta: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 14,
    },
    metaItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 6,
        backgroundColor: 'rgba(255,255,255,0.08)',
        borderRadius: 6,
    },
    metaText: {
        color: '#cbd5e1',
        fontSize: 12,
        fontWeight: '600',
    },
    playButton: {
        borderRadius: 24,
        overflow: 'hidden',
    },
    playButtonGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 28,
        paddingVertical: 12,
        gap: 8,
    },
    playButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
    },
    actionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        flexWrap: 'wrap',
    },
    trailerButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 18,
        paddingVertical: 12,
        borderRadius: 24,
        borderWidth: 1.5,
        borderColor: '#10b981',
        backgroundColor: 'rgba(16,185,129,0.1)',
    },
    trailerButtonText: {
        color: '#10b981',
        fontSize: 15,
        fontWeight: '700',
    },
    imdbBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: 'rgba(245,197,24,0.18)',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: 'rgba(245,197,24,0.35)',
    },
    imdbLabel: {
        color: '#f5c518',
        fontSize: 11,
        fontWeight: '900',
        letterSpacing: 0.5,
    },
    imdbText: {
        color: '#fde68a',
        fontSize: 14,
        fontWeight: '700',
    },

    contentContainer: {
        backgroundColor: '#0a0a0a',
    },
    section: {
        paddingHorizontal: 20,
        marginBottom: 32,
        marginTop: 12,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: '#fff',
        marginBottom: 14,
        letterSpacing: 0.5,
    },
    descriptionBox: {
        backgroundColor: 'rgba(255,107,157,0.08)',
        padding: 14,
        borderRadius: 12,
        borderLeftWidth: 4,
        borderLeftColor: '#10b981',
        borderWidth: 1,
        borderColor: 'rgba(255,107,157,0.15)',
    },
    description: {
        fontSize: 14,
        lineHeight: 22,
        color: '#d1d5db',
    },

    infoGrid: {
        gap: 12,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
        backgroundColor: 'rgba(255,255,255,0.04)',
        padding: 12,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,107,157,0.1)',
    },
    infoIconBox: {
        width: 36,
        height: 36,
        borderRadius: 8,
        backgroundColor: 'rgba(255,107,157,0.15)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    infoContent: {
        flex: 1,
        paddingTop: 2,
    },
    infoLabel: {
        fontSize: 11,
        fontWeight: '600',
        color: '#9ca3af',
        marginBottom: 3,
        textTransform: 'uppercase',
        letterSpacing: 0.3,
    },
    infoValue: {
        fontSize: 14,
        fontWeight: '500',
        color: '#e5e7eb',
    },

    seasonContainer: {
        backgroundColor: 'rgba(255,107,157,0.08)',
        borderRadius: 12,
        marginBottom: 12,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(255,107,157,0.15)',
    },
    seasonHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        backgroundColor: 'rgba(255,107,157,0.1)',
    },
    seasonLeftContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        flex: 1,
    },
    seasonInfo: {
        flex: 1,
    },
    seasonTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#fff',
        marginBottom: 2,
    },
    episodeCount: {
        fontSize: 12,
        fontWeight: '500',
        color: '#cbd5e1',
    },
    episodesList: {
        paddingHorizontal: 12,
        paddingVertical: 10,
        gap: 8,
        backgroundColor: 'rgba(0,0,0,0.2)',
    },
    episodeItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: 'rgba(255,255,255,0.05)',
        padding: 12,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,107,157,0.12)',
    },
    lastEpisode: {
        marginBottom: 0,
    },
    episodeBadge: {
        width: 32,
        height: 32,
        borderRadius: 6,
        backgroundColor: 'rgba(255,107,157,0.25)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    episodeNumber: {
        fontSize: 12,
        fontWeight: '700',
        color: '#10b981',
    },
    episodeContent: {
        flex: 1,
    },
    episodeTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#fff',
        marginBottom: 4,
    },
    episodeMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
    },
    episodeMetaText: {
        fontSize: 11,
        fontWeight: '500',
        color: '#9ca3af',
    },
    playIconContainer: {
        width: 32,
        height: 32,
        borderRadius: 6,
        backgroundColor: 'rgba(255,107,157,0.3)',
        justifyContent: 'center',
        alignItems: 'center',
    },
});