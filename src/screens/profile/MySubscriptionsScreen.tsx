// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, ActivityIndicator, SafeAreaView } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { getMySubscriptions } from '../../services/apiChannels';
import AppHeader from '../../components/common/AppHeader';

export default function MySubscriptionsScreen() {
    const { theme } = useTheme();
    const { t, language } = useLanguage();
    const navigation = useNavigation();

    const [subscriptions, setSubscriptions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        loadSubscriptions();
    }, [language]);

    const loadSubscriptions = async () => {
        try {
            setLoading(true);
            const data = await getMySubscriptions();
            setSubscriptions(data.results || []);
        } catch (error) {
            console.error('Error loading subscriptions:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const handleRefresh = () => {
        setRefreshing(true);
        loadSubscriptions();
    };

    const renderItem = ({ item }) => (
        <TouchableOpacity
            style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
            onPress={() => navigation.navigate('ChannelProfile', { channel: item })}
        >
            <Image
                source={{ uri: item.avatar || 'https://via.placeholder.com/100' }}
                style={styles.avatar}
            />
            <View style={styles.info}>
                <View style={styles.headerRow}>
                    <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
                        {item.title}
                    </Text>
                    {item.verified && (
                        <Feather name="check-circle" size={14} color="#22c55e" style={{ marginLeft: 4 }} />
                    )}
                </View>
                <Text style={[styles.slug, { color: theme.secondaryText }]} numberOfLines={1}>
                    @{item.slug}
                </Text>
                <Text style={[styles.badge, { color: theme.primary }]}>
                    {item.badge}
                </Text>
            </View>
            <View style={styles.arrow}>
                <Feather name="chevron-right" size={20} color={theme.secondaryText} />
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
            <AppHeader />
            <View style={styles.content}>
                <View style={styles.pageHeader}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Feather name="arrow-left" size={24} color={theme.text} />
                    </TouchableOpacity>
                    <Text style={[styles.pageTitle, { color: theme.text }]}>{t('profile.subscriptions')}</Text>
                </View>

                {loading && !refreshing ? (
                    <View style={styles.center}>
                        <ActivityIndicator size="large" color={theme.primary} />
                    </View>
                ) : (
                    <FlatList
                        data={subscriptions}
                        keyExtractor={(item) => item.id.toString()}
                        renderItem={renderItem}
                        contentContainerStyle={styles.listContent}
                        refreshing={refreshing}
                        onRefresh={handleRefresh}
                        ListEmptyComponent={() => (
                            <View style={styles.emptyContainer}>
                                <Feather name="users" size={48} color={theme.placeholderText} />
                                <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
                                    Siz hali hech qaysi kanalga obuna bo'lmagansiz
                                </Text>
                            </View>
                        )}
                    />
                )}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        flex: 1,
    },
    pageHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    backBtn: {
        marginRight: 12,
    },
    pageTitle: {
        fontSize: 20,
        fontWeight: '700',
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    listContent: {
        padding: 16,
    },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
        marginBottom: 12,
    },
    avatar: {
        width: 60,
        height: 60,
        borderRadius: 30,
        marginRight: 12,
    },
    info: {
        flex: 1,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    title: {
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 2,
    },
    slug: {
        fontSize: 13,
        marginBottom: 4,
    },
    badge: {
        fontSize: 11,
        fontWeight: '600',
        textTransform: 'uppercase',
    },
    arrow: {
        marginLeft: 8,
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 60,
    },
    emptyText: {
        marginTop: 16,
        textAlign: 'center',
        fontSize: 14,
    },
});
