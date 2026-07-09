// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useState, useEffect, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    Linking,
    Modal
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import Feather from 'react-native-vector-icons/Feather';
import { classroomAPI } from '../../services/apiClassroom';

export default function ClassworkDetailScreen({ navigation, route }) {
    const { theme, isDark } = useTheme();
    const { itemId, itemType, topicId, role, item: routeItem, classroomId, autoOpenSubmit } = route.params;

    const [item, setItem] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [submission, setSubmission] = useState(null);
    const [allSubmissions, setAllSubmissions] = useState([]);
    const [activeTab, setActiveTab] = useState('instruction'); // 'instruction' or 'submissions'

    // Dropdown menu states
    const [menuVisible, setMenuVisible] = useState(false);
    const [menuPosition, setMenuPosition] = useState({ x: 0, y: 0 });

    useFocusEffect(
        useCallback(() => {
            if (itemId) {
                loadItem();
                if (role === 'student' && (itemType === 'assignment' || itemType === 'test')) {
                    fetchSubmissionStatus(itemId);
                }
            }
        }, [itemId, itemType])
    );

    // Handle autoOpenSubmit
    useEffect(() => {
        if (autoOpenSubmit && item && !loading && !submission) {
            handleSubmitAssignment();
        }
    }, [autoOpenSubmit, item, loading, submission]);

    const fetchSubmissionStatus = async (assignmentId) => {
        try {
            if (!assignmentId) return;

            const submissionResult = await classroomAPI.getStudentSubmission(assignmentId);
            console.log('Submission data:', submissionResult);
            if (submissionResult && submissionResult.success) {
                setSubmission(submissionResult.data);
            }
        } catch (error) {
            console.error('Error fetching submission status:', error);
        }
    };

    const loadItem = async () => {
        setLoading(true);
        try {
            console.log(`Loading ${itemType} details for ID ${itemId}, topicId: ${topicId}, role: ${role}`);
            let result;

            switch (itemType) {
                case 'material':
                    result = await classroomAPI.getTopicMaterial(itemId);
                    console.log('Material API response:', result);
                    break;
                case 'assignment':
                    result = await classroomAPI.getTopicAssignment(itemId);
                    console.log('Assignment API response:', result);
                    break;
                case 'test':
                    result = await classroomAPI.getTopicTest(itemId);
                    console.log('Test API response:', result);
                    break;
                case 'question':
                    result = await classroomAPI.getTopicQuestion(itemId);
                    console.log('Question API response:', result);
                    break;
                default:
                    result = { success: false, error: 'Noma\'lum element turi' };
            }

            if (result.success) {
                console.log(`${itemType} data loaded successfully:`, result.data);
                setItem(result.data);

                // If teacher, fetch all submissions for this assignment
                if (role === 'teacher' && itemType === 'assignment') {
                    fetchAssignmentSubmissions(itemId);
                }

                // If student, also fetch submission status
                if (role === 'student' && (itemType === 'assignment' || itemType === 'test')) {
                    const submissionResult = await classroomAPI.getStudentSubmission(itemId);
                    console.log('Submission data:', submissionResult);
                    if (submissionResult.success) {
                        setSubmission(submissionResult.data);
                    }
                }
            } else {
                console.error(`Failed to load ${itemType} data:`, result.error);
                // Try to get data from route params if API call fails
                if (routeItem) {
                    console.log('API call failed, using data from route params:', routeItem);
                    setItem(routeItem);
                } else {
                    console.warn('No fallback data available');
                    Alert.alert('Xato', result.error || 'Ma\'lumot yuklanmadi');
                }
            }
        } catch (error) {
            console.error('Error loading classwork item:', error);
            Alert.alert('Xato', 'Ma\'lumot yuklanishida xatolik');
        } finally {
            setLoading(false);
        }
    };

    const handleOpenFile = async (fileUrl, canViewInBrowser) => {
        if (!fileUrl) {
            Alert.alert('Xato', 'Fayl topilmadi');
            return;
        }

        try {
            // Faylni ViewFileScreen orqali ko'rsatish (ilovada ko'rish uchun)
            if (canViewInBrowser) {
                const fileName = fileUrl.split('/').pop();
                const fileType = fileName.split('.').pop().toLowerCase();

                navigation.navigate('ViewFile', {
                    fileUrl,
                    fileName,
                    fileType
                });
            } else {
                // Faylni tashqi brauzerda ochish
                const supported = await Linking.canOpenURL(fileUrl);
                if (supported) {
                    await Linking.openURL(fileUrl);
                } else {
                    Alert.alert('Xato', 'URL ni ochib bo\'lmadi');
                }
            }
        } catch (error) {
            console.error('Fayl ochishda xatolik:', error);
            Alert.alert('Xato', 'Faylni ochishda xatolik');
        }
    };

    const handleStartTest = () => {
        // Start test logic
        navigation.navigate('ClassroomTest', {
            testId: itemId,
            classroomId,
            testTitle: item.title,
            timeLimit: item.time_limit_minutes || item.timeLimit || 60
        });
    };

    const handleOptionsPress = (event) => {
        const { pageX, pageY } = event.nativeEvent;
        setMenuPosition({ x: pageX - 160, y: pageY });
        setMenuVisible(true);
    };

    const handleEditItem = () => {
        setMenuVisible(false);
        Alert.alert("Ma'lumot", "Tahrirlash funksiyasi tez kunda qo'shiladi");
    };

    const confirmDelete = () => {
        Alert.alert(
            "O'chirishni tasdiqlang",
            "Haqiqatan ham ushbu elementni o'chirib tashlamoqchimisiz?",
            [
                { text: "Yo'q", style: "cancel" },
                {
                    text: "Ha, o'chirish",
                    style: "destructive",
                    onPress: deleteItem
                }
            ]
        );
    };

    const deleteItem = async () => {
        setLoading(true);
        let result;
        try {
            if (itemType === 'assignment') {
                result = await classroomAPI.deleteAssignment(itemId);
            } else if (itemType === 'test') {
                result = await classroomAPI.deleteTest(itemId);
            } else if (itemType === 'material') {
                result = await classroomAPI.deleteMaterial(itemId);
            } else if (itemType === 'question') {
                result = await classroomAPI.deleteQuestion(itemId);
            } else {
                result = { success: false, error: "O'chirish imkoniyati yo'q" };
            }

            if (result && result.success) {
                navigation.goBack();
            } else {
                Alert.alert("Xato", result?.error || "O'chirishda xatolik yuz berdi");
                setLoading(false);
            }
        } catch (error) {
            console.error('Delete error:', error);
            Alert.alert("Xato", "O'chirishda xatolik yuz berdi");
            setLoading(false);
        }
    };

    const handleSubmitAssignment = async () => {
        // Navigate to task upload screen
        navigation.navigate('TaskUpload', {
            assignmentId: itemId,
            title: item.title,
            maxPoints: item.maxPoints || item.max_points,
            dueDate: item.dueDate || item.due_at,
            classroomId
        });
    };

    if (loading) {
        return (
            <View style={[styles.container, styles.centered, { backgroundColor: theme.background }]}>
                <ActivityIndicator size="large" color={theme.primary} />
            </View>
        );
    }

    if (!item) {
        return (
            <View style={[styles.container, styles.centered, { backgroundColor: theme.background }]}>
                <Text style={[styles.errorText, { color: theme.secondaryText }]}>Ma'lumot topilmadi</Text>

                <View style={styles.buttonGroup}>
                    <TouchableOpacity
                        style={[styles.button, { backgroundColor: theme.primary }]}
                        onPress={() => navigation.goBack()}
                    >
                        <Feather name="arrow-left" size={20} color="#fff" style={styles.buttonIcon} />
                        <Text style={styles.buttonText}>Orqaga</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.button, { backgroundColor: theme.accent || '#4caf50', marginLeft: 10 }]}
                        onPress={() => loadItem()}
                    >
                        <Feather name="refresh-cw" size={20} color="#fff" style={styles.buttonIcon} />
                        <Text style={styles.buttonText}>Qayta yuklash</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    let statusColor = '#666';
    let statusText = '';

    if (submission) {
        switch (submission.status) {
            case 'graded':
                statusColor = '#388e3c';
                statusText = 'Baholangan';
                break;
            case 'submitted':
                statusColor = '#f57c00';
                statusText = 'Tekshirilmoqda';
                break;
            case 'late':
                statusColor = '#d32f2f';
                statusText = 'Kechikkan';
                break;
            default:
                statusText = 'Topshirilmagan';
        }
    }

    const getIconName = () => {
        switch (itemType) {
            case 'material': return 'file-text';
            case 'assignment': return 'clipboard';
            case 'test': return 'help-circle';
            case 'question': return 'message-square';
            default: return 'file';
        }
    };

    const getIconColor = () => {
        switch (itemType) {
            case 'material': return '#2196f3';
            case 'assignment': return '#f57c00';
            case 'test': return '#7b1fa2';
            case 'question': return '#9c27b0';
            default: return theme.primary;
        }
    };

    const fetchAssignmentSubmissions = async (assignmentId) => {
        try {
            const result = await classroomAPI.getAssignmentSubmissions(assignmentId);
            if (result.success) {
                setAllSubmissions(result.data);
            }
        } catch (error) {
            console.error('Error fetching assignment submissions:', error);
        }
    };

    // Format date function
    const formatDate = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleDateString('uz-UZ', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const renderAssignmentView = () => (
        <>
            {role === 'teacher' && (
                <View style={styles.tabContainer}>
                    <TouchableOpacity
                        style={[styles.tab, activeTab === 'instruction' && { borderBottomColor: theme.primary }]}
                        onPress={() => setActiveTab('instruction')}
                    >
                        <Text style={[styles.tabText, { color: activeTab === 'instruction' ? theme.primary : theme.secondaryText }]}>
                            Ko'rsatma
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.tab, activeTab === 'submissions' && { borderBottomColor: theme.primary }]}
                        onPress={() => setActiveTab('submissions')}
                    >
                        <Text style={[styles.tabText, { color: activeTab === 'submissions' ? theme.primary : theme.secondaryText }]}>
                            Topshiriqlar ({allSubmissions.length})
                        </Text>
                    </TouchableOpacity>
                </View>
            )}

            {activeTab === 'instruction' ? (
                <>
                    {/* Description */}
                    <View style={styles.section}>
                        <Text style={[styles.sectionTitle, { color: theme.text }]}>Ko'rsatma</Text>
                        <Text style={[styles.description, { color: theme.text }]}>
                            {item.description || item.instruction || 'Ko\'rsatma berilmagan'}
                        </Text>
                    </View>

                    {/* Points and due date */}
                    <View style={styles.infoRow}>
                        <View style={styles.infoItem}>
                            <Feather name="award" size={18} color={theme.secondaryText} style={styles.infoIcon} />
                            <Text style={[styles.infoText, { color: theme.secondaryText }]}>
                                {item.maxPoints || item.max_points || 100} ball
                            </Text>
                        </View>

                        {(item.dueDate || item.due_at) && (
                            <View style={styles.infoItem}>
                                <Feather name="calendar" size={18} color={theme.secondaryText} style={styles.infoIcon} />
                                <Text style={[styles.infoText, { color: theme.secondaryText }]}>
                                    Muddat: {formatDate(item.dueDate || item.due_at)}
                                </Text>
                            </View>
                        )}
                    </View>

                    {/* Content Section (Instruction/Description) */}
                    <View style={[styles.contentCard, { backgroundColor: theme.cardBackground }]}>
                        <View style={styles.contentHeader}>
                            <Feather name="info" size={18} color={theme.primary} />
                            <Text style={[styles.contentTitle, { color: theme.text }]}>Ko'rsatma</Text>
                        </View>
                        <Text style={[styles.description, { color: theme.text }]}>
                            {item.description || item.instruction || 'Ko\'rsatma berilmagan'}
                        </Text>
                    </View>

                    {/* Metadata Badges */}
                    <View style={styles.badgeRow}>
                        <View style={[styles.metadataBadge, { backgroundColor: theme.primary + '10' }]}>
                            <Feather name="award" size={14} color={theme.primary} />
                            <Text style={[styles.badgeText, { color: theme.primary }]}>
                                {item.maxPoints || item.max_points || 100} ball
                            </Text>
                        </View>

                        {(item.dueDate || item.due_at) && (
                            <View style={[styles.metadataBadge, { backgroundColor: (new Date() > new Date(item.dueDate || item.due_at)) ? '#ff4d4f15' : '#4caf5015' }]}>
                                <Feather
                                    name="clock"
                                    size={14}
                                    color={(new Date() > new Date(item.dueDate || item.due_at)) ? '#ff4d4f' : '#4caf50'}
                                />
                                <Text style={[styles.badgeText, { color: (new Date() > new Date(item.dueDate || item.due_at)) ? '#ff4d4f' : '#4caf50' }]}>
                                    Muddat: {formatDate(item.dueDate || item.due_at)}
                                </Text>
                            </View>
                        )}
                    </View>

                    {/* Files */}
                    {(item.fileUrl || item.attachments?.length > 0) && (
                        <View style={styles.section}>
                            <View style={styles.sectionHeader}>
                                <Feather name="paperclip" size={18} color={theme.text} />
                                <Text style={[styles.sectionTitle, { color: theme.text }]}>Biriktirilgan fayllar</Text>
                            </View>

                            {/* Main File Card (Non-clickable info) */}
                            {item.fileUrl && (
                                <View style={[styles.premiumFileCard, { backgroundColor: theme.cardBackground }]}>
                                    <View style={styles.fileHeader}>
                                        <View style={[styles.fileIconBox, { backgroundColor: theme.primary + '15' }]}>
                                            <Feather name="file-text" size={24} color={theme.primary} />
                                        </View>
                                        <View style={{ flex: 1, marginLeft: 12 }}>
                                            <Text style={[styles.fileNameLarge, { color: theme.text }]} numberOfLines={1}>
                                                {item.fileName || getFileName(item.fileUrl)}
                                            </Text>
                                            <Text style={[styles.fileTypeLabel, { color: theme.secondaryText }]}>
                                                Asosiy fayl
                                            </Text>
                                        </View>
                                    </View>

                                    {/* Action Buttons Underneath */}
                                    <View style={styles.fileActionsRow}>
                                        {role === 'teacher' ? (
                                            <>
                                                <TouchableOpacity
                                                    style={[styles.actionBtn, { backgroundColor: theme.primary }]}
                                                    onPress={() => handleOpenFile(item.fileUrl, true)}
                                                >
                                                    <Feather name="eye" size={18} color="#fff" />
                                                    <Text style={styles.actionBtnText}>Ko'rish</Text>
                                                </TouchableOpacity>
                                                <TouchableOpacity
                                                    style={[styles.actionBtn, { backgroundColor: '#4caf50' }]}
                                                    onPress={() => handleOpenFile(item.fileUrl, false)}
                                                >
                                                    <Feather name="download" size={18} color="#fff" />
                                                    <Text style={styles.actionBtnText}>Yuklab olish</Text>
                                                </TouchableOpacity>
                                            </>
                                        ) : (
                                            <>
                                                {item.allow_view_in_browser && (
                                                    <TouchableOpacity
                                                        style={[styles.actionBtn, { backgroundColor: theme.primary }]}
                                                        onPress={() => handleOpenFile(item.fileUrl, true)}
                                                    >
                                                        <Feather name="eye" size={18} color="#fff" />
                                                        <Text style={styles.actionBtnText}>Ko'rish</Text>
                                                    </TouchableOpacity>
                                                )}

                                                {item.allow_download && (
                                                    <TouchableOpacity
                                                        style={[styles.actionBtn, { backgroundColor: '#4caf50' }]}
                                                        onPress={() => handleOpenFile(item.fileUrl, false)}
                                                    >
                                                        <Feather name="download" size={18} color="#fff" />
                                                        <Text style={styles.actionBtnText}>Yuklab olish</Text>
                                                    </TouchableOpacity>
                                                )}
                                            </>
                                        )}
                                    </View>
                                </View>
                            )}

                            
                        </View>
                    )}

                    {/* Student submission status */}
                    {role === 'student' && (
                        <View style={styles.submissionSection}>
                            <Text style={[styles.sectionTitle, { color: theme.text }]}>Sizning ishshingiz</Text>
                            <View style={[styles.submissionCard, { backgroundColor: theme.cardBackground }]}>
                                <View style={styles.submissionHeader}>
                                    <View style={[styles.statusIndicator, { backgroundColor: statusColor + '20' }]}>
                                        <Feather
                                            name={submission?.status === 'graded' ? 'check-circle' : (submission ? 'clock' : 'alert-circle')}
                                            size={16}
                                            color={statusColor}
                                        />
                                        <Text style={[styles.statusText, { color: statusColor }]}>
                                            {statusText || 'Topshirilmagan'}
                                        </Text>
                                    </View>

                                    {submission?.grade !== undefined && submission?.grade !== null && (
                                        <View style={styles.gradeContainer}>
                                            <Text style={[styles.gradeLabel, { color: theme.secondaryText }]}>Baholandi:</Text>
                                            <Text style={[styles.gradeValue, { color: theme.primary }]}>
                                                {submission.grade} / {item.maxPoints || item.max_points || 100}
                                            </Text>
                                        </View>
                                    )}
                                </View>

                                {submission ? (
                                    <View style={styles.submissionDetails}>
                                        {submission.textAnswer ? (
                                            <View style={styles.answerSection}>
                                                <Text style={[styles.answerLabel, { color: theme.secondaryText }]}>Sizning javobingiz:</Text>
                                                <Text style={[styles.answerText, { color: theme.text }]}>{submission.textAnswer}</Text>
                                            </View>
                                        ) : null}

                                        {(submission.attachment || submission.files?.length > 0) && (
                                            <View style={styles.attachmentSection}>
                                                <Text style={[styles.answerLabel, { color: theme.secondaryText }]}>Fayllar:</Text>
                                                {submission.files?.map((f, idx) => (
                                                    <TouchableOpacity
                                                        key={idx}
                                                        style={styles.attachmentItem}
                                                        onPress={() => handleOpenFile(f.url, true)}
                                                    >
                                                        <Feather name="file" size={14} color={theme.primary} />
                                                        <Text style={[styles.attachmentName, { color: theme.primary }]} numberOfLines={1}>
                                                            {f.name}
                                                        </Text>
                                                    </TouchableOpacity>
                                                )) || (
                                                        <TouchableOpacity
                                                            style={styles.attachmentItem}
                                                            onPress={() => handleOpenFile(submission.attachment, true)}
                                                        >
                                                            <Feather name="file" size={14} color={theme.primary} />
                                                            <Text style={[styles.attachmentName, { color: theme.primary }]} numberOfLines={1}>
                                                                {submission.fileName || 'Fayl'}
                                                            </Text>
                                                        </TouchableOpacity>
                                                    )}
                                            </View>
                                        )}

                                        {submission.feedback ? (
                                            <View style={styles.feedbackContainer}>
                                                <Text style={[styles.feedbackLabel, { color: theme.secondaryText }]}>O'qituvchi fikri:</Text>
                                                <View style={[styles.feedbackContent, { backgroundColor: theme.background }]}>
                                                    <Text style={[styles.feedbackText, { color: theme.text }]}>{submission.feedback}</Text>
                                                </View>
                                            </View>
                                        ) : null}

                                        <Text style={[styles.submittedAt, { color: theme.secondaryText }]}>
                                            Topshirildi: {formatDate(submission.submittedAt)}
                                        </Text>
                                    </View>
                                ) : (
                                    <View>
                                        {(new Date() > new Date(item.dueDate || item.due_at)) ? (
                                            <View style={[styles.lockedButton, { backgroundColor: theme.cardBackground, borderColor: '#e2e8f0' }]}>
                                                <Feather name="lock" size={18} color={theme.secondaryText} />
                                                <Text style={[styles.lockedButtonText, { color: theme.secondaryText }]}>
                                                    Topshirish vaqti tugadi
                                                </Text>
                                            </View>
                                        ) : (
                                            <TouchableOpacity
                                                style={[styles.submitButton, { backgroundColor: theme.primary }]}
                                                onPress={handleSubmitAssignment}
                                                disabled={submitting}
                                            >
                                                {submitting ? (
                                                    <ActivityIndicator size="small" color="#fff" />
                                                ) : (
                                                    <>
                                                        <Feather name="upload" size={18} color="#fff" style={{ marginRight: 8 }} />
                                                        <Text style={styles.submitButtonText}>Topshiriq yuborish</Text>
                                                    </>
                                                )}
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                )}
                            </View>
                        </View>
                    )}
                </>
            ) : (
                /* Teacher Submissions View */
                <View style={styles.submissionsList}>
                    <View style={styles.statsSummary}>
                        <View style={styles.statBox}>
                            <Text style={[styles.statValue, { color: theme.text }]}>{allSubmissions.length}</Text>
                            <Text style={[styles.statLabel, { color: theme.secondaryText }]}>Topshirildi</Text>
                        </View>
                        <View style={styles.statBox}>
                            <Text style={[styles.statValue, { color: theme.text }]}>
                                {allSubmissions.filter(s => s.status === 'graded').length}
                            </Text>
                            <Text style={[styles.statLabel, { color: theme.secondaryText }]}>Baholandi</Text>
                        </View>
                    </View>

                    {allSubmissions.length > 0 ? (
                        allSubmissions.map((sub, idx) => (
                            <TouchableOpacity
                                key={sub.id || idx}
                                style={[styles.submissionItem, { backgroundColor: theme.cardBackground }]}
                                onPress={() => {
                                    navigation.navigate('GradeSubmission', {
                                        submission: sub,
                                        assignment: item,
                                        classroomId
                                    });
                                }}
                            >
                                <View style={styles.avatarContainer}>
                                    {sub.studentAvatar ? (
                                        <Image source={{ uri: sub.studentAvatar }} style={styles.smallAvatar} />
                                    ) : (
                                        <View style={[styles.initialAvatar, { backgroundColor: theme.primary + '20' }]}>
                                            <Text style={[styles.initialText, { color: theme.primary }]}>
                                                {(sub.studentName || 'T').charAt(0).toUpperCase()}
                                            </Text>
                                        </View>
                                    )}
                                </View>
                                <View style={styles.submissionInfo}>
                                    <Text style={[styles.studentName, { color: theme.text }]}>{sub.studentName}</Text>
                                    <Text style={[styles.submissionTime, { color: theme.secondaryText }]}>
                                        {formatDate(sub.submittedAt)}
                                    </Text>
                                </View>
                                <View style={styles.submissionStatus}>
                                    {sub.status === 'graded' ? (
                                        <View style={[styles.gradeBadge, { backgroundColor: theme.primary + '20' }]}>
                                            <Text style={[styles.gradeBadgeText, { color: theme.primary }]}>
                                                {sub.grade} b.
                                            </Text>
                                        </View>
                                    ) : (
                                        <View style={[styles.newBadge, { backgroundColor: '#f57c0020' }]}>
                                            <Text style={[styles.newBadgeText, { color: '#f57c00' }]}>Yangi</Text>
                                        </View>
                                    )}
                                    <Feather name="chevron-right" size={20} color={theme.secondaryText} />
                                </View>
                            </TouchableOpacity>
                        ))
                    ) : (
                        <View style={[styles.emptyState, { backgroundColor: theme.cardBackground }]}>
                            <Feather name="users" size={48} color={theme.secondaryText} />
                            <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
                                Hali hech kim topshiriq yubormagan
                            </Text>
                        </View>
                    )}
                </View>
            )}
        </>
    );

    const renderMaterialView = () => (
        <>
            {/* Description Card */}
            <View style={[styles.contentCard, { backgroundColor: theme.cardBackground }]}>
                <View style={styles.contentHeader}>
                    <Feather name="book-open" size={18} color={theme.primary} />
                    <Text style={[styles.contentTitle, { color: theme.text }]}>Tavsif</Text>
                </View>
                <Text style={[styles.description, { color: theme.text }]}>
                    {item.description || 'Tavsif berilmagan'}
                </Text>
            </View>

            {/* Files Section */}
            {(item.fileUrl || item.file || item.attachments?.length > 0) && (
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Feather name="paperclip" size={18} color={theme.text} />
                        <Text style={[styles.sectionTitle, { color: theme.text }]}>Biriktirilgan fayllar</Text>
                    </View>

                    {/* Main File Card */}
                    {(item.fileUrl || item.file) && (
                        <View style={[styles.premiumFileCard, { backgroundColor: theme.cardBackground }]}>
                            <View style={styles.fileHeader}>
                                <View style={[styles.fileIconBox, { backgroundColor: theme.primary + '15' }]}>
                                    <Feather name="file-text" size={24} color={theme.primary} />
                                </View>
                                <View style={{ flex: 1, marginLeft: 12 }}>
                                    <Text style={[styles.fileNameLarge, { color: theme.text }]} numberOfLines={1}>
                                        {item.fileName || getFileName(item.fileUrl || item.file)}
                                    </Text>
                                    <Text style={[styles.fileTypeLabel, { color: theme.secondaryText }]}>
                                        Asosiy material
                                    </Text>
                                </View>
                            </View>

                            <View style={styles.fileActionsRow}>
                                {role === 'teacher' ? (
                                    <>
                                        <TouchableOpacity
                                            style={[styles.actionBtn, { backgroundColor: theme.primary }]}
                                            onPress={() => handleOpenFile(item.fileUrl || item.file, true)}
                                        >
                                            <Feather name="eye" size={18} color="#fff" />
                                            <Text style={styles.actionBtnText}>Ko'rish</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={[styles.actionBtn, { backgroundColor: '#4caf50' }]}
                                            onPress={() => handleOpenFile(item.fileUrl || item.file, false)}
                                        >
                                            <Feather name="download" size={18} color="#fff" />
                                            <Text style={styles.actionBtnText}>Yuklab olish</Text>
                                        </TouchableOpacity>
                                    </>
                                ) : (
                                    <>
                                        {(item.allow_view_in_browser) && (
                                            <TouchableOpacity
                                                style={[styles.actionBtn, { backgroundColor: theme.primary }]}
                                                onPress={() => handleOpenFile(item.fileUrl || item.file, true)}
                                            >
                                                <Feather name="eye" size={18} color="#fff" />
                                                <Text style={styles.actionBtnText}>Ko'rish</Text>
                                            </TouchableOpacity>
                                        )}

                                        {(item.allow_download) && (
                                            <TouchableOpacity
                                                style={[styles.actionBtn, { backgroundColor: '#4caf50' }]}
                                                onPress={() => handleOpenFile(item.fileUrl || item.file, false)}
                                            >
                                                <Feather name="download" size={18} color="#fff" />
                                                <Text style={styles.actionBtnText}>Yuklab olish</Text>
                                            </TouchableOpacity>
                                        )}
                                    </>
                                )}
                            </View>
                        </View>
                    )}

                    {/* Attachments */}
                    {item.attachments?.map((at, idx) => (
                        <View key={idx} style={[styles.premiumFileCard, { backgroundColor: theme.cardBackground, padding: 12, marginBottom: 10 }]}>
                            <View style={styles.fileHeader}>
                                <View style={[styles.smallFileIconBox, { backgroundColor: theme.primary + '10' }]}>
                                    <Feather name="paperclip" size={16} color={theme.primary} />
                                </View>
                                <Text style={[styles.fileName, { color: theme.text, flex: 1 }]} numberOfLines={1}>
                                    {at.name}
                                </Text>
                            </View>
                            <View style={[styles.fileActionsRow, { marginTop: 10 }]}>
                                <TouchableOpacity
                                    style={[styles.actionBtn, { backgroundColor: theme.primary, paddingVertical: 8 }]}
                                    onPress={() => handleOpenFile(at.url, true)}
                                >
                                    <Feather name="eye" size={16} color="#fff" />
                                    <Text style={[styles.actionBtnText, { fontSize: 13 }]}>Ko'rish</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    ))}
                </View>
            )}
        </>
    );

    const renderTestView = () => (
        <>
            {/* Description */}
            {item.description && (
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>Tavsif</Text>
                    <Text style={[styles.description, { color: theme.text }]}>
                        {item.description}
                    </Text>
                </View>
            )}

            {/* Test info */}
            <View style={[styles.testInfoCard, { backgroundColor: theme.cardBackground }]}>
                <View style={styles.testInfoRow}>
                    <View style={styles.testInfoItem}>
                        <Text style={[styles.testInfoLabel, { color: theme.secondaryText }]}>O'tish bali</Text>
                        <Text style={[styles.testInfoValue, { color: theme.text }]}>
                            {item.passPercent || item.pass_percent || 70}%
                        </Text>
                    </View>

                    <View style={styles.testInfoItem}>
                        <Text style={[styles.testInfoLabel, { color: theme.secondaryText }]}>Umumiy ball</Text>
                        <Text style={[styles.testInfoValue, { color: theme.text }]}>
                            {item.maxPoints || item.max_points || 100}
                        </Text>
                    </View>
                </View>

                <View style={styles.testInfoRow}>
                    <View style={styles.testInfoItem}>
                        <Text style={[styles.testInfoLabel, { color: theme.secondaryText }]}>Vaqt chegarasi</Text>
                        <Text style={[styles.testInfoValue, { color: theme.text }]}>
                            {item.timeLimit || item.time_limit_minutes || 60} daqiqa
                        </Text>
                    </View>

                    <View style={styles.testInfoItem}>
                        <Text style={[styles.testInfoLabel, { color: theme.secondaryText }]}>Savollar soni</Text>
                        <Text style={[styles.testInfoValue, { color: theme.text }]}>
                            {item.questionsCount || item.questions_count || 10}
                        </Text>
                    </View>
                </View>
            </View>

            {/* Time period */}
            <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>Test muddati</Text>
                <View style={styles.dateRange}>
                    <View style={styles.dateItem}>
                        <Text style={[styles.dateLabel, { color: theme.secondaryText }]}>Boshlanish:</Text>
                        <Text style={[styles.dateValue, { color: theme.text }]}>
                            {formatDate(item.startDate || item.start_date)}
                        </Text>
                    </View>

                    <View style={styles.dateItem}>
                        <Text style={[styles.dateLabel, { color: theme.secondaryText }]}>Tugash:</Text>
                        <Text style={[styles.dateValue, { color: theme.text }]}>
                            {formatDate(item.endDate || item.end_date)}
                        </Text>
                    </View>
                </View>
            </View>

            {/* Student actions */}
            {role === 'student' && (
                <View style={styles.submissionSection}>
                    <View style={styles.submissionStatus}>
                        <View style={[styles.statusIndicator, { backgroundColor: statusColor + '20' }]}>
                            <Feather
                                name={submission?.status === 'graded' ? 'check-circle' : (submission ? 'clock' : 'alert-circle')}
                                size={18}
                                color={statusColor}
                            />
                            <Text style={[styles.statusText, { color: statusColor }]}>
                                {statusText || 'Topshirilmagan'}
                            </Text>
                        </View>

                        {submission?.grade !== undefined && submission?.grade !== null && (
                            <View style={styles.gradeContainer}>
                                <Text style={[styles.gradeValue, { color: theme.primary }]}>
                                    {submission.grade}/{item.maxPoints || item.max_points || 100}
                                </Text>
                            </View>
                        )}
                    </View>

                    {!submission && (
                        <View style={{ marginTop: 12 }}>
                            {new Date() < new Date(item.startDate || item.start_date) ? (
                                <View style={[styles.lockedButton, { backgroundColor: theme.cardBackground, borderColor: '#e2e8f0' }]}>
                                    <Feather name="clock" size={18} color={theme.secondaryText} />
                                    <View>
                                        <Text style={[styles.lockedButtonText, { color: theme.secondaryText }]}>
                                            Test hali boshlanmagan
                                        </Text>
                                        <Text style={{ fontSize: 11, color: theme.secondaryText, opacity: 0.7 }}>
                                            Kuting: {formatDate(item.startDate || item.start_date)}
                                        </Text>
                                    </View>
                                </View>
                            ) : new Date() > new Date(item.endDate || item.end_date) ? (
                                <View style={[styles.lockedButton, { backgroundColor: theme.cardBackground, borderColor: '#e2e8f0' }]}>
                                    <Feather name="lock" size={18} color={theme.secondaryText} />
                                    <Text style={[styles.lockedButtonText, { color: theme.secondaryText }]}>
                                        Test vaqti tugadi
                                    </Text>
                                </View>
                            ) : (
                                <TouchableOpacity
                                    style={[styles.submitButton, { backgroundColor: theme.primary }]}
                                    onPress={handleStartTest}
                                    disabled={submitting}
                                >
                                    {submitting ? (
                                        <ActivityIndicator size="small" color="#fff" />
                                    ) : (
                                        <>
                                            <Feather name="play" size={18} color="#fff" style={{ marginRight: 8 }} />
                                            <Text style={styles.submitButtonText}>Testni boshlash</Text>
                                        </>
                                    )}
                                </TouchableOpacity>
                            )}
                        </View>
                    )}
                </View>
            )}
        </>
    );

    const renderQuestionView = () => (
        <>
            {/* Description */}
            {item.description && (
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>Qo'shimcha ma'lumot</Text>
                    <Text style={[styles.description, { color: theme.text }]}>
                        {item.description}
                    </Text>
                </View>
            )}

            {/* Question content */}
            <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>Savol</Text>
                <Text style={[styles.description, { color: theme.text }]}>
                    {item.questionText || item.question || 'Savol matni mavjud emas'}
                </Text>
            </View>
        </>
    );

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <View style={[styles.header, { backgroundColor: getIconColor() }]}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => navigation.goBack()}
                >
                    <Feather name="arrow-left" size={24} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.headerTitle} numberOfLines={1}>{item.title}</Text>
                {role === 'teacher' ? (
                    <TouchableOpacity style={styles.backButton} onPress={handleOptionsPress}>
                        <Feather name="more-vertical" size={24} color="#fff" />
                    </TouchableOpacity>
                ) : (
                    <View style={{ width: 40 }} />
                )}
            </View>

            <ScrollView style={styles.content}>
                <View style={styles.contentTypeContainer}>
                    <View style={[styles.contentTypeIcon, { backgroundColor: getIconColor() + '20' }]}>
                        <Feather name={getIconName()} size={20} color={getIconColor()} />
                    </View>
                    <Text style={[styles.contentType, { color: getIconColor() }]}>
                        {itemType === 'material' ? 'Material' :
                            itemType === 'assignment' ? 'Vazifa' :
                                itemType === 'test' ? 'Test' : 'Savol'}
                    </Text>
                </View>

                <Text style={[styles.title, { color: theme.text }]}>{item.title}</Text>

                {itemType === 'assignment' && renderAssignmentView()}
                {itemType === 'material' && renderMaterialView()}
                {itemType === 'test' && renderTestView()}
                {itemType === 'question' && renderQuestionView()}
            </ScrollView>

            {/* ITEM ACTION DROPDOWN MENU */}
            <Modal
                visible={menuVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setMenuVisible(false)}
            >
                <TouchableOpacity
                    style={styles.menuOverlay}
                    activeOpacity={1}
                    onPress={() => setMenuVisible(false)}
                >
                    <View style={[
                        styles.menuContainer,
                        {
                            backgroundColor: theme.cardBackground,
                            top: menuPosition.y + 10,
                            left: menuPosition.x,
                            shadowColor: isDark ? '#000' : '#888'
                        }
                    ]}>
                        <TouchableOpacity style={styles.menuItem} onPress={handleEditItem}>
                            <Feather name="edit-2" size={18} color={theme.text} />
                            <Text style={[styles.menuItemText, { color: theme.text }]}>Tahrirlash</Text>
                        </TouchableOpacity>
                        <View style={[styles.menuDivider, { backgroundColor: theme.border }]} />
                        <TouchableOpacity style={styles.menuItem} onPress={confirmDelete}>
                            <Feather name="trash-2" size={18} color="#f44336" />
                            <Text style={[styles.menuItemText, { color: "#f44336" }]}>O'chirish</Text>
                        </TouchableOpacity>
                    </View>
                </TouchableOpacity>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    centered: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    errorText: {
        fontSize: 16,
        marginBottom: 16,
    },
    buttonGroup: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: 16,
    },
    buttonIcon: {
        marginRight: 8,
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
        flex: 1,
        textAlign: 'center',
    },
    content: {
        padding: 16,
    },
    contentTypeContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    contentTypeIcon: {
        padding: 8,
        borderRadius: 8,
        marginRight: 8,
    },
    contentType: {
        fontSize: 14,
        fontWeight: '600',
    },
    title: {
        fontSize: 22,
        fontWeight: '700',
        marginBottom: 20,
    },
    section: {
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 8,
    },
    description: {
        fontSize: 16,
        lineHeight: 24,
    },
    infoRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginBottom: 20,
    },
    infoItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginRight: 16,
        marginBottom: 8,
    },
    infoIcon: {
        marginRight: 6,
    },
    infoText: {
        fontSize: 14,
    },
    fileButton: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderRadius: 8,
        marginBottom: 12,
    },
    fileName: {
        flex: 1,
        marginLeft: 12,
        fontSize: 16,
    },
    fileOptions: {
        flexDirection: 'row',
        gap: 12,
    },
    fileOptionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 20,
    },
    fileOptionText: {
        color: '#fff',
        marginLeft: 8,
        fontWeight: '600',
    },
    // Action Menu Styles
    menuOverlay: {
        flex: 1,
        backgroundColor: 'transparent',
    },
    menuContainer: {
        position: 'absolute',
        width: 180,
        borderRadius: 12,
        paddingVertical: 8,
        elevation: 10,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
        zIndex: 1000,
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.05)',
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 16,
        gap: 12,
    },
    menuItemText: {
        fontSize: 15,
        fontWeight: '600',
    },
    menuDivider: {
        height: 1,
        marginHorizontal: 12,
        opacity: 0.3,
    },
    testInfoCard: {
        borderRadius: 12,
        padding: 16,
        marginBottom: 20,
    },
    testInfoRow: {
        flexDirection: 'row',
        marginBottom: 16,
    },
    testInfoItem: {
        flex: 1,
    },
    testInfoLabel: {
        fontSize: 14,
        marginBottom: 4,
    },
    testInfoValue: {
        fontSize: 18,
        fontWeight: '600',
    },
    dateRange: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    dateItem: {
        flex: 1,
    },
    dateLabel: {
        fontSize: 14,
        marginBottom: 4,
    },
    dateValue: {
        fontSize: 16,
    },
    submissionSection: {
        marginTop: 8,
        marginBottom: 20,
    },
    submissionStatus: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    statusIndicator: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 8,
        borderRadius: 20,
    },
    statusText: {
        marginLeft: 6,
        fontWeight: '600',
        fontSize: 14,
    },
    grade: {
        alignItems: 'center',
    },
    gradeText: {
        fontSize: 18,
        fontWeight: '700',
    },
    submitButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 14,
        borderRadius: 8,
    },
    submitButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    answerCard: {
        borderRadius: 8,
        padding: 16,
        marginBottom: 12,
    },
    answerHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    answerAuthor: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    authorAvatar: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 8,
    },
    authorInitial: {
        fontSize: 16,
        fontWeight: '600',
    },
    authorName: {
        fontWeight: '600',
    },
    answerTime: {
        fontSize: 12,
    },
    answerText: {
        fontSize: 16,
        lineHeight: 24,
    },
    emptyState: {
        padding: 24,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyText: {
        marginTop: 8,
        fontSize: 16,
    },
    answerSection: {
        marginTop: 16,
    },
    button: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 8,
        elevation: 2,
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    metaSection: {
        marginTop: 8,
        marginBottom: 20,
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    metaIcon: {
        marginRight: 8,
    },
    metaText: {
        fontSize: 14,
    },
    fileCard: {
        borderRadius: 8,
        marginBottom: 16,
        overflow: 'hidden',
    },
    fileHeader: {
        flexDirection: 'row',
        padding: 12,
    },
    fileIconLarge: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    fileDetails: {
        flex: 1,
        justifyContent: 'center',
    },
    fileNameLarge: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 4,
    },
    fileDate: {
        fontSize: 12,
    },
    fileDivider: {
        height: 1,
        backgroundColor: '#e0e0e0',
    },
    tabContainer: {
        flexDirection: 'row',
        marginBottom: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#e0e0e0',
    },
    tab: {
        flex: 1,
        paddingVertical: 12,
        alignItems: 'center',
        borderBottomWidth: 2,
        borderBottomColor: 'transparent',
    },
    tabText: {
        fontSize: 15,
        fontWeight: '600',
    },
    submissionCard: {
        borderRadius: 12,
        padding: 16,
        marginTop: 8,
        borderWidth: 1,
        borderColor: '#e0e0e0',
    },
    submissionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    gradeContainer: {
        alignItems: 'flex-end',
    },
    gradeLabel: {
        fontSize: 12,
        marginBottom: 2,
    },
    gradeValue: {
        fontSize: 18,
        fontWeight: '700',
    },
    submissionDetails: {
        gap: 16,
    },
    answerLabel: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 4,
    },
    attachmentSection: {
        gap: 8,
    },
    attachmentItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    attachmentName: {
        fontSize: 14,
        textDecorationLine: 'underline',
    },
    feedbackContainer: {
        marginTop: 8,
    },
    feedbackLabel: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 8,
    },
    feedbackContent: {
        padding: 12,
        borderRadius: 8,
        borderLeftWidth: 4,
        borderLeftColor: '#f57c00',
    },
    feedbackText: {
        fontSize: 14,
        fontStyle: 'italic',
    },
    submittedAt: {
        fontSize: 12,
        textAlign: 'right',
        marginTop: 8,
    },
    // Teacher Submission List Styles
    submissionsList: {
        gap: 12,
    },
    statsSummary: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 8,
    },
    statBox: {
        flex: 1,
        padding: 12,
        borderRadius: 8,
        backgroundColor: '#e6f7ed', // Just an example, maybe use theme color
        alignItems: 'center',
    },
    statValue: {
        fontSize: 20,
        fontWeight: '700',
    },
    statLabel: {
        fontSize: 12,
    },
    submissionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderRadius: 10,
        gap: 12,
    },
    avatarContainer: {
        width: 44,
        height: 44,
    },
    smallAvatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
    },
    initialAvatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
    },
    initialText: {
        fontSize: 18,
        fontWeight: '700',
    },
    submissionInfo: {
        flex: 1,
    },
    studentName: {
        fontSize: 16,
        fontWeight: '600',
    },
    submissionTime: {
        fontSize: 12,
    },
    submissionStatusContainer: {
        alignItems: 'flex-end',
        gap: 4,
    },
    gradeBadge: {
        paddingVertical: 4,
        paddingHorizontal: 10,
        borderRadius: 12,
    },
    gradeBadgeText: {
        fontSize: 12,
        fontWeight: '700',
    },
    newBadge: {
        paddingVertical: 4,
        paddingHorizontal: 10,
        borderRadius: 12,
    },
    newBadgeText: {
        fontSize: 12,
        fontWeight: '700',
    },
    // Content Card Styles
    contentCard: {
        borderRadius: 16,
        padding: 20,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.04,
        shadowRadius: 10,
        elevation: 2,
    },
    contentHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        gap: 8,
    },
    contentTitle: {
        fontSize: 16,
        fontWeight: '700',
    },
    badgeRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
        marginBottom: 32,
    },
    metadataBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 20,
        gap: 6,
    },
    badgeText: {
        fontSize: 13,
        fontWeight: '600',
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 14,
        gap: 8,
    },
    overdueNotice: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        borderRadius: 12,
        gap: 10,
        borderWidth: 1,
        borderColor: '#ff4d4f20',
    },
    overdueText: {
        fontSize: 15,
        fontWeight: '700',
    },
    lockedButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        borderRadius: 12,
        gap: 12,
        borderWidth: 1,
        borderStyle: 'dashed',
    },
    lockedButtonText: {
        fontSize: 15,
        fontWeight: '600',
    },
    // Premium File Styles
    premiumFileCard: {
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    fileIconBox: {
        width: 48,
        height: 48,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    fileTypeLabel: {
        fontSize: 12,
        marginTop: 2,
    },
    fileActionsRow: {
        flexDirection: 'row',
        marginTop: 16,
        gap: 12,
    },
    actionBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 10,
        gap: 8,
    },
    actionBtnText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '700',
    },
    simpleFileButton: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderRadius: 12,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: '#f1f5f9',
    },
    smallFileIconBox: {
        width: 32,
        height: 32,
        borderRadius: 8,
        backgroundColor: '#f1f5f9',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 10,
    },
});
