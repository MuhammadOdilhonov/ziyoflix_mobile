// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useState, useEffect, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Modal,
    TextInput,
    ScrollView,
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    RefreshControl,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { useTheme } from '../../../context/ThemeContext';
import { classroomAPI } from '../../../services/apiClassroom';

export default function ClassworkTabEnhanced({ classroomId, role, navigation }) {
    const { theme, isDark } = useTheme();
    const [topics, setTopics] = useState([]);
    const [expandedTopic, setExpandedTopic] = useState(null);
    const [loading, setLoading] = useState(true);
    const [assignments, setAssignments] = useState({});
    const [createTopicModal, setCreateTopicModal] = useState(false);
    const [createAssignmentModal, setCreateAssignmentModal] = useState(false);
    const [newTopicName, setNewTopicName] = useState('');
    const [selectedTopic, setSelectedTopic] = useState(null);
    const [refreshing, setRefreshing] = useState(false);
    const [activeTopicId, setActiveTopicId] = useState(null);
    const [menuVisible, setMenuVisible] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [menuPosition, setMenuPosition] = useState({ x: 0, y: 0 });
    const [now, setNow] = useState(new Date());

    useFocusEffect(
        useCallback(() => {
            setNow(new Date());
            const timer = setInterval(() => {
                setNow(new Date());
            }, 1000);
            return () => clearInterval(timer);
        }, [])
    );

    const getCountdownText = (targetDate) => {
        const target = new Date(targetDate);
        const diff = target - now;
        if (diff <= 0) return null;

        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);

        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    };

    // New assignment form data
    const [newAssignment, setNewAssignment] = useState({
        title: '',
        description: '',
        dueDate: '',
        maxPoints: '100',
        type: 'assignment', // assignment, material, test, question
        file: null,
    });

    useFocusEffect(
        useCallback(() => {
            loadTopics();
        }, [classroomId])
    );

    const onRefresh = async () => {
        setRefreshing(true);
        await loadTopics();
        setRefreshing(false);
    };

    const loadTopics = async () => {
        setLoading(true);
        const result = await classroomAPI.getTopics(classroomId);
        if (result.success) {
            setTopics(result.data);

            // If there's at least one topic, expand it
            if (result.data.length > 0) {
                setExpandedTopic(result.data[0].id);
                loadAssignmentsForTopic(result.data[0].id, result.data[0]);
            }
        }
        setLoading(false);
    };

    const handleItemOptions = (item, event) => {
        // Get touch coordinates for positioning the menu
        const { pageX, pageY } = event.nativeEvent;
        setMenuPosition({ x: pageX - 150, y: pageY });
        setSelectedItem(item);
        setMenuVisible(true);
    };

    const handleEditItem = (item) => {
        setMenuVisible(false);
        Alert.alert("Ma'lumot", "Tahrirlash funksiyasi tez kunda qo'shiladi");
    };

    const confirmDelete = (item) => {
        setMenuVisible(false);
        Alert.alert(
            "O'chirishni tasdiqlang",
            "Haqiqatan ham ushbu elementni o'chirib tashlamoqchimisiz?",
            [
                { text: "Yo'q", style: "cancel" },
                {
                    text: "Ha, o'chirish",
                    style: "destructive",
                    onPress: () => deleteItem(item)
                }
            ]
        );
    };

    const deleteItem = async (item) => {
        setLoading(true);
        let result;
        if (item.type === 'assignment') {
            result = await classroomAPI.deleteAssignment(item.id);
        } else if (item.type === 'test') {
            result = await classroomAPI.deleteTest(item.id);
        } else if (item.type === 'material') {
            result = await classroomAPI.deleteMaterial(item.id);
        } else if (item.type === 'question') {
            result = await classroomAPI.deleteQuestion(item.id);
        } else {
            result = { success: false, error: "O'chirish imkoniyati yo'q" };
        }

        if (result && result.success) {
            loadTopics();
        } else {
            Alert.alert("Xato", result?.error || "O'chirishda xatolik yuz berdi");
            setLoading(false);
        }
    };

    const loadAssignmentsForTopic = async (topicId, topicData = null) => {
        // Always reload topic data for fresh content
        try {
            console.log(`Loading items for topic ${topicId}`);
            setNow(new Date()); // Update current time immediately

            // Use provided topic data or find it in topics array
            const topic = topicData || topics.find(t => t.id.toString() === topicId.toString());

            const processItems = (items, type) => {
                return (items || []).map(item => {
                    const itemDueDate = item.due_at ? new Date(item.due_at) : null;
                    let status = 'open';
                    if (itemDueDate) {
                        if (itemDueDate < now) {
                            status = 'overdue';
                        } else {
                            const diffHours = (itemDueDate - now) / (1000 * 60 * 60);
                            if (diffHours <= 24) { // Due within 24 hours
                                status = 'due_soon';
                            }
                        }
                    }
                    return { ...item, type, status };
                });
            };

            if (topic && topic.materials && topic.assignments && topic.tests && topic.questions) {
                console.log('Using pre-loaded topic data', topic);

                // If topic already has nested items, use those
                const allItems = [
                    ...processItems(topic.assignments, 'assignment'),
                    ...processItems(topic.materials, 'material'),
                    ...processItems(topic.tests, 'test'),
                    ...processItems(topic.questions, 'question')
                ];

                // Sort by created date (newest first)
                allItems.sort((a, b) => {
                    const dateA = new Date(a.createdAt || a.created_at || 0);
                    const dateB = new Date(b.createdAt || b.created_at || 0);
                    return dateB - dateA;
                });

                setAssignments(prev => ({
                    ...prev,
                    [topicId]: allItems
                }));
                return;
            }

            // Otherwise fetch from API
            const [assignmentsResult, materialsResult, testsResult, questionsResult] = await Promise.all([
                classroomAPI.getTopicAssignments(topicId),
                classroomAPI.getTopicMaterials(topicId),
                classroomAPI.getTopicTests(topicId),
                classroomAPI.getTopicQuestions(topicId)
            ]);

            console.log('API Results:', {
                assignments: assignmentsResult.data,
                materials: materialsResult.data,
                tests: testsResult.data,
                questions: questionsResult.data
            });

            // Combine all items into one array
            const allItems = [
                ...processItems(assignmentsResult.success ? assignmentsResult.data : [], 'assignment'),
                ...processItems(materialsResult.success ? materialsResult.data : [], 'material'),
                ...processItems(testsResult.success ? testsResult.data : [], 'test'),
                ...processItems(questionsResult.success ? questionsResult.data : [], 'question')
            ];

            // Sort by created date (newest first)
            allItems.sort((a, b) => {
                const dateA = new Date(a.createdAt || a.created_at || 0);
                const dateB = new Date(b.createdAt || b.created_at || 0);
                return dateB - dateA;
            });

            setAssignments(prev => ({
                ...prev,
                [topicId]: allItems
            }));
        } catch (error) {
            console.error(`Error loading items for topic ${topicId}:`, error);
        }
    };

    const handleTopicPress = (topicId) => {
        if (expandedTopic === topicId) {
            setExpandedTopic(null);
        } else {
            setExpandedTopic(topicId);
            const topic = topics.find(t => t.id.toString() === topicId.toString());
            loadAssignmentsForTopic(topicId, topic);
        }
    };

    const handleCreateTopic = async () => {
        if (!newTopicName.trim()) {
            Alert.alert('Xato', 'Mavzu nomini kiriting');
            return;
        }

        const result = await classroomAPI.createTopic(classroomId, newTopicName);
        console.log(result);

        if (result.success) {
            setTopics([...topics, result.data]);
            setCreateTopicModal(false);
            setNewTopicName('');
            setExpandedTopic(result.data.id);
            setAssignments(prev => ({
                ...prev,
                [result.data.id]: []
            }));
        } else {
            Alert.alert('Xato', result.error);
        }
    };

    const handleCreateAssignment = async () => {
        if (!newAssignment.title.trim()) {
            Alert.alert('Xato', 'Element nomini kiriting');
            return;
        }

        // Show loading indicator
        setLoading(true);
        let result;

        try {
            switch (newAssignment.type) {
                case 'material':
                    console.log('Creating material with:', {
                        title: newAssignment.title,
                        description: newAssignment.description,
                        file: newAssignment.file ? 'File attached' : 'No file'
                    });

                    result = await classroomAPI.createTopicMaterial(selectedTopic, {
                        title: newAssignment.title,
                        description: newAssignment.description,
                        file: newAssignment.file
                    });
                    break;

                case 'test':
                    console.log('Creating test with:', {
                        title: newAssignment.title,
                        description: newAssignment.description,
                        max_points: parseInt(newAssignment.maxPoints, 10),
                        due_at: newAssignment.dueDate || undefined
                    });

                    result = await classroomAPI.createTopicTest(selectedTopic, {
                        title: newAssignment.title,
                        description: newAssignment.description,
                        max_points: parseInt(newAssignment.maxPoints, 10),
                        due_at: newAssignment.dueDate || undefined,
                        time_limit_minutes: 60, // Default 60 min
                        pass_percent: 70, // Default 70%
                    });
                    break;

                case 'question':
                    console.log('Creating question with:', {
                        title: newAssignment.title,
                        description: newAssignment.description
                    });

                    result = await classroomAPI.createTopicQuestion(selectedTopic, {
                        title: newAssignment.title,
                        description: newAssignment.description
                    });
                    break;

                case 'assignment':
                default:
                    console.log('Creating assignment with:', {
                        title: newAssignment.title,
                        description: newAssignment.description,
                        max_points: parseInt(newAssignment.maxPoints, 10),
                        due_at: newAssignment.dueDate || undefined,
                        file: newAssignment.file ? 'File attached' : 'No file'
                    });

                    result = await classroomAPI.createTopicAssignment(selectedTopic, {
                        title: newAssignment.title,
                        description: newAssignment.description,
                        max_points: parseInt(newAssignment.maxPoints, 10),
                        due_at: newAssignment.dueDate || undefined,
                        file: newAssignment.file
                    });
            }

            console.log('Creation result:', result);

            if (result && result.success) {
                Alert.alert('Muvaffaqiyatli', 'Element muvaffaqiyatli yaratildi');

                // Close modal and reset form
                setCreateAssignmentModal(false);
                resetAssignmentForm();

                // Reload all topics to get fresh data
                await loadTopics();

                // Also reload the specific topic's assignments
                await loadAssignmentsForTopic(selectedTopic);
            } else {
                Alert.alert('Xato', result ? result.error : 'Noma\'lum xatolik');
            }
        } catch (error) {
            console.error('Error creating element:', error);
            Alert.alert('Xato', 'Element yaratishda xatolik yuz berdi');
        } finally {
            setLoading(false);
        }
    };

    const resetAssignmentForm = () => {
        setNewAssignment({
            title: '',
            description: '',
            dueDate: '',
            maxPoints: '100',
            type: 'assignment',
            file: null
        });
    };

    const getItemIcon = (type) => {
        switch (type) {
            case 'material':
                return { icon: 'file-text', color: '#2196f3' };
            case 'test':
            case 'quiz':
                return { icon: 'help-circle', color: '#7b1fa2' };
            case 'question':
                return { icon: 'message-square', color: '#9c27b0' };
            case 'assignment':
            default:
                return { icon: 'clipboard', color: '#f57c00' };
        }
    };

    const renderTopic = ({ item }) => {
        const isExpanded = expandedTopic === item.id;
        const topicAssignments = assignments[item.id] || [];
        const isLoading = isExpanded && !assignments[item.id];

        return (
            <View style={styles.topicContainer}>
                <TouchableOpacity
                    style={[
                        styles.topicHeader,
                        { backgroundColor: theme.cardBackground }
                    ]}
                    onPress={() => handleTopicPress(item.id)}
                >
                    <Text style={[styles.topicName, { color: theme.text }]}>
                        {item.title}
                    </Text>
                    <Feather
                        name={isExpanded ? 'chevron-up' : 'chevron-down'}
                        size={20}
                        color={theme.secondaryText}
                    />
                </TouchableOpacity>

                {isExpanded && (
                    <View style={styles.assignmentsContainer}>
                        {isLoading ? (
                            <View style={styles.loadingContainer}>
                                <ActivityIndicator size="small" color={theme.primary} />
                            </View>
                        ) : (
                            <>
                                {role === 'teacher' && (
                                    <TouchableOpacity
                                        onPress={() => {
                                            setSelectedTopic(item.id);
                                            navigation.navigate('ContentTypeSelection', {
                                                topicId: item.id,
                                                topicTitle: item.title || item.name
                                            });
                                        }}
                                        style={[styles.addAssignmentButton, { backgroundColor: theme.primary + '20' }]}
                                    >
                                        <Feather name="plus" size={16} color={theme.primary} />
                                        <Text style={[styles.addAssignmentButtonText, { color: theme.primary }]}>
                                            Yangi element qo'shish
                                        </Text>
                                    </TouchableOpacity>
                                )}

                                {topicAssignments.length === 0 ? (
                                    <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
                                        Bu mavzuda vazifalar yo'q
                                    </Text>
                                ) : (
                                    topicAssignments.map((item, index) => {
                                        // Render functions for different types
                                        if (item.type === 'material') {
                                            return (
                                                <View key={`${item.id}_${index}`} style={[styles.cardItem, { backgroundColor: theme.cardBackground }]}>
                                                    <View style={styles.cardHeaderRow}>
                                                        <View style={[styles.iconBox, { backgroundColor: '#2196f3' }]}>
                                                            <Feather name="file-text" size={24} color="#fff" />
                                                        </View>
                                                        <View style={styles.cardContent}>
                                                            <View style={styles.cardTitleRow}>
                                                                <Text style={[styles.cardTitle, { color: theme.text }]}>{item.title}</Text>
                                                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                                                    <View style={[styles.tagContainer, { backgroundColor: 'rgba(33, 150, 243, 0.2)' }]}>
                                                                        <Text style={[styles.tagText, { color: '#2196f3' }]}>MATERIAL</Text>
                                                                    </View>
                                                                    {role === 'teacher' && (
                                                                        <TouchableOpacity onPress={(e) => handleItemOptions(item, e)}>
                                                                            <Feather name="more-vertical" size={20} color={theme.secondaryText} />
                                                                        </TouchableOpacity>
                                                                    )}
                                                                </View>
                                                            </View>
                                                            <Text style={[styles.cardDescription, { color: theme.secondaryText }]} numberOfLines={2}>
                                                                {item.description}
                                                            </Text>
                                                        </View>
                                                    </View>

                                                    {role === 'teacher' && (
                                                        <View style={styles.teacherActionRow}>
                                                            <TouchableOpacity
                                                                style={[styles.teacherActionButton, { backgroundColor: '#2196f3' }]}
                                                                onPress={() => handleEditItem(item)}
                                                            >
                                                                <Feather name="edit-2" size={16} color="#fff" />
                                                                <Text style={styles.teacherActionText}>Tahrirlash</Text>
                                                            </TouchableOpacity>
                                                            <TouchableOpacity
                                                                style={[styles.teacherActionButton, { backgroundColor: '#f44336' }]}
                                                                onPress={() => confirmDelete(item)}
                                                            >
                                                                <Feather name="trash-2" size={16} color="#fff" />
                                                                <Text style={styles.teacherActionText}>O'chirish</Text>
                                                            </TouchableOpacity>
                                                        </View>
                                                    )}

                                                    <TouchableOpacity
                                                        style={[styles.detailsButton, { backgroundColor: theme.background, borderColor: theme.border }]}
                                                        onPress={() => navigation.navigate('ClassworkDetail', {
                                                            itemId: item.id,
                                                            itemType: 'material',
                                                            topicId: item.topicId,
                                                            item: item,
                                                            role
                                                        })}
                                                    >
                                                        <Feather name="eye" size={16} color={theme.text} />
                                                        <Text style={[styles.detailsButtonText, { color: theme.text }]}>Batafsil</Text>
                                                    </TouchableOpacity>
                                                </View>
                                            );
                                        }

                                        if (item.type === 'assignment') {
                                            const submission = item.submitions && item.submitions.length > 0 ? item.submitions[0] : null;
                                            const isGraded = submission && submission.grade !== null;
                                            const isSubmitted = !!submission || item.isSubmitted;
                                            const dueDate = item.dueDate || item.due_at;
                                            const isPastDue = dueDate && now > new Date(dueDate);

                                            return (
                                                <View key={`${item.id}_${index}`} style={[styles.cardItem, { backgroundColor: theme.cardBackground }]}>
                                                    <View style={styles.cardHeaderRow}>
                                                        <View style={[styles.iconBox, { backgroundColor: '#00c853' }]}>
                                                            <Feather name="edit-3" size={24} color="#fff" />
                                                        </View>
                                                        <View style={styles.cardContent}>
                                                            <View style={styles.cardTitleRow}>
                                                                <Text style={[styles.cardTitle, { color: theme.text }]}>{item.title}</Text>
                                                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                                                    <View style={[styles.tagContainer, { backgroundColor: 'rgba(0, 200, 83, 0.2)' }]}>
                                                                        <Text style={[styles.tagText, { color: '#00c853' }]}>TOPSHIRIQ</Text>
                                                                    </View>
                                                                    {role === 'teacher' && (
                                                                        <TouchableOpacity onPress={(e) => handleItemOptions(item, e)}>
                                                                            <Feather name="more-vertical" size={20} color={theme.secondaryText} />
                                                                        </TouchableOpacity>
                                                                    )}
                                                                </View>
                                                            </View>
                                                            <Text style={[styles.cardDescription, { color: theme.secondaryText }]} numberOfLines={2}>
                                                                {item.description}
                                                            </Text>

                                                            <View style={styles.metaContainer}>
                                                                {dueDate && (
                                                                    <View style={[styles.metaItem, { backgroundColor: theme.background }]}>
                                                                        <Feather name="clock" size={12} color={theme.secondaryText} />
                                                                        <Text style={[styles.metaText, { color: theme.secondaryText }]}>
                                                                            {new Date(dueDate).toLocaleDateString('uz-UZ', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                                                        </Text>
                                                                    </View>
                                                                )}
                                                                <View style={[styles.metaItem, { backgroundColor: theme.background }]}>
                                                                    <Feather name="award" size={12} color="#2196f3" />
                                                                    <Text style={[styles.metaText, { color: '#2196f3' }]}>
                                                                        {item.max_points || item.maxPoints} ball
                                                                    </Text>
                                                                </View>
                                                            </View>
                                                        </View>
                                                    </View>

                                                    {role === 'teacher' ? (
                                                        <View style={styles.teacherActionRow}>
                                                            <TouchableOpacity
                                                                style={[styles.teacherActionButton, { backgroundColor: '#2196f3' }]}
                                                                onPress={() => handleEditItem(item)}
                                                            >
                                                                <Feather name="edit-2" size={16} color="#fff" />
                                                                <Text style={styles.teacherActionText}>Tahrirlash</Text>
                                                            </TouchableOpacity>
                                                            <TouchableOpacity
                                                                style={[styles.teacherActionButton, { backgroundColor: '#f44336' }]}
                                                                onPress={() => confirmDelete(item)}
                                                            >
                                                                <Feather name="trash-2" size={16} color="#fff" />
                                                                <Text style={styles.teacherActionText}>O'chirish</Text>
                                                            </TouchableOpacity>
                                                        </View>
                                                    ) : (
                                                        <>
                                                            {isGraded ? (
                                                                <View style={[styles.statusBox, { backgroundColor: '#00c853' }]}>
                                                                    <Text style={styles.statusText}>{submission.grade} / {item.max_points || 100}</Text>
                                                                </View>
                                                            ) : isSubmitted ? (
                                                                <View style={[styles.statusBox, { backgroundColor: '#ff9800' }]}>
                                                                    <Text style={styles.statusText}>Baholanish kutilmoqda</Text>
                                                                </View>
                                                            ) : isPastDue ? (
                                                                <View style={[styles.lockedStatusBox, { backgroundColor: theme.cardBackground, borderColor: '#ef4444', marginBottom: 12 }]}>
                                                                    <Feather name="lock" size={18} color="#ef4444" />
                                                                    <Text style={[styles.lockedStatusText, { color: '#ef4444' }]}>Topshirish vaqti tugadi</Text>
                                                                </View>
                                                            ) : (
                                                                <TouchableOpacity
                                                                    style={[styles.actionButton, { backgroundColor: '#00c853' }]}
                                                                    onPress={() => navigation.navigate('ClassworkDetail', {
                                                                        itemId: item.id,
                                                                        itemType: 'assignment',
                                                                        topicId: item.topicId,
                                                                        item: item,
                                                                        role,
                                                                        autoOpenSubmit: true
                                                                    })}
                                                                >
                                                                    <Feather name="upload" size={18} color="#fff" />
                                                                    <Text style={styles.actionButtonText}>Vazifani topshirish</Text>
                                                                </TouchableOpacity>
                                                            )}
                                                        </>
                                                    )}

                                                    <TouchableOpacity
                                                        style={[styles.detailsButton, { backgroundColor: theme.background, borderColor: theme.border }]}
                                                        onPress={() => navigation.navigate('ClassworkDetail', {
                                                            itemId: item.id,
                                                            itemType: 'assignment',
                                                            topicId: item.topicId,
                                                            item: item,
                                                            role
                                                        })}
                                                    >
                                                        <Feather name="eye" size={16} color={theme.text} />
                                                        <Text style={[styles.detailsButtonText, { color: theme.text }]}>Batafsil</Text>
                                                    </TouchableOpacity>
                                                </View>
                                            );
                                        }

                                        if (item.type === 'test') {
                                            const questionsCount = item.totalQuestions || item.questions_count || 0;
                                            const timeLimit = item.timeLimit || item.time_limit_minutes || 30;
                                            const passPercent = item.passingScore || item.pass_percent || 60;

                                            const startTime = item.startDate ? new Date(item.startDate) : (item.start_time ? new Date(item.start_time) : null);
                                            const endTime = item.endDate ? new Date(item.endDate) : (item.end_time ? new Date(item.end_time) : null);

                                            let isAvailable = true;
                                            let isUpcoming = false;
                                            let isEnded = false;

                                            if (startTime && now < startTime) {
                                                isAvailable = false;
                                                isUpcoming = true;
                                            } else if (endTime && now > endTime) {
                                                isAvailable = false;
                                                isEnded = true;
                                            }

                                            return (
                                                <View key={`${item.id}_${index}`} style={[styles.cardItem, { backgroundColor: theme.cardBackground }]}>
                                                    <View style={styles.cardHeaderRow}>
                                                        <View style={[styles.iconBox, { backgroundColor: '#9c27b0' }]}>
                                                            <Feather name="check-square" size={24} color="#fff" />
                                                        </View>
                                                        <View style={styles.cardContent}>
                                                            <View style={styles.cardTitleRow}>
                                                                <Text style={[styles.cardTitle, { color: theme.text }]}>{item.title}</Text>
                                                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                                                    <View style={[styles.tagContainer, { backgroundColor: 'rgba(156, 39, 176, 0.2)' }]}>
                                                                        <Text style={[styles.tagText, { color: '#9c27b0' }]}>TEST</Text>
                                                                    </View>
                                                                    {role === 'teacher' && (
                                                                        <TouchableOpacity onPress={(e) => handleItemOptions(item, e)}>
                                                                            <Feather name="more-vertical" size={20} color={theme.secondaryText} />
                                                                        </TouchableOpacity>
                                                                    )}
                                                                </View>
                                                            </View>
                                                            <Text style={[styles.cardDescription, { color: theme.secondaryText }]} numberOfLines={2}>
                                                                {item.description}
                                                            </Text>

                                                            <View style={styles.metaContainer}>
                                                                <View style={[styles.metaItem, { backgroundColor: theme.background }]}>
                                                                    <Text style={[styles.metaText, { color: theme.secondaryText }]}>
                                                                        {questionsCount} savol
                                                                    </Text>
                                                                </View>
                                                                <View style={[styles.metaItem, { backgroundColor: theme.background }]}>
                                                                    <Text style={[styles.metaText, { color: theme.secondaryText }]}>
                                                                        {timeLimit} daqiqa
                                                                    </Text>
                                                                </View>
                                                                <View style={[styles.metaItem, { backgroundColor: theme.background }]}>
                                                                    <Text style={[styles.metaText, { color: theme.secondaryText }]}>
                                                                        {passPercent}% o'tish
                                                                    </Text>
                                                                </View>
                                                            </View>
                                                        </View>
                                                    </View>

                                                    {role === 'teacher' ? (
                                                        <View style={styles.teacherActionRow}>
                                                            <TouchableOpacity
                                                                style={[styles.teacherActionButton, { backgroundColor: '#2196f3' }]}
                                                                onPress={() => handleEditItem(item)}
                                                            >
                                                                <Feather name="edit-2" size={16} color="#fff" />
                                                                <Text style={styles.teacherActionText}>Tahrirlash</Text>
                                                            </TouchableOpacity>
                                                            <TouchableOpacity
                                                                style={[styles.teacherActionButton, { backgroundColor: '#f44336' }]}
                                                                onPress={() => confirmDelete(item)}
                                                            >
                                                                <Feather name="trash-2" size={16} color="#fff" />
                                                                <Text style={styles.teacherActionText}>O'chirish</Text>
                                                            </TouchableOpacity>
                                                        </View>
                                                    ) : (
                                                        <>
                                                            {isAvailable ? (
                                                                <TouchableOpacity
                                                                    style={[styles.actionButton, { backgroundColor: '#9c27b0' }]}
                                                                    onPress={() => navigation.navigate('ClassroomTest', {
                                                                        testId: item.id,
                                                                        classroomId: classroomId,
                                                                        testTitle: item.title,
                                                                        timeLimit: timeLimit
                                                                    })}
                                                                >
                                                                    <Feather name="play-circle" size={18} color="#fff" />
                                                                    <Text style={styles.actionButtonText}>Testni boshlash</Text>
                                                                </TouchableOpacity>
                                                            ) : isUpcoming ? (
                                                                <View style={[styles.lockedStatusBox, { backgroundColor: theme.cardBackground, borderColor: theme.primary, borderStyle: 'solid' }]}>
                                                                    <Feather name="clock" size={24} color={theme.primary} />
                                                                    <View style={{ flex: 1, marginLeft: 12 }}>
                                                                        <Text style={[styles.lockedStatusText, { color: theme.primary, fontSize: 13, marginBottom: 2 }]}>
                                                                            Test boshlanishiga qoldi:
                                                                        </Text>
                                                                        <Text style={{ fontSize: 20, color: theme.primary, fontWeight: '900', letterSpacing: 1 }}>
                                                                            {getCountdownText(item.startDate || item.start_time)}
                                                                        </Text>
                                                                    </View>
                                                                </View>
                                                            ) : (
                                                                <View style={[styles.lockedStatusBox, { backgroundColor: theme.cardBackground, borderColor: '#64748b', opacity: 0.8 }]}>
                                                                    <Feather name="lock" size={20} color="#64748b" />
                                                                    <View style={{ flex: 1, marginLeft: 12 }}>
                                                                        <Text style={[styles.lockedStatusText, { color: '#64748b', fontSize: 16 }]}>
                                                                            Test vaqti yakunlandi
                                                                        </Text>
                                                                    </View>
                                                                </View>
                                                            )}
                                                        </>
                                                    )}

                                                    <TouchableOpacity
                                                        style={[styles.detailsButton, { backgroundColor: theme.background, borderColor: theme.border }]}
                                                        onPress={() => navigation.navigate('ClassworkDetail', {
                                                            itemId: item.id,
                                                            itemType: 'test',
                                                            topicId: item.topicId,
                                                            item: item,
                                                            role
                                                        })}
                                                    >
                                                        <Feather name="eye" size={16} color={theme.text} />
                                                        <Text style={[styles.detailsButtonText, { color: theme.text }]}>Batafsil</Text>
                                                    </TouchableOpacity>
                                                </View>
                                            );
                                        }

                                        if (item.type === 'question') {
                                            return (
                                                <View key={`${item.id}_${index}`} style={[styles.cardItem, { backgroundColor: theme.cardBackground }]}>
                                                    <View style={styles.cardHeaderRow}>
                                                        <View style={[styles.iconBox, { backgroundColor: '#ff9800' }]}>
                                                            <Feather name="help-circle" size={24} color="#fff" />
                                                        </View>
                                                        <View style={styles.cardContent}>
                                                            <View style={styles.cardTitleRow}>
                                                                <Text style={[styles.cardTitle, { color: theme.text }]}>{item.title}</Text>
                                                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                                                    <View style={[styles.tagContainer, { backgroundColor: 'rgba(255, 152, 0, 0.2)' }]}>
                                                                        <Text style={[styles.tagText, { color: '#ff9800' }]}>SAVOL</Text>
                                                                    </View>
                                                                    {role === 'teacher' && (
                                                                        <TouchableOpacity onPress={(e) => handleItemOptions(item, e)}>
                                                                            <Feather name="more-vertical" size={20} color={theme.secondaryText} />
                                                                        </TouchableOpacity>
                                                                    )}
                                                                </View>
                                                            </View>
                                                            <Text style={[styles.cardDescription, { color: theme.secondaryText }]} numberOfLines={2}>
                                                                {item.description}
                                                            </Text>
                                                        </View>
                                                    </View>

                                                    {role === 'teacher' ? (
                                                        <View style={styles.teacherActionRow}>
                                                            <TouchableOpacity
                                                                style={[styles.teacherActionButton, { backgroundColor: '#2196f3' }]}
                                                                onPress={() => handleEditItem(item)}
                                                            >
                                                                <Feather name="edit-2" size={16} color="#fff" />
                                                                <Text style={styles.teacherActionText}>Tahrirlash</Text>
                                                            </TouchableOpacity>
                                                            <TouchableOpacity
                                                                style={[styles.teacherActionButton, { backgroundColor: '#f44336' }]}
                                                                onPress={() => confirmDelete(item)}
                                                            >
                                                                <Feather name="trash-2" size={16} color="#fff" />
                                                                <Text style={styles.teacherActionText}>O'chirish</Text>
                                                            </TouchableOpacity>
                                                        </View>
                                                    ) : (
                                                        <TouchableOpacity
                                                            style={[styles.actionButton, { backgroundColor: '#ff9800' }]}
                                                            onPress={() => navigation.navigate('ClassworkDetail', {
                                                                itemId: item.id,
                                                                itemType: 'question',
                                                                topicId: item.topicId,
                                                                item: item,
                                                                role
                                                            })}
                                                        >
                                                            <Feather name="message-square" size={18} color="#fff" />
                                                            <Text style={styles.actionButtonText}>Javob berish</Text>
                                                        </TouchableOpacity>
                                                    )}

                                                    <TouchableOpacity
                                                        style={[styles.detailsButton, { backgroundColor: theme.background, borderColor: theme.border }]}
                                                        onPress={() => navigation.navigate('ClassworkDetail', {
                                                            itemId: item.id,
                                                            itemType: 'question',
                                                            topicId: item.topicId,
                                                            item: item,
                                                            role
                                                        })}
                                                    >
                                                        <Feather name="eye" size={16} color={theme.text} />
                                                        <Text style={[styles.detailsButtonText, { color: theme.text }]}>Batafsil</Text>
                                                    </TouchableOpacity>
                                                </View>
                                            );
                                        }

                                        // Fallback for other types or generic rendering
                                        return null;
                                    })
                                )}
                            </>
                        )}
                    </View>
                )}
            </View>
        );
    };

    if (loading) {
        return (
            <View style={[styles.container, styles.centerContent]}>
                <ActivityIndicator size="large" color={theme.primary} />
            </View>
        );
    }

    return (
        <View style={styles.container}>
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
                            top: menuPosition.y,
                            left: menuPosition.x,
                            shadowColor: isDark ? '#000' : '#888'
                        }
                    ]}>
                        <TouchableOpacity style={styles.menuItem} onPress={() => handleEditItem(selectedItem)}>
                            <Feather name="edit-2" size={18} color={theme.text} />
                            <Text style={[styles.menuItemText, { color: theme.text }]}>Tahrirlash</Text>
                        </TouchableOpacity>
                        <View style={[styles.menuDivider, { backgroundColor: theme.border }]} />
                        <TouchableOpacity style={styles.menuItem} onPress={() => confirmDelete(selectedItem)}>
                            <Feather name="trash-2" size={18} color="#f44336" />
                            <Text style={[styles.menuItemText, { color: "#f44336" }]}>O'chirish</Text>
                        </TouchableOpacity>
                    </View>
                </TouchableOpacity>
            </Modal>

            <FlatList
                data={topics}
                renderItem={renderTopic}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        colors={[theme.primary]}
                        tintColor={theme.primary}
                    />
                }
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Feather name="book" size={64} color={theme.secondaryText} />
                        <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
                            {role === 'teacher'
                                ? 'Hali mavzular yo\'q. "+" tugmasini bosib yangi mavzu qo\'shing'
                                : 'Hali mavzular yo\'q'
                            }
                        </Text>
                    </View>
                }
            />

            {/* FAB for Teachers */}
            {role === 'teacher' && (
                <TouchableOpacity
                    style={[styles.fab, { backgroundColor: theme.primary }]}
                    onPress={() => setCreateTopicModal(true)}
                >
                    <Feather name="plus" size={24} color="#fff" />
                </TouchableOpacity>
            )}

            {/* Create Topic Modal */}
            <Modal
                visible={createTopicModal}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setCreateTopicModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, styles.modalSmall, { backgroundColor: theme.cardBackground }]}>
                        <View style={styles.modalHeader}>
                            <Text style={[styles.modalTitle, { color: theme.text }]}>
                                Yangi mavzu qo'shish
                            </Text>
                            <TouchableOpacity onPress={() => setCreateTopicModal(false)}>
                                <Feather name="x" size={24} color={theme.text} />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.modalBody}>
                            <Text style={[styles.label, { color: theme.text }]}>Mavzu nomi</Text>
                            <TextInput
                                style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                                placeholder="Masalan: 1-bo'lim. Kirish"
                                placeholderTextColor={theme.secondaryText}
                                value={newTopicName}
                                onChangeText={setNewTopicName}
                            />
                        </View>

                        <View style={styles.modalFooter}>
                            <TouchableOpacity
                                style={[styles.button, styles.buttonSecondary, { borderColor: theme.border }]}
                                onPress={() => setCreateTopicModal(false)}
                            >
                                <Text style={[styles.buttonText, { color: theme.text }]}>Bekor qilish</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.button, styles.buttonPrimary, { backgroundColor: theme.primary }]}
                                onPress={handleCreateTopic}
                            >
                                <Text style={styles.buttonTextPrimary}>Qo'shish</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Create Assignment Modal */}
            <Modal
                visible={createAssignmentModal}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setCreateAssignmentModal(false)}
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={styles.modalOverlay}
                >
                    <View style={[styles.modalContent, { backgroundColor: theme.cardBackground }]}>
                        <View style={styles.modalHeader}>
                            <Text style={[styles.modalTitle, { color: theme.text }]}>
                                {newAssignment.type === 'material' ? 'Yangi material qo\'shish' :
                                    newAssignment.type === 'test' ? 'Yangi test qo\'shish' :
                                        newAssignment.type === 'question' ? 'Yangi savol qo\'shish' :
                                            'Yangi vazifa qo\'shish'}
                            </Text>
                            <TouchableOpacity onPress={() => setCreateAssignmentModal(false)}>
                                <Feather name="x" size={24} color={theme.text} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                            {/* Type Selection */}
                            <View style={styles.inputGroup}>
                                <Text style={[styles.label, { color: theme.text }]}>Turi *</Text>
                                <View style={styles.typeSelectionContainer}>
                                    <TouchableOpacity
                                        style={[styles.typeOption,
                                        newAssignment.type === 'assignment' && { backgroundColor: '#f57c00' + '30', borderColor: '#f57c00' }]}
                                        onPress={() => setNewAssignment({ ...newAssignment, type: 'assignment' })}
                                    >
                                        <Feather name="clipboard" size={20}
                                            color={newAssignment.type === 'assignment' ? '#f57c00' : theme.secondaryText} />
                                        <Text style={[styles.typeText,
                                        { color: newAssignment.type === 'assignment' ? '#f57c00' : theme.secondaryText }]}>
                                            Vazifa
                                        </Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={[styles.typeOption,
                                        newAssignment.type === 'material' && { backgroundColor: '#2196f3' + '30', borderColor: '#2196f3' }]}
                                        onPress={() => setNewAssignment({ ...newAssignment, type: 'material' })}
                                    >
                                        <Feather name="file-text" size={20}
                                            color={newAssignment.type === 'material' ? '#2196f3' : theme.secondaryText} />
                                        <Text style={[styles.typeText,
                                        { color: newAssignment.type === 'material' ? '#2196f3' : theme.secondaryText }]}>
                                            Material
                                        </Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={[styles.typeOption,
                                        newAssignment.type === 'test' && { backgroundColor: '#7b1fa2' + '30', borderColor: '#7b1fa2' }]}
                                        onPress={() => setNewAssignment({ ...newAssignment, type: 'test' })}
                                    >
                                        <Feather name="help-circle" size={20}
                                            color={newAssignment.type === 'test' ? '#7b1fa2' : theme.secondaryText} />
                                        <Text style={[styles.typeText,
                                        { color: newAssignment.type === 'test' ? '#7b1fa2' : theme.secondaryText }]}>
                                            Test
                                        </Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={[styles.typeOption,
                                        newAssignment.type === 'question' && { backgroundColor: '#9c27b0' + '30', borderColor: '#9c27b0' }]}
                                        onPress={() => setNewAssignment({ ...newAssignment, type: 'question' })}
                                    >
                                        <Feather name="message-square" size={20}
                                            color={newAssignment.type === 'question' ? '#9c27b0' : theme.secondaryText} />
                                        <Text style={[styles.typeText,
                                        { color: newAssignment.type === 'question' ? '#9c27b0' : theme.secondaryText }]}>
                                            Savol
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            </View>

                            {/* Title */}
                            <View style={styles.inputGroup}>
                                <Text style={[styles.label, { color: theme.text }]}>
                                    {newAssignment.type === 'material' ? 'Material nomi *' :
                                        newAssignment.type === 'test' ? 'Test nomi *' :
                                            newAssignment.type === 'question' ? 'Savol *' :
                                                'Vazifa nomi *'}
                                </Text>
                                <TextInput
                                    style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                                    placeholder="Vazifa nomini kiriting"
                                    placeholderTextColor={theme.secondaryText}
                                    value={newAssignment.title}
                                    onChangeText={(text) => setNewAssignment({ ...newAssignment, title: text })}
                                />
                            </View>

                            {/* Description */}
                            <View style={styles.inputGroup}>
                                <Text style={[styles.label, { color: theme.text }]}>Tavsif</Text>
                                <TextInput
                                    style={[styles.input, styles.textArea, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                                    placeholder="Vazifa haqida qo'shimcha ma'lumot"
                                    placeholderTextColor={theme.secondaryText}
                                    value={newAssignment.description}
                                    onChangeText={(text) => setNewAssignment({ ...newAssignment, description: text })}
                                    multiline
                                    numberOfLines={3}
                                />
                            </View>

                            {/* Due Date - Only show for assignments and tests */}
                            {(newAssignment.type === 'assignment' || newAssignment.type === 'test') && (
                                <View style={styles.inputGroup}>
                                    <Text style={[styles.label, { color: theme.text }]}>Muddat (ixtiyoriy)</Text>
                                    <TextInput
                                        style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                                        placeholder="YYYY-MM-DD formatida"
                                        placeholderTextColor={theme.secondaryText}
                                        value={newAssignment.dueDate}
                                        onChangeText={(text) => setNewAssignment({ ...newAssignment, dueDate: text })}
                                    />
                                </View>
                            )}

                            {/* Points - Only show for assignments and tests */}
                            {(newAssignment.type === 'assignment' || newAssignment.type === 'test') && (
                                <View style={styles.inputGroup}>
                                    <Text style={[styles.label, { color: theme.text }]}>Maksimal ball</Text>
                                    <TextInput
                                        style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                                        placeholder="Masalan: 100"
                                        placeholderTextColor={theme.secondaryText}
                                        value={newAssignment.maxPoints}
                                        onChangeText={(text) => setNewAssignment({ ...newAssignment, maxPoints: text })}
                                        keyboardType="numeric"
                                    />
                                </View>
                            )}

                            {/* File Upload - Show for materials */}
                            {newAssignment.type === 'material' && (
                                <View style={styles.inputGroup}>
                                    <Text style={[styles.label, { color: theme.text }]}>Fayl</Text>
                                    <TouchableOpacity
                                        style={[styles.fileSelector, { backgroundColor: theme.background, borderColor: theme.border }]}
                                        onPress={() => {
                                            Alert.alert('Ma\'lumot', 'Fayl tanlash funksiyasi test rejimida ishlamaydi');
                                            // Note: In a real app, add document picker here
                                        }}
                                    >
                                        <Feather name="upload" size={20} color={theme.primary} />
                                        <Text style={[styles.fileSelectorText, { color: theme.text }]}>
                                            {newAssignment.file ? 'Fayl tanlandi' : 'Fayl tanlash'}
                                        </Text>
                                    </TouchableOpacity>
                                    {newAssignment.file && (
                                        <Text style={[styles.selectedFile, { color: theme.secondaryText }]} numberOfLines={1}>
                                            {typeof newAssignment.file === 'string' ? newAssignment.file.split('/').pop() : 'Fayl'}
                                        </Text>
                                    )}
                                </View>
                            )}
                        </ScrollView>

                        <View style={styles.modalFooter}>
                            <TouchableOpacity
                                style={[styles.button, styles.buttonSecondary, { borderColor: theme.border }]}
                                onPress={() => {
                                    setCreateAssignmentModal(false);
                                    resetAssignmentForm();
                                }}
                            >
                                <Text style={[styles.buttonText, { color: theme.text }]}>Bekor qilish</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.button, styles.buttonPrimary, { backgroundColor: theme.primary }]}
                                onPress={handleCreateAssignment}
                            >
                                <Text style={styles.buttonTextPrimary}>Qo'shish</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    centerContent: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    listContent: {
        padding: 16,
        paddingBottom: 80,
    },
    topicContainer: {
        marginBottom: 16,
    },
    topicHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        borderRadius: 12,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        marginBottom: 8,
    },
    topicName: {
        fontSize: 18,
        fontWeight: '600',
    },
    assignmentsContainer: {
        marginTop: 4,
    },
    // New Card Styles
    cardItem: {
        borderRadius: 12,
        marginBottom: 12,
        padding: 16,
        elevation: 1,
    },
    cardHeaderRow: {
        flexDirection: 'row',
        marginBottom: 12,
    },
    iconBox: {
        width: 44,
        height: 44,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    cardContent: {
        flex: 1,
    },
    cardTitleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 4,
        flexWrap: 'wrap',
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: '700',
        flex: 1,
        marginRight: 8,
    },
    tagContainer: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
    },
    tagText: {
        fontSize: 10,
        fontWeight: '700',
        textTransform: 'uppercase',
    },
    cardDescription: {
        fontSize: 14,
        lineHeight: 20,
        marginBottom: 8,
    },
    metaContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginTop: 4,
    },
    metaItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        gap: 4,
    },
    metaText: {
        fontSize: 12,
        fontWeight: '500',
    },
    statusBox: {
        padding: 12,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 8,
    },
    statusText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 14,
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
        borderRadius: 8,
        gap: 8,
        marginBottom: 8,
    },
    actionButtonText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 15,
    },
    detailsButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 10,
        borderRadius: 8,
        borderWidth: 1,
        borderStyle: 'dashed',
        gap: 8,
    },
    detailsButtonText: {
        fontWeight: '500',
        fontSize: 14,
    },
    // Modal & Form Styles
    assignmentTitleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    typeSelectionContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        marginVertical: 8,
    },
    typeOption: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 10,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#e0e0e0',
        backgroundColor: '#f5f5f5',
        width: '48%',
        marginBottom: 8,
        gap: 8,
    },
    typeText: {
        fontSize: 14,
        fontWeight: '500',
    },
    fileSelector: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
        borderRadius: 4,
        borderWidth: 1,
        gap: 8,
    },
    fileSelectorText: {
        fontSize: 14,
    },
    selectedFile: {
        fontSize: 12,
        marginTop: 4,
    },
    loadingContainer: {
        padding: 16,
        alignItems: 'center',
    },
    addAssignmentButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
        borderRadius: 8,
        marginBottom: 12,
        marginHorizontal: 4,
    },
    addAssignmentButtonText: {
        marginLeft: 8,
        fontWeight: '600',
    },
    emptyContainer: {
        alignItems: 'center',
        paddingVertical: 64,
    },
    emptyText: {
        fontSize: 15,
        textAlign: 'center',
        marginTop: 8,
    },
    fab: {
        position: 'absolute',
        right: 16,
        bottom: 16,
        width: 56,
        height: 56,
        borderRadius: 28,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        maxHeight: '90%',
    },
    modalSmall: {
        maxHeight: '60%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(0, 0, 0, 0.1)',
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '600',
    },
    modalBody: {
        padding: 20,
    },
    modalFooter: {
        flexDirection: 'row',
        padding: 20,
        gap: 12,
        borderTopWidth: 1,
        borderTopColor: 'rgba(0, 0, 0, 0.1)',
    },
    inputGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 14,
        fontWeight: '500',
        marginBottom: 8,
    },
    input: {
        borderWidth: 1,
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
    },
    textArea: {
        minHeight: 100,
        textAlignVertical: 'top',
    },
    button: {
        flex: 1,
        padding: 14,
        borderRadius: 8,
        alignItems: 'center',
    },
    buttonSecondary: {
        borderWidth: 1,
    },
    buttonPrimary: {
        elevation: 2,
    },
    buttonText: {
        fontSize: 16,
        fontWeight: '600',
    },
    buttonTextPrimary: {
        color: '#fff',
        fontSize: 16,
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
    teacherActionRow: {
        flexDirection: 'row',
        gap: 8,
        marginTop: 12,
        marginBottom: 8,
    },
    teacherActionButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 10,
        borderRadius: 8,
    },
    teacherActionText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '600',
    },
    lockedStatusBox: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
        borderRadius: 8,
        borderWidth: 1,
        borderStyle: 'dashed',
        gap: 12,
        marginBottom: 8,
    },
    lockedStatusText: {
        fontWeight: '700',
        fontSize: 14,
    },
});
