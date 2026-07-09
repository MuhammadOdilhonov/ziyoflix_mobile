// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import Feather from 'react-native-vector-icons/Feather';

export default function ContentTypeSelectionScreen({ navigation, route }) {
    const { theme } = useTheme();
    const { topicId, topicTitle } = route.params;

    const contentTypes = [
        {
            id: 'material',
            title: 'Material',
            description: 'O\'quvchilar o\'qish uchun ma\'lumot, maqola yoki fayl yuklang',
            icon: 'file-text',
            color: '#2196f3',
            route: 'CreateMaterial'
        },
        {
            id: 'assignment',
            title: 'Vazifa',
            description: 'Topshiriq, uy vazifasi yoki loyiha yarating va baholang',
            icon: 'clipboard',
            color: '#f57c00',
            route: 'CreateAssignment'
        },
        {
            id: 'test',
            title: 'Test',
            description: 'Ko\'p variantli test savollaridan iborat test yarating',
            icon: 'help-circle',
            color: '#7b1fa2',
            route: 'CreateTest'
        },
        {
            id: 'question',
            title: 'Savol',
            description: 'O\'quvchilardan javob olish uchun savol yarating',
            icon: 'message-square',
            color: '#9c27b0',
            route: 'CreateQuestion'
        }
    ];

    const handleSelectType = (type) => {
        navigation.navigate(type.route, { topicId, topicTitle });
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <View style={[styles.header, { backgroundColor: theme.primary }]}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => navigation.goBack()}
                >
                    <Feather name="arrow-left" size={24} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Element turini tanlang</Text>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView style={styles.content}>
                <View style={styles.topicContainer}>
                    <Text style={[styles.topicLabel, { color: theme.secondaryText }]}>Mavzu</Text>
                    <Text style={[styles.topicTitle, { color: theme.text }]}>{topicTitle}</Text>
                </View>

                <Text style={[styles.subtitle, { color: theme.secondaryText }]}>
                    Mavzu ichiga qo'shmoqchi bo'lgan element turini tanlang
                </Text>

                <View style={styles.cardsContainer}>
                    {contentTypes.map(type => (
                        <TouchableOpacity
                            key={type.id}
                            style={[styles.card, { backgroundColor: theme.cardBackground }]}
                            onPress={() => handleSelectType(type)}
                        >
                            <View style={[styles.iconContainer, { backgroundColor: type.color + '20' }]}>
                                <Feather name={type.icon} size={32} color={type.color} />
                            </View>
                            <View style={styles.cardContent}>
                                <Text style={[styles.cardTitle, { color: theme.text }]}>{type.title}</Text>
                                <Text style={[styles.cardDescription, { color: theme.secondaryText }]} numberOfLines={2}>
                                    {type.description}
                                </Text>
                            </View>
                            <Feather name="chevron-right" size={24} color={theme.secondaryText} />
                        </TouchableOpacity>
                    ))}
                </View>
            </ScrollView>
        </View>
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
        paddingTop: 48,
        paddingBottom: 16,
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
    },
    backButton: {
        padding: 8,
    },
    headerTitle: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '600',
    },
    content: {
        padding: 16,
        flex: 1,
    },
    topicContainer: {
        marginBottom: 16,
    },
    topicLabel: {
        fontSize: 14,
        marginBottom: 4,
    },
    topicTitle: {
        fontSize: 18,
        fontWeight: '600',
    },
    subtitle: {
        fontSize: 14,
        marginBottom: 24,
    },
    cardsContainer: {
        gap: 16,
    },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderRadius: 12,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    iconContainer: {
        width: 60,
        height: 60,
        borderRadius: 30,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 16,
    },
    cardContent: {
        flex: 1,
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 4,
    },
    cardDescription: {
        fontSize: 14,
    },
});
