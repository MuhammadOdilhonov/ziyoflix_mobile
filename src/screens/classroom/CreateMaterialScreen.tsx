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
    Switch,
    ActivityIndicator
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import Feather from 'react-native-vector-icons/Feather';
import { classroomAPI } from '../../services/apiClassroom';
import { pickDocument, getFileType, getReadableFileSize } from '../../utils/fileUtils';

export default function CreateMaterialScreen({ navigation, route }) {
    const { theme } = useTheme();
    const { topicId, topicTitle } = route.params;

    const [formData, setFormData] = useState({
        title: '',
        description: '',
        file: null,
        canView: true,
        canDownload: true
    });

    const [loading, setLoading] = useState(false);

    const handleCreateMaterial = async () => {
        if (!formData.title) {
            Alert.alert('Xato', 'Iltimos, material nomini kiriting');
            return;
        }

        setLoading(true);

        const data = {
            title: formData.title,
            description: formData.description,
            allow_view_in_browser: formData.canView,
            allow_download: formData.canDownload
        };

        if (formData.file) {
            data.file = formData.file;
        }

        const result = await classroomAPI.createTopicMaterial(topicId, data);

        setLoading(false);

        if (result.success) {
            Alert.alert('Muvaffaqiyatli', 'Material yaratildi', [
                { text: 'OK', onPress: () => navigation.goBack() }
            ]);
        } else {
            Alert.alert('Xato', result.error || 'Material yaratishda xatolik yuz berdi');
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
                    <Text style={styles.headerTitle}>Material yaratish</Text>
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
                        <Text style={[styles.label, { color: theme.text }]}>Sarlavha *</Text>
                        <TextInput
                            style={[styles.input, { backgroundColor: theme.cardBackground, color: theme.text }]}
                            placeholder="Sarlavha kiriting"
                            placeholderTextColor={theme.secondaryText}
                            value={formData.title}
                            onChangeText={(text) => setFormData({ ...formData, title: text })}
                        />
                    </View>

                    {/* Description */}
                    <View style={styles.inputGroup}>
                        <Text style={[styles.label, { color: theme.text }]}>Tavsif</Text>
                        <TextInput
                            style={[styles.textArea, { backgroundColor: theme.cardBackground, color: theme.text }]}
                            placeholder="Material tavsifi"
                            placeholderTextColor={theme.secondaryText}
                            value={formData.description}
                            onChangeText={(text) => setFormData({ ...formData, description: text })}
                            multiline
                            numberOfLines={5}
                            textAlignVertical="top"
                        />
                    </View>

                    {/* File Attachment */}
                    <View style={styles.inputGroup}>
                        <Text style={[styles.label, { color: theme.text }]}>Fayl *</Text>
                        <TouchableOpacity
                            style={[styles.fileButton, { backgroundColor: theme.cardBackground }]}
                            onPress={async () => {
                                const file = await pickDocument({
                                    allowedMimeTypes: ['*/*'],
                                    multiple: false
                                });

                                if (file) {
                                    console.log('Picked file:', file);
                                    setFormData({ ...formData, file });
                                }
                            }}
                        >
                            <Feather name="upload" size={20} color={theme.primary} />
                            <Text style={{ color: theme.secondaryText, marginLeft: 8 }}>
                                {formData.file ? 'Fayl tanlangan' : 'Faylni tanlash'}
                            </Text>
                        </TouchableOpacity>
                        {formData.file && (
                            <View style={styles.selectedFileContainer}>
                                <View style={styles.fileIconContainer}>
                                    <Feather name={getFileType(formData.file) === 'image' ? 'image' : 'file'} size={20} color={theme.primary} />
                                </View>
                                <View style={styles.fileDetailsContainer}>
                                    <Text style={[styles.fileName, { color: theme.text }]} numberOfLines={1}>
                                        {formData.file.name}
                                    </Text>
                                    <Text style={[styles.fileInfo, { color: theme.secondaryText }]}>
                                        {getReadableFileSize(formData.file.size || 0)}
                                    </Text>
                                </View>
                                <TouchableOpacity
                                    style={styles.removeFileButton}
                                    onPress={() => setFormData({ ...formData, file: null })}
                                >
                                    <Feather name="x" size={18} color={theme.secondaryText} />
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>

                    {/* File Permissions */}
                    <View style={styles.permissionsSection}>
                        <Text style={[styles.sectionTitle, { color: theme.text }]}>O'quvchilar uchun fayl ruxsatlari</Text>

                        <View style={[styles.permissionCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
                            <View style={[styles.permissionItem, { borderBottomColor: theme.border, borderBottomWidth: 1 }]}>
                                <View style={styles.permissionIcon}>
                                    <Feather name="eye" size={20} color={theme.primary} />
                                </View>
                                <View style={styles.permissionTextContainer}>
                                    <Text style={[styles.permissionTitle, { color: theme.text }]}>Platformada ko'rish</Text>
                                    <Text style={[styles.permissionDesc, { color: theme.secondaryText }]}>
                                        O'quvchilar fayllarni brauzerda ko'ra olishadi
                                    </Text>
                                </View>
                                <Switch
                                    value={formData.canView}
                                    onValueChange={(value) => setFormData({ ...formData, canView: value })}
                                    trackColor={{ false: "#767577", true: theme.primary + "50" }}
                                    thumbColor={formData.canView ? theme.primary : "#f4f3f4"}
                                />
                            </View>

                            <View style={styles.permissionItem}>
                                <View style={styles.permissionIcon}>
                                    <Feather name="download" size={20} color={theme.primary} />
                                </View>
                                <View style={styles.permissionTextContainer}>
                                    <Text style={[styles.permissionTitle, { color: theme.text }]}>Yuklab olish</Text>
                                    <Text style={[styles.permissionDesc, { color: theme.secondaryText }]}>
                                        O'quvchilar fayllarni o'z qurilmalariga yuklab olishlari mumkin
                                    </Text>
                                </View>
                                <Switch
                                    value={formData.canDownload}
                                    onValueChange={(value) => setFormData({ ...formData, canDownload: value })}
                                    trackColor={{ false: "#767577", true: theme.primary + "50" }}
                                    thumbColor={formData.canDownload ? theme.primary : "#f4f3f4"}
                                />
                            </View>
                        </View>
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
                        onPress={handleCreateMaterial}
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
    input: {
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
    },
    textArea: {
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
        minHeight: 120,
    },
    fileButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 8,
        padding: 12,
    },
    fileInfo: {
        marginTop: 2,
        fontSize: 12,
    },
    selectedFileContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 12,
        padding: 10,
        borderRadius: 8,
        backgroundColor: 'rgba(0,0,0,0.05)',
    },
    fileIconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0,0,0,0.05)',
        marginRight: 12,
    },
    fileDetailsContainer: {
        flex: 1,
    },
    fileName: {
        fontSize: 14,
        fontWeight: '500',
    },
    removeFileButton: {
        padding: 8,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 12,
    },
    permissionsSection: {
        marginBottom: 24,
    },
    permissionCard: {
        borderRadius: 12,
        borderWidth: 1,
        overflow: 'hidden',
    },
    permissionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
    },
    permissionIcon: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: 'rgba(0,0,0,0.05)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    permissionTextContainer: {
        flex: 1,
        marginRight: 8,
    },
    permissionTitle: {
        fontSize: 15,
        fontWeight: '600',
        marginBottom: 2,
    },
    permissionDesc: {
        fontSize: 12,
        lineHeight: 16,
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
