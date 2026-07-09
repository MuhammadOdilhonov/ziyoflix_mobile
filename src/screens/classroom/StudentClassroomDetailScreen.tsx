// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    Image,
    Dimensions,
    StatusBar,
    Platform
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../context/ThemeContext';
import { classroomAPI } from '../../services/apiClassroom';
import LinearGradient from 'react-native-linear-gradient';

const { width } = Dimensions.get('window');

export default function StudentClassroomDetailScreen({ route, navigation }) {
    const { classroomId, studentId } = route.params;
    const { theme, isDark } = useTheme();
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState(null);

    useEffect(() => {
        fetchData();
    }, [classroomId, studentId]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await classroomAPI.getStudentClassroomDetail(classroomId, studentId);
            if (res.success) {
                setData(res.data);
            }
        } catch (error) {
            console.error('Error fetching student details:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <View style={[styles.container, styles.centerContent, { backgroundColor: theme.background }]}>
                <ActivityIndicator size="large" color={theme.primary} />
            </View>
        );
    }

    if (!data) {
        return (
            <View style={[styles.container, styles.centerContent, { backgroundColor: theme.background }]}>
                <Text style={{ color: theme.secondaryText }}>Ma'lumotlar yuklanmadi</Text>
            </View>
        );
    }

    const { student, classroom, statistics, grades } = data;
    const fullName = `${student.first_name || ''} ${student.last_name || ''}`.trim() || student.username;

    const StatItem = ({ icon, label, value, color, iconType = 'feather' }) => (
        <View style={[styles.statItem, { backgroundColor: theme.cardBackground }]}>
            <View style={[styles.statIconBox, { backgroundColor: color + '15' }]}>
                {iconType === 'feather' ? (
                    <Feather name={icon} size={20} color={color} />
                ) : (
                    <MaterialCommunityIcons name={icon} size={22} color={color} />
                )}
            </View>
            <View style={styles.statContent}>
                <Text style={[styles.statLabel, { color: theme.secondaryText }]}>{label}</Text>
                <Text style={[styles.statValue, { color: theme.text }]}>{value}</Text>
            </View>
        </View>
    );

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                {/* Header Banner */}
                <View style={styles.headerBanner}>
                    <LinearGradient
                        colors={[theme.primary, theme.primary + 'CC']}
                        style={StyleSheet.absoluteFill}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                    />

                    <TouchableOpacity
                        onPress={() => navigation.goBack()}
                        style={[styles.backButton, { top: Platform.OS === 'ios' ? 60 : 40 }]}
                    >
                        <Ionicons name="chevron-back" size={28} color="#fff" />
                    </TouchableOpacity>

                    <View style={styles.bannerContent}>
                        <Text style={styles.classroomTitle}>{classroom?.name}</Text>
                        <Text style={styles.classroomSubject}>{classroom?.subject}</Text>
                    </View>
                </View>

                {/* Profile Card Overlay */}
                <View style={[styles.profileCard, { backgroundColor: theme.cardBackground }]}>
                    <View style={styles.profileMain}>
                        <View style={[styles.avatarWrapper, { borderColor: theme.cardBackground }]}>
                            {student.avatar ? (
                                <Image source={{ uri: student.avatar }} style={styles.avatar} />
                            ) : (
                                <View style={[styles.avatarPlaceholder, { backgroundColor: theme.primary }]}>
                                    <Text style={styles.avatarInitial}>{student.first_name?.charAt(0) || 'U'}</Text>
                                </View>
                            )}
                        </View>
                        <View style={styles.profileTextInfo}>
                            <Text style={[styles.studentFullName, { color: theme.text }]}>{fullName}</Text>
                            <Text style={[styles.username, { color: theme.secondaryText }]}>@{student.username}</Text>
                        </View>
                    </View>

                    <View style={styles.overallGradeContainer}>
                        <View style={styles.radialProgressBox}>
                            <Text style={[styles.overallGradeValue, { color: theme.primary }]}>
                                {Math.round(statistics.overall_average)}%
                            </Text>
                            <Text style={[styles.overallGradeLabel, { color: theme.secondaryText }]}>O'rtacha</Text>
                        </View>
                        <View style={[styles.divider, { backgroundColor: theme.border }]} />
                        <View style={styles.progressSummary}>
                            <Text style={[styles.progressVal, { color: theme.text }]}>{statistics.progress_percentage}%</Text>
                            <Text style={[styles.progressLab, { color: theme.secondaryText }]}>Umumiy Progress</Text>
                        </View>
                    </View>
                </View>

                {/* Statistics Grid */}
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>Statistika</Text>
                    <View style={styles.statsGrid}>
                        <StatItem
                            icon="file-text"
                            label="Topshiriqlar"
                            value={`${statistics.completed_assignments}/${statistics.total_assignments}`}
                            color="#34d399"
                        />
                        <StatItem
                            icon="clipboard"
                            label="Testlar"
                            value={`${statistics.completed_tests}/${statistics.total_tests}`}
                            color="#fbbf24"
                        />
                        <StatItem
                            icon="help-circle"
                            label="Savollar"
                            value={`${statistics.answered_questions}/${statistics.total_questions}`}
                            color="#60a5fa"
                        />
                        <StatItem
                            icon="trending-up"
                            label="Progress"
                            value={`${statistics.progress_percentage}%`}
                            color="#a78bfa"
                        />
                    </View>
                </View>

                {/* Grades Journal */}
                <View style={styles.section}>
                    <View style={styles.sectionHeaderRow}>
                        <Text style={[styles.sectionTitle, { color: theme.text }]}>Baholar jurnali</Text>
                        <View style={[styles.countBadge, { backgroundColor: theme.primary + '15' }]}>
                            <Text style={[styles.countBadgeText, { color: theme.primary }]}>{grades?.length || 0}</Text>
                        </View>
                    </View>

                    {grades && grades.length > 0 ? (
                        grades.map((grade, index) => (
                            <View key={index} style={[styles.gradeCard, { backgroundColor: theme.cardBackground }]}>
                                <View style={[styles.gradeIconBox, { backgroundColor: grade.type === 'test' ? '#fbbf2415' : '#34d39915' }]}>
                                    <MaterialCommunityIcons
                                        name={grade.type === 'test' ? 'file-certificate' : 'file-edit'}
                                        size={20}
                                        color={grade.type === 'test' ? '#fbbf24' : '#34d399'}
                                    />
                                </View>
                                <View style={styles.gradeInfo}>
                                    <Text style={[styles.gradeTitle, { color: theme.text }]} numberOfLines={1}>{grade.title}</Text>
                                    <Text style={[styles.gradeDate, { color: theme.secondaryText }]}>
                                        {new Date(grade.date).toLocaleDateString('uz-UZ', { day: 'numeric', month: 'short' })}
                                    </Text>
                                </View>
                                <View style={styles.gradeScoreBox}>
                                    <Text style={[styles.gradeScore, { color: theme.primary }]}>
                                        {Math.round(grade.score)}
                                    </Text>
                                    <Text style={[styles.gradeMaxScore, { color: theme.secondaryText }]}>
                                        / {grade.max_score}
                                    </Text>
                                </View>
                            </View>
                        ))
                    ) : (
                        <View style={[styles.emptyBox, { backgroundColor: theme.cardBackground }]}>
                            <Feather name="inbox" size={40} color={theme.secondaryText} />
                            <Text style={[styles.emptyText, { color: theme.secondaryText }]}>Hali baholar yo'q</Text>
                        </View>
                    )}
                </View>

                <View style={{ height: 40 }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: 20,
    },
    centerContent: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerBanner: {
        height: 220,
        position: 'relative',
        justifyContent: 'center',
        paddingHorizontal: 24,
    },
    backButton: {
        position: 'absolute',
        left: 16,
        zIndex: 10,
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    bannerContent: {
        marginTop: 20,
    },
    classroomTitle: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#fff',
    },
    classroomSubject: {
        fontSize: 16,
        color: 'rgba(255, 255, 255, 0.8)',
        marginTop: 4,
    },
    profileCard: {
        marginHorizontal: 16,
        marginTop: -40,
        borderRadius: 24,
        padding: 20,
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 10,
    },
    profileMain: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
    },
    avatarWrapper: {
        width: 84,
        height: 84,
        borderRadius: 42,
        borderWidth: 4,
        overflow: 'hidden',
    },
    avatar: {
        width: '100%',
        height: '100%',
    },
    avatarPlaceholder: {
        width: '100%',
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarInitial: {
        fontSize: 36,
        fontWeight: 'bold',
        color: '#fff',
    },
    profileTextInfo: {
        marginLeft: 16,
        flex: 1,
    },
    studentFullName: {
        fontSize: 22,
        fontWeight: 'bold',
    },
    username: {
        fontSize: 14,
        marginTop: 2,
    },
    overallGradeContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-around',
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: 'rgba(0, 0, 0, 0.05)',
    },
    radialProgressBox: {
        alignItems: 'center',
    },
    overallGradeValue: {
        fontSize: 24,
        fontWeight: 'bold',
    },
    overallGradeLabel: {
        fontSize: 12,
        marginTop: 2,
    },
    divider: {
        width: 1,
        height: 40,
        opacity: 0.1,
    },
    progressSummary: {
        alignItems: 'center',
    },
    progressVal: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    progressLab: {
        fontSize: 12,
        marginTop: 2,
    },
    section: {
        paddingHorizontal: 20,
        marginTop: 28,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 16,
    },
    statsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    statItem: {
        width: (width - 56) / 2,
        padding: 16,
        borderRadius: 20,
        marginBottom: 16,
        flexDirection: 'row',
        alignItems: 'center',
    },
    statIconBox: {
        width: 40,
        height: 40,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    statContent: {
        flex: 1,
    },
    statLabel: {
        fontSize: 10,
        fontWeight: '600',
        textTransform: 'uppercase',
    },
    statValue: {
        fontSize: 16,
        fontWeight: 'bold',
        marginTop: 2,
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 16,
    },
    countBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
    },
    countBadgeText: {
        fontSize: 12,
        fontWeight: 'bold',
    },
    gradeCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderRadius: 20,
        marginBottom: 12,
    },
    gradeIconBox: {
        width: 44,
        height: 44,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    gradeInfo: {
        flex: 1,
    },
    gradeTitle: {
        fontSize: 16,
        fontWeight: '600',
    },
    gradeDate: {
        fontSize: 12,
        marginTop: 4,
    },
    gradeScoreBox: {
        flexDirection: 'row',
        alignItems: 'baseline',
    },
    gradeScore: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    gradeMaxScore: {
        fontSize: 12,
        marginLeft: 2,
    },
    emptyBox: {
        paddingVertical: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        borderStyle: 'dashed',
        borderWidth: 1,
        borderColor: '#ccc',
    },
    emptyText: {
        marginTop: 12,
        fontSize: 16,
    }
});
