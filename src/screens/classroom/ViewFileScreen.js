import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ActivityIndicator,
    Dimensions,
    TouchableOpacity,
    Image,
    Alert,
    Platform,
    ScrollView,
    Linking
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as IntentLauncher from 'expo-intent-launcher';
import { useTheme } from '../../context/ThemeContext';
import Toast from '../../components/Toast';

export default function ViewFileScreen({ navigation, route }) {
    const { theme } = useTheme();
    const { fileUrl, fileName, fileType = 'unknown' } = route.params;

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [showToast, setShowToast] = useState(false);
    const [toastMessage, setToastMessage] = useState('');
    const [toastType, setToastType] = useState('info');
    const [imageLoading, setImageLoading] = useState(false);
    const [textContent, setTextContent] = useState('');
    const [loadingText, setLoadingText] = useState(false);

    useEffect(() => {
        if (!fileUrl) {
            setError('Fayl URLi berilmagan');
            return;
        }

        // Auto-open file for documents
        const extension = getFileExtension();
        const type = getFileType();
        
        if (type === 'pdf' || type === 'office') {
            // Automatically try to open the file
            handleOpenInExternalApp();
        }
    }, [fileUrl]);

    // Load text file content
    useEffect(() => {
        const extension = fileName ? fileName.match(/\.([a-zA-Z0-9]+)(?:\?|$)/)?.[1]?.toLowerCase() : '';
        const isTextFile = ['txt', 'text', 'log', 'md', 'json', 'xml', 'csv'].includes(extension || '');
        
        if (isTextFile && fileUrl) {
            setLoadingText(true);
            fetch(fileUrl)
                .then(response => response.text())
                .then(text => {
                    setTextContent(text);
                    setLoadingText(false);
                })
                .catch(error => {
                    console.error('Text load error:', error);
                    setError('Matnni yuklashda xatolik');
                    setLoadingText(false);
                });
        }
    }, [fileUrl, fileName]);

    // Determine file type from URL or fileName
    const getFileExtension = () => {
        const url = fileName || fileUrl;
        const match = url.match(/\.([a-zA-Z0-9]+)(?:\?|$)/);
        return match ? match[1].toLowerCase() : '';
    };

    const getFileType = () => {
        const extension = getFileExtension();
        
        // Image files
        if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'ico'].includes(extension)) {
            return 'image';
        }
        
        // PDF files
        if (extension === 'pdf') {
            return 'pdf';
        }
        
        // Microsoft Office documents
        if (['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'].includes(extension)) {
            return 'office';
        }
        
        // Text files
        if (['txt', 'text', 'log', 'md', 'json', 'xml', 'csv'].includes(extension)) {
            return 'text';
        }
        
        // Video files
        if (['mp4', 'mov', 'avi', 'mkv', 'webm'].includes(extension)) {
            return 'video';
        }
        
        // Audio files
        if (['mp3', 'wav', 'ogg', 'm4a', 'aac'].includes(extension)) {
            return 'audio';
        }
        
        return 'unknown';
    };

    const getMimeType = () => {
        const extension = getFileExtension();
        const mimeTypes = {
            // Documents
            'pdf': 'application/pdf',
            'doc': 'application/msword',
            'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'xls': 'application/vnd.ms-excel',
            'xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'ppt': 'application/vnd.ms-powerpoint',
            'pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
            // Images
            'jpg': 'image/jpeg',
            'jpeg': 'image/jpeg',
            'png': 'image/png',
            'gif': 'image/gif',
            'webp': 'image/webp',
            'bmp': 'image/bmp',
            // Text
            'txt': 'text/plain',
            'json': 'application/json',
            'xml': 'application/xml',
            'csv': 'text/csv',
            // Video
            'mp4': 'video/mp4',
            'mov': 'video/quicktime',
            'avi': 'video/x-msvideo',
            // Audio
            'mp3': 'audio/mpeg',
            'wav': 'audio/wav',
            'ogg': 'audio/ogg',
        };
        
        return mimeTypes[extension] || 'application/octet-stream';
    };

    const handleOpenInExternalApp = async () => {
        try {
            setLoading(true);
            
            const extension = getFileExtension();
            const downloadFileName = fileName || `file.${extension}`;
            const fileUri = `${FileSystem.documentDirectory}${downloadFileName}`;

            // Download file first
            setToastMessage('Fayl yuklanmoqda...');
            setToastType('info');
            setShowToast(true);

            const downloadResult = await FileSystem.downloadAsync(fileUrl, fileUri);
            console.log('File downloaded to:', downloadResult.uri);

            // Open file with appropriate app
            if (Platform.OS === 'android') {
                const contentUri = await FileSystem.getContentUriAsync(downloadResult.uri);
                await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
                    data: contentUri,
                    flags: 1,
                    type: getMimeType(),
                });
            } else {
                // iOS - use Sharing
                await Sharing.shareAsync(downloadResult.uri);
            }

            setLoading(false);
            setToastMessage('Fayl ochildi');
            setToastType('success');
            setShowToast(true);
        } catch (error) {
            console.error('Error opening file:', error);
            setLoading(false);
            setError(`Faylni ochishda xatolik: ${error.message}`);
        }
    };

    const handleDownload = async () => {
        try {
            setLoading(true);
            
            const extension = getFileExtension();
            const downloadFileName = fileName || `download.${extension}`;
            const fileUri = `${FileSystem.documentDirectory}${downloadFileName}`;

            setToastMessage('Fayl yuklanmoqda...');
            setToastType('info');
            setShowToast(true);

            const downloadResult = await FileSystem.downloadAsync(fileUrl, fileUri);
            console.log('File downloaded to:', downloadResult.uri);

            setLoading(false);
            setToastMessage('Fayl yuklab olindi');
            setToastType('success');
            setShowToast(true);

            // Optionally share the file after download
            if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(downloadResult.uri);
            }
        } catch (error) {
            console.error('Download error:', error);
            setLoading(false);
            Alert.alert('Xatolik', 'Faylni yuklab olishda xatolik yuz berdi');
        }
    };

    const handleShareFile = async () => {
        try {
            if (!(await Sharing.isAvailableAsync())) {
                Alert.alert('Xatolik', 'Ulashish bu qurilmada mavjud emas');
                return;
            }

            setLoading(true);
            
            const extension = getFileExtension();
            const shareFileName = fileName || `share.${extension}`;
            const fileUri = `${FileSystem.cacheDirectory}${shareFileName}`;

            const downloadResult = await FileSystem.downloadAsync(fileUrl, fileUri);
            await Sharing.shareAsync(downloadResult.uri);
            
            setLoading(false);
        } catch (error) {
            console.error('Share error:', error);
            setLoading(false);
            Alert.alert('Xatolik', 'Faylni ulashishda xatolik yuz berdi');
        }
    };

    const renderFileViewer = () => {
        const type = getFileType();
        const extension = getFileExtension();

        // Image viewer
        if (type === 'image') {
            return (
                <View style={styles.imageContainer}>
                    {imageLoading && (
                        <View style={[styles.loadingContainer, { backgroundColor: theme.background }]}>
                            <ActivityIndicator size="large" color={theme.primary} />
                            <Text style={[styles.loadingText, { color: theme.text }]}>
                                Rasm yuklanmoqda...
                            </Text>
                        </View>
                    )}
                    <Image
                        source={{ uri: fileUrl }}
                        style={styles.image}
                        resizeMode="contain"
                        onLoadStart={() => setImageLoading(true)}
                        onLoadEnd={() => setImageLoading(false)}
                        onError={(e) => {
                            setImageLoading(false);
                            setError('Rasmni yuklashda xatolik');
                        }}
                    />
                </View>
            );
        }

        // Text file viewer
        if (type === 'text') {
            if (loadingText) {
                return (
                    <View style={[styles.loadingContainer, { backgroundColor: theme.background }]}>
                        <ActivityIndicator size="large" color={theme.primary} />
                        <Text style={[styles.loadingText, { color: theme.text }]}>
                            Matn yuklanmoqda...
                        </Text>
                    </View>
                );
            }

            return (
                <ScrollView 
                    style={[styles.textContainer, { backgroundColor: theme.background }]}
                    contentContainerStyle={styles.textContentContainer}
                >
                    <Text style={[styles.textContent, { color: theme.text }]}>
                        {textContent}
                    </Text>
                </ScrollView>
            );
        }

        // For PDF and Office documents - show info and open button
        if (type === 'pdf' || type === 'office') {
            const docTypeName = type === 'pdf' ? 'PDF hujjat' : 
                               extension === 'docx' || extension === 'doc' ? 'Word hujjat' :
                               extension === 'xlsx' || extension === 'xls' ? 'Excel jadval' :
                               extension === 'pptx' || extension === 'ppt' ? 'PowerPoint taqdimot' : 'Hujjat';

            return (
                <View style={[styles.documentContainer, { backgroundColor: theme.background }]}>
                    <Feather 
                        name={type === 'pdf' ? 'file-text' : 'file'} 
                        size={80} 
                        color={theme.primary} 
                    />
                    <Text style={[styles.documentTitle, { color: theme.text }]}>
                        {fileName || 'Hujjat'}
                    </Text>
                    <Text style={[styles.documentType, { color: theme.textSecondary }]}>
                        {docTypeName}
                    </Text>
                    <Text style={[styles.documentInfo, { color: theme.textSecondary }]}>
                        Faylni ko'rish uchun qurilmangizdagi dasturda ochiladi
                    </Text>
                    <TouchableOpacity
                        style={[styles.openButton, { backgroundColor: theme.primary }]}
                        onPress={handleOpenInExternalApp}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator size="small" color="#fff" />
                        ) : (
                            <>
                                <Feather name="external-link" size={20} color="#fff" style={{ marginRight: 8 }} />
                                <Text style={styles.openButtonText}>Faylni ochish</Text>
                            </>
                        )}
                    </TouchableOpacity>
                </View>
            );
        }

        // For other file types
        return (
            <View style={[styles.documentContainer, { backgroundColor: theme.background }]}>
                <Feather name="file" size={80} color={theme.primary} />
                <Text style={[styles.documentTitle, { color: theme.text }]}>
                    {fileName || 'Fayl'}
                </Text>
                <Text style={[styles.documentInfo, { color: theme.textSecondary }]}>
                    Bu fayl turini ko'rish uchun yuklab oling
                </Text>
                <TouchableOpacity
                    style={[styles.openButton, { backgroundColor: theme.primary }]}
                    onPress={handleDownload}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator size="small" color="#fff" />
                    ) : (
                        <>
                            <Feather name="download" size={20} color="#fff" style={{ marginRight: 8 }} />
                            <Text style={styles.openButtonText}>Yuklab olish</Text>
                        </>
                    )}
                </TouchableOpacity>
            </View>
        );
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
                <Text style={styles.headerTitle} numberOfLines={1}>
                    {fileName || 'Fayl ko\'rish'}
                </Text>
                <View style={styles.rightButtonContainer}>
                    <TouchableOpacity
                        style={styles.actionButton}
                        onPress={handleShareFile}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator size="small" color="#fff" />
                        ) : (
                            <Feather name="share-2" size={22} color="#fff" />
                        )}
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.actionButton}
                        onPress={handleDownload}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator size="small" color="#fff" />
                        ) : (
                            <Feather name="download" size={22} color="#fff" />
                        )}
                    </TouchableOpacity>
                </View>
            </View>

            {error ? (
                <View style={[styles.errorContainer, { backgroundColor: theme.background }]}>
                    <Feather name="alert-circle" size={64} color={theme.error} />
                    <Text style={[styles.errorText, { color: theme.text }]}>{error}</Text>
                    <View style={styles.errorButtonsContainer}>
                        <TouchableOpacity
                            style={[styles.retryButton, { backgroundColor: theme.primary }]}
                            onPress={() => {
                                setError(null);
                                handleOpenInExternalApp();
                            }}
                        >
                            <Feather name="refresh-cw" size={16} color="#fff" style={{ marginRight: 8 }} />
                            <Text style={styles.retryText}>Qayta urinish</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.downloadButton, { backgroundColor: theme.success || '#10b981' }]}
                            onPress={handleDownload}
                            disabled={loading}
                        >
                            {loading ? (
                                <ActivityIndicator size="small" color="#fff" />
                            ) : (
                                <>
                                    <Feather name="download" size={16} color="#fff" style={{ marginRight: 8 }} />
                                    <Text style={styles.retryText}>Yuklab olish</Text>
                                </>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            ) : (
                <View style={styles.fileContainer}>
                    {renderFileViewer()}
                </View>
            )}

            <Toast
                visible={showToast}
                message={toastMessage}
                type={toastType}
                duration={3000}
                onHide={() => setShowToast(false)}
            />
        </View>
    );
}

const { width, height } = Dimensions.get('window');

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 48,
        paddingBottom: 16,
        paddingHorizontal: 16,
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 2,
    },
    backButton: {
        padding: 8,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#fff',
        flex: 1,
        marginHorizontal: 16,
        textAlign: 'center',
    },
    rightButtonContainer: {
        flexDirection: 'row',
    },
    actionButton: {
        padding: 8,
        marginLeft: 8,
    },
    fileContainer: {
        flex: 1,
    },
    imageContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    image: {
        flex: 1,
        width: width,
        height: height - 200,
    },
    textContainer: {
        flex: 1,
    },
    textContentContainer: {
        padding: 16,
    },
    textContent: {
        fontSize: 14,
        lineHeight: 22,
        fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    },
    documentContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    documentTitle: {
        fontSize: 20,
        fontWeight: '600',
        marginTop: 24,
        textAlign: 'center',
    },
    documentType: {
        fontSize: 16,
        marginTop: 8,
        textAlign: 'center',
    },
    documentInfo: {
        fontSize: 14,
        marginTop: 16,
        textAlign: 'center',
        paddingHorizontal: 32,
        lineHeight: 20,
    },
    openButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        paddingHorizontal: 32,
        borderRadius: 12,
        marginTop: 32,
        minWidth: 200,
    },
    openButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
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
    errorContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    errorText: {
        marginTop: 16,
        fontSize: 16,
        textAlign: 'center',
    },
    errorButtonsContainer: {
        flexDirection: 'row',
        marginTop: 24,
        gap: 12,
    },
    retryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 8,
    },
    downloadButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 8,
    },
    retryText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
});
