// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ActivityIndicator
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import Feather from 'react-native-vector-icons/Feather';
import { classroomAPI } from '../../services/apiClassroom';

export default function CreateQuestionScreen({ navigation, route }) {
    const { theme } = useTheme();
    const { topicId, topicTitle } = route.params;

    const [formData, setFormData] = useState({
        title: '',
        description: ''
    });

    const [loading, setLoading] = useState(false);

    const handleCreateQuestion = async () => {
        if (!formData.title) {
            Alert.alert('Xato', 'Iltimos, savolni kiriting');
            return;
        }

        setLoading(true);
        try {
            const result = await classroomAPI.createTopicQuestion(topicId, {
                title: formData.title,
                description: formData.description
            });

            setLoading(false);

            if (result.success) {
                Alert.alert('Muvaffaqiyatli', 'Savol yaratildi', [
                    { text: 'OK', onPress: () => navigation.goBack() }
                ]);
            } else {
                Alert.alert('Xato', result.error || 'Savol yaratishda xatolik');
            }
        } catch (error) {
            setLoading(false);
            Alert.alert('Xato', 'Savol yaratishda xatolik');
            console.error('Create question error:', error);
        }
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={{ flex: 1 }}
        >
            <View style={[styles.container, { backgroundColor: theme.background }]}>
                <View style={[styles.header, { backgroundColor: theme.primary }]}>
                    <TouchableOpacity
                        style={styles.backButton}
                        onPress={() => navigation.goBack()}
                    >
                        <Feather name="arrow-left" size={24} color="#fff" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Savol yaratish</Text>
                    <View style={{ width: 24 }} />
                </View>

                <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                    {/* Topic info */}
                    <View style={styles.topicContainer}>
                        <Text style={[styles.topicLabel, { color: theme.secondaryText }]}>Mavzu</Text>
                        <Text style={[styles.topicTitle, { color: theme.text }]}>{topicTitle}</Text>
                    </View>

                    {/* Title */}
                    <View style={styles.inputGroup}>
                        <Text style={[styles.label, { color: theme.text }]}>Savol *</Text>
                        <TextInput
                            style={[styles.textArea, { backgroundColor: theme.cardBackground, color: theme.text }]}
                            placeholder="O'quvchinlarga savol bering..."
                            placeholderTextColor={theme.secondaryText}
                            value={formData.title}
                            onChangeText={(text) => setFormData({ ...formData, title: text })}
                            multiline
                            numberOfLines={5}
                            textAlignVertical="top"
                        />
                    </View>

                    {/* Description */}
                    <View style={styles.inputGroup}>
                        <Text style={[styles.label, { color: theme.text }]}>Qo'shimcha ma'lumot</Text>
                        <TextInput
                            style={[styles.textArea, { backgroundColor: theme.cardBackground, color: theme.text }]}
                            placeholder="Qo'shimcha ma'lumot kiriting (ixtiyoriy)"
                            placeholderTextColor={theme.secondaryText}
                            value={formData.description}
                            onChangeText={(text) => setFormData({ ...formData, description: text })}
                            multiline
                            numberOfLines={3}
                            textAlignVertical="top"
                        />
                    </View>

                    <View style={styles.infoBox}>
                        <Feather name="info" size={20} color={theme.primary} style={styles.infoIcon} />
                        <Text style={[styles.infoText, { color: theme.secondaryText }]}>
                            Savol yaratilgandan so'ng, o'quvchilar uni ko'rib javob berishlari mumkin.
                            Barcha javoblarni Savollar bo'limida ko'rishingiz mumkin.
                        </Text>
                    </View>
                </ScrollView>

                <View style={[styles.footer, { backgroundColor: theme.cardBackground, borderTopColor: theme.border }]}>
                    <TouchableOpacity
                        style={[styles.cancelButton, { borderColor: theme.border }]}
                        onPress={() => navigation.goBack()}
                    >
                        <Text style={[styles.cancelButtonText, { color: theme.text }]}>Bekor qilish</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.submitButton, { backgroundColor: theme.primary }]}
                        onPress={handleCreateQuestion}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#fff" size="small" />
                        ) : (
                            <Text style={styles.submitButtonText}>Saqlash va yuborish</Text>
                        )}
                    </TouchableOpacity>
                </View>
            </View>
        </KeyboardAvoidingView>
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
        marginBottom: 20,
    },
    topicLabel: {
        fontSize: 14,
        marginBottom: 4,
    },
    topicTitle: {
        fontSize: 18,
        fontWeight: '600',
    },
    inputGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 16,
        fontWeight: '500',
        marginBottom: 8,
    },
    textArea: {
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
        minHeight: 120,
    },
    infoBox: {
        backgroundColor: 'rgba(33, 150, 243, 0.1)',
        borderRadius: 8,
        padding: 16,
        marginBottom: 20,
        flexDirection: 'row',
    },
    infoIcon: {
        marginRight: 12,
    },
    infoText: {
        flex: 1,
        fontSize: 14,
        lineHeight: 20,
    },
    footer: {
        flexDirection: 'row',
        padding: 16,
        borderTopWidth: 1,
    },
    cancelButton: {
        flex: 1,
        borderWidth: 1,
        borderRadius: 8,
        padding: 14,
        marginRight: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cancelButtonText: {
        fontSize: 16,
        fontWeight: '600',
    },
    submitButton: {
        flex: 2,
        borderRadius: 8,
        padding: 14,
        alignItems: 'center',
        justifyContent: 'center',
    },
    submitButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
});
