// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
// Classroom API Service for Ziyo-Flix
// Integration with real API endpoints for Google Classroom-like functionality

import apiService from './apiService';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Cache configuration
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes in milliseconds
const CACHE_KEYS = {
    CLASSROOMS: 'classroom_list_cache',
    CLASSROOM_DETAILS: (id) => `classroom_details_${id}`,
    POSTS: (classroomId) => `classroom_posts_${classroomId}`,
    TOPICS: (classroomId) => `classroom_topics_${classroomId}`,
    ASSIGNMENTS: (classroomId) => `classroom_assignments_${classroomId}`,
    STUDENTS: (classroomId) => `classroom_students_${classroomId}`,
};

// Helper functions for cache management
const getCachedData = async (key) => {
    try {
        const cachedData = await AsyncStorage.getItem(key);

        if (cachedData) {
            const { data, timestamp } = JSON.parse(cachedData);
            const isExpired = Date.now() - timestamp > CACHE_DURATION;

            if (!isExpired) {
                return { data, fromCache: true };
            }
        }
        return null;
    } catch (error) {
        console.error('Cache retrieval error:', error);
        return null;
    }
};

const setCachedData = async (key, data) => {
    try {
        const cacheData = {
            data,
            timestamp: Date.now(),
        };
        await AsyncStorage.setItem(key, JSON.stringify(cacheData));
    } catch (error) {
        console.error('Cache storage error:', error);
    }
};

const clearCacheByPrefix = async (prefix) => {
    try {
        const keys = await AsyncStorage.getAllKeys();
        const keysToRemove = keys.filter(key => key.startsWith(prefix));
        if (keysToRemove.length > 0) {
            await AsyncStorage.multiRemove(keysToRemove);
        }
    } catch (error) {
        console.error('Error clearing cache:', error);
    }
};

// Utility functions
const getFileType = (url = '') => {
    const ext = url.toLowerCase().split('.').pop();
    if (['pdf'].includes(ext)) return 'pdf';
    if (['doc', 'docx'].includes(ext)) return 'document';
    if (['jpg', 'jpeg', 'png', 'gif'].includes(ext)) return 'image';
    if (['mp4', 'mov', 'avi', 'm3u8'].includes(ext)) return 'video';
    if (['mp3', 'wav', 'ogg'].includes(ext)) return 'audio';
    if (url.includes('http') || url.includes('www')) return 'link';
    return 'file';
};

const getFileName = (url = '') => {
    if (!url) return 'file';
    try {
        return url.split('/').pop() || 'file';
    } catch (e) {
        return 'file';
    }
};

// Data transformation helpers
const transformClassroomData = (apiData) => ({
    id: apiData.id.toString(),
    name: apiData.name,
    code: apiData.code,
    subject: apiData.subject,
    room: apiData.room,
    section: apiData.section,
    description: apiData.description,
    color: apiData.theme_color || apiData.color || '#1976d2',
    isPrivate: !!apiData.is_private,
    password: apiData.is_private ? apiData.password : null,
    teacherId: apiData.teacher?.id?.toString(),
    teacherName: apiData.teacher?.full_name,
    teacherAvatar: apiData.teacher?.avatar,
    createdAt: apiData.created_at,
    studentsCount: apiData.students_count || 0,
    assignmentsCount: apiData.assignments_count || 0,
    materialsCount: apiData.materials_count || 0
});

const transformPostData = (apiData) => ({
    id: apiData.id.toString(),
    classroomId: apiData.classroom_id?.toString(),
    type: apiData.type || 'announcement',
    authorId: apiData.author?.id?.toString(),
    authorName: apiData.author?.full_name,
    authorAvatar: apiData.author?.avatar,
    content: apiData.content,
    createdAt: apiData.created_at,
    commentsCount: apiData.comments?.length || 0,
    attachments: apiData.attachments?.map(a => ({
        type: getFileType(a.url),
        name: a.name || getFileName(a.url),
        url: a.url
    })) || []
});

const transformTopicData = (apiData) => ({
    id: apiData.id.toString(),
    classroomId: apiData.classroom_id?.toString(),
    name: apiData.name,
    order: apiData.order
});

const transformAssignmentData = (apiData) => {
    const baseData = {
        id: apiData.id.toString(),
        classroomId: apiData.classroom_id?.toString() || apiData.topic?.classroom_id?.toString() || apiData.classroom?.toString(),
        topicId: apiData.topic_id?.toString() || apiData.topic?.id?.toString() || apiData.topic?.toString(),
        topicName: apiData.topic_name || apiData.topic?.name,
        title: apiData.title,
        description: apiData.instruction || apiData.description,
        createdAt: apiData.created_at,
        submittedCount: apiData.submissions_count || (apiData.submitions ? apiData.submitions.length : 0),
        totalStudents: apiData.total_students || 0,
        submitions: apiData.submitions || [],
        isSubmitted: apiData.is_submitted || (apiData.submitions && apiData.submitions.length > 0) || (apiData.results && apiData.results.length > 0) || false,
        allow_view_in_browser: apiData.allow_view_in_browser,
        allow_download: apiData.allow_download,
        allow_multiple_submissions: apiData.allow_multiple_submissions,
        fileUrl: apiData.file || null,
        fileName: apiData.file ? getFileName(apiData.file) : null,
        attachments: apiData.file ? [
            {
                type: getFileType(apiData.file),
                name: getFileName(apiData.file),
                url: apiData.file
            }
        ] : []
    };

    // Assignment specific fields
    if (apiData.due_at || apiData.type === 'assignment') {
        baseData.dueDate = apiData.due_at;
        baseData.points = apiData.max_points || apiData.points;
        baseData.maxPoints = apiData.max_points || apiData.points;
        baseData.type = 'assignment';
    }

    // Material specific fields
    if (apiData.type === 'material' || (!apiData.due_at && apiData.file && !apiData.questions_count)) {
        baseData.type = 'material';
    }

    // Quiz/test specific fields
    if (apiData.questions_count || apiData.type === 'test' || apiData.type === 'quiz') {
        baseData.type = apiData.type || 'test';
        baseData.totalQuestions = apiData.questions_count || (apiData.questions ? apiData.questions.length : 0);
        baseData.timeLimit = apiData.time_limit || apiData.time_limit_minutes || 30;
        baseData.passingScore = apiData.passing_score || apiData.pass_percent || 70;
        baseData.maxPoints = apiData.max_points || apiData.points;
        baseData.points = apiData.max_points || apiData.points;
        baseData.startDate = apiData.start_time || apiData.start_at || apiData.start_date;
        baseData.endDate = apiData.end_time || apiData.end_at || apiData.end_date;
    }

    // Question specific fields
    if (apiData.question || apiData.type === 'question') {
        baseData.type = 'question';
        baseData.answersCount = apiData.answers_count || 0;
    }

    return baseData;
};

const transformStudentData = (apiData) => ({
    id: apiData.id ? String(apiData.id) : '0',
    name: apiData.full_name || apiData.name || 'Unknown',
    email: apiData.email || '',
    avatar: apiData.avatar || null,
    classroomId: apiData.classroom_id ? String(apiData.classroom_id) : null,
    joinedAt: apiData.joined_at || null,
    completedAssignments: apiData.completed_assignments || 0,
    totalAssignments: apiData.total_assignments || 0,
    averageGrade: apiData.average_grade || 0,
    attendance: apiData.attendance || 0
});

const transformSubmissionData = (apiData) => {
    const student = apiData.student || {};
    const fullName = student.full_name ||
        (student.first_name && student.last_name ? `${student.first_name} ${student.last_name}` : null) ||
        student.username ||
        'Talaba';

    return {
        id: apiData.id?.toString() || '',
        assignmentId: apiData.assignment?.id?.toString() || apiData.assignment_id?.toString() || '',
        assignmentTitle: apiData.assignment?.title,
        studentId: student.id?.toString(),
        studentName: fullName,
        studentUsername: student.username,
        studentAvatar: student.avatar,
        submittedAt: apiData.submitted_at || apiData.created_at,
        status: apiData.status || (apiData.grade !== null && apiData.grade !== undefined ? 'graded' : 'submitted'),
        grade: apiData.grade !== undefined && apiData.grade !== null ? apiData.grade : apiData.score,
        maxPoints: apiData.assignment?.points || apiData.assignment?.max_points || 100,
        textAnswer: apiData.text_answer || apiData.content || '',
        feedback: apiData.feedback,
        attachment: apiData.attachment || null,
        fileName: apiData.attachment ? getFileName(apiData.attachment) : (apiData.file_name || null),
        files: apiData.files?.map(f => ({
            name: getFileName(f.url),
            url: f.url,
            size: f.size || '0 KB'
        })) || (apiData.attachment ? [{ name: getFileName(apiData.attachment), url: apiData.attachment }] : [])
    };
};

const transformGradeData = (apiData) => {
    // Handle both grade item and student grade summary from /classrooms/id/grades/
    if (apiData.student) {
        // Student grade summary from grades API
        return {
            studentId: apiData.student.id?.toString(),
            studentName: `${apiData.student.first_name || ''} ${apiData.student.last_name || ''}`.trim(),
            username: apiData.student.username,
            email: apiData.student.email,
            avatar: apiData.student.avatar,
            completedAssignments: apiData.completed_assignments || 0,
            totalAssignments: apiData.total_assignments || 0,
            answeredQuestions: apiData.answered_questions || 0,
            totalQuestions: apiData.total_questions || 0,
            completedTests: apiData.completed_tests || 0,
            totalTests: apiData.total_tests || 0,
            overallAverage: apiData.overall_average || 0,
            grades: [] // Will be populated from detail API if needed
        };
    }

    // Individual grade item from student detail API
    return {
        type: apiData.type,
        title: apiData.title,
        score: apiData.score || apiData.grade || apiData.points,
        maxScore: apiData.max_score || apiData.maxPoints || apiData.max_points,
        date: apiData.date || apiData.graded_at || apiData.submittedAt,
        feedback: apiData.feedback
    };
};

const transformQuestionData = (apiData) => ({
    id: apiData.id?.toString(),
    assignmentId: apiData.assignment_id?.toString(),
    question: apiData.question,
    type: apiData.type || 'multiple',
    options: apiData.options || [],
    correctAnswer: apiData.correct_answer !== undefined ? apiData.correct_answer : apiData.correctAnswer,
    points: apiData.points || 1
});

// API functions
export const classroomAPI = {
    // Get all classrooms for current user (teacher or student)
    getMyClassrooms: async (role = 'student') => {
        console.log('API getMyClassrooms - role:', role);
        const cacheKey = `${CACHE_KEYS.CLASSROOMS}_${role}`;
        try {
            // Try to get from cache first
            // Temporarily disable cache for debugging
            // const cachedResult = await getCachedData(cacheKey);
            // if (cachedResult) {
            //     console.log('API getMyClassrooms - from cache:', cachedResult.data);
            //     return { success: true, data: cachedResult.data, fromCache: true };
            // }
            await clearCacheByPrefix(CACHE_KEYS.CLASSROOMS);

            // If no cache, make API request
            const endpoint = role === 'teacher' ? '/classrooms/mine/' : '/classrooms/mine/';
            console.log('API getMyClassrooms - making request to:', endpoint);
            const response = await apiService.get(endpoint);
            console.log('API getMyClassrooms - response:', response.status, response.data);

            if (response.data && response.data.results) {
                const transformedData = response.data.results.map(transformClassroomData);
                console.log('API getMyClassrooms - transformedData:', transformedData.length, 'items');

                // Store in cache
                await setCachedData(cacheKey, transformedData);

                return { success: true, data: transformedData };
            } else {
                return { success: true, data: [] };
            }
        } catch (error) {
            console.error('Error fetching classrooms:', error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Get classroom by ID
    getClassroom: async (classroomId) => {
        console.log('API getClassroom - classroomId:', classroomId);
        const cacheKey = CACHE_KEYS.CLASSROOM_DETAILS(classroomId);
        try {
            // Temporarily disable cache for debugging
            // const cachedResult = await getCachedData(cacheKey);
            // if (cachedResult) {
            //     console.log('API getClassroom - from cache:', cachedResult.data);
            //     return { success: true, data: cachedResult.data, fromCache: true };
            // }
            await clearCacheByPrefix(CACHE_KEYS.CLASSROOM_DETAILS(''));

            // If no cache, make API request
            console.log('API getClassroom - making request:', `/classrooms/${classroomId}/`);
            const response = await apiService.get(`/classrooms/${classroomId}/`);
            console.log('API getClassroom - response:', response.status, response.data);

            if (response.data) {
                const transformedData = transformClassroomData(response.data);
                console.log('API getClassroom - transformed data:', transformedData);

                // Store in cache
                await setCachedData(cacheKey, transformedData);

                return { success: true, data: transformedData };
            } else {
                return { success: false, error: 'Sinf topilmadi' };
            }
        } catch (error) {
            console.error(`Error fetching classroom ${classroomId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Create new classroom (teacher only)
    createClassroom: async (data) => {
        try {
            const payload = {
                name: data?.name,
                subject: data?.subject,
                section: data?.section,
                room: data?.room,
                description: data?.description,
                theme_color: data?.theme_color || data?.color,
                is_private: !!data?.is_private,
                password: data?.is_private ? data?.password : undefined,
            };

            const response = await apiService.post('/classrooms/create/', payload);

            if (response.data) {
                const transformedData = transformClassroomData(response.data);

                // Clear cache to reflect the changes
                await clearCacheByPrefix('classroom_');

                return { success: true, data: transformedData };
            } else {
                return { success: false, error: 'Sinf yaratishda xatolik' };
            }
        } catch (error) {
            console.error('Error creating classroom:', error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Update classroom
    updateClassroom: async (classroomId, data) => {
        try {
            const payload = {
                name: data?.name,
                subject: data?.subject,
                section: data?.section,
                room: data?.room,
                description: data?.description,
                theme_color: data?.theme_color || data?.color,
                is_private: data?.is_private,
                password: data?.is_private ? data?.password : undefined,
            };

            // Remove undefined fields
            Object.keys(payload).forEach(key => payload[key] === undefined && delete payload[key]);

            const response = await apiService.patch(`/classrooms/${classroomId}/`, payload);

            if (response.data) {
                const transformedData = transformClassroomData(response.data);

                // Clear cache for this specific classroom
                await AsyncStorage.removeItem(CACHE_KEYS.CLASSROOM_DETAILS(classroomId));
                await clearCacheByPrefix('classroom_list');

                return { success: true, data: transformedData };
            } else {
                return { success: false, error: 'Sinf yangilanishida xatolik' };
            }
        } catch (error) {
            console.error(`Error updating classroom ${classroomId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Delete classroom
    deleteClassroom: async (classroomId) => {
        try {
            await apiService.delete(`/classrooms/${classroomId}/`);

            // Clear all related cache
            await clearCacheByPrefix('classroom_');

            return { success: true };
        } catch (error) {
            console.error(`Error deleting classroom ${classroomId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Join classroom with code (student only)
    joinClassroom: async (code, password = null) => {
        try {
            const response = await apiService.post('/classrooms/join/', {
                class_code: code,
                password: password || undefined,
            });

            if (response?.data) {
                const transformedData = transformClassroomData(response.data);

                // Clear cache to reflect the changes
                await clearCacheByPrefix('classroom_list');

                return { success: true, data: transformedData };
            } else {
                return { success: false, error: 'Sinfga qo\'shilishda xatolik' };
            }
        } catch (error) {
            console.error('Error joining classroom:', error);
            const message = error?.response?.data?.error || error?.response?.data?.detail || error?.message || "Join failed";
            return { success: false, error: message };
        }
    },

    // Get students in classroom
    getStudents: async (classroomId) => {
        const cacheKey = CACHE_KEYS.STUDENTS(classroomId);
        try {
            // Skip cache for now to get fresh data
            // const cachedResult = await getCachedData(cacheKey);
            // if (cachedResult) {
            //     return { success: true, data: cachedResult.data, fromCache: true };
            // }

            // Make API request to get students
            console.log(`Fetching students for classroom ${classroomId}`);
            const response = await apiService.get(`/classrooms/${classroomId}/people/`);
            console.log('API People response:', JSON.stringify(response.data, null, 2));

            if (response.data && response.data.students) {
                // Handle new API format with statistics
                const transformedData = response.data.students.map(student => ({
                    id: student.id?.toString(),
                    username: student.username || '',
                    name: student.first_name ? `${student.first_name} ${student.last_name || ''}` : student.username,
                    full_name: student.first_name ? `${student.first_name} ${student.last_name || ''}` : student.username,
                    email: student.email || '',
                    avatar: student.avatar || null,
                    statistics: student.statistics || {
                        completed_assignments: 0,
                        total_assignments: 0,
                        completion_percentage: 0,
                        average_score: 0
                    },
                    lastActivity: student.last_activity,
                    joinedAt: student.joined_at
                }));

                // Store in cache
                await setCachedData(cacheKey, transformedData);

                return { success: true, data: transformedData };
            } else if (response.data && Array.isArray(response.data)) {
                // Handle old API format without statistics
                const transformedData = response.data.map(student => ({
                    id: student.id?.toString(),
                    username: student.username || '',
                    name: student.first_name ? `${student.first_name} ${student.last_name || ''}` : student.username,
                    full_name: student.first_name ? `${student.first_name} ${student.last_name || ''}` : student.username,
                    email: student.email || '',
                    avatar: student.avatar || null,
                    statistics: {
                        completed_assignments: 0,
                        total_assignments: 0,
                        completion_percentage: 0,
                        average_score: 0
                    },
                    lastActivity: null,
                    joinedAt: null
                }));

                // Store in cache
                await setCachedData(cacheKey, transformedData);

                return { success: true, data: transformedData };
            } else {
                console.warn('Unexpected response format from /people/ endpoint:', response.data);
                return { success: true, data: [] };
            }
        } catch (error) {
            console.error(`Error fetching students for classroom ${classroomId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Get student detail
    getStudentDetail: async (studentId, classroomId) => {
        try {
            console.log(`Fetching student ${studentId} details for classroom ${classroomId}`);
            const response = await apiService.get(`/classrooms/${classroomId}/students/${studentId}/`);
            console.log('API Student Detail response:', JSON.stringify(response.data, null, 2));

            if (response.data) {
                const data = response.data;
                const student = data.student || {};

                const transformedData = {
                    id: student.id?.toString(),
                    username: student.username || '',
                    name: student.first_name ? `${student.first_name} ${student.last_name || ''}` : student.username,
                    full_name: student.first_name ? `${student.first_name} ${student.last_name || ''}` : student.username,
                    email: student.email || '',
                    avatar: student.avatar || null,
                    statistics: data.statistics || {
                        overall_average: 0,
                        progress_percentage: 0,
                        completed_assignments: 0,
                        total_assignments: 0,
                        answered_questions: 0,
                        total_questions: 0,
                        completed_tests: 0,
                        total_tests: 0
                    },
                    grades: data.grades || [],
                    submissions: data.submissions || [],
                };

                return { success: true, data: transformedData };
            } else {
                return { success: false, error: 'Student details not found' };
            }
        } catch (error) {
            console.error(`Error fetching student detail for ${studentId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Get student submission for specific assignment
    getStudentSubmission: async (assignmentId) => {
        try {
            console.log(`Fetching submission for assignment ${assignmentId}`);
            // Updated to use the correct hierarchical path
            const response = await apiService.get(`/assignments/topic/${assignmentId}/submissions/`);
            console.log('API Submission response:', JSON.stringify(response.data, null, 2));

            if (response.data && response.data.results && response.data.results.length > 0) {
                // Return the first submission (usually should be only one for student)
                return { success: true, data: transformSubmissionData(response.data.results[0]) };
            }
            return { success: true, data: null }; // No submission
        } catch (error) {
            if (error.response && error.response.status === 404) {
                // 404 is normal if user hasn't submitted anything
                return { success: true, data: null };
            }
            console.error(`Error fetching student submission for ${assignmentId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Get student submissions for classroom
    getStudentSubmissions: async (classroomId, studentId) => {
        try {
            console.log(`Fetching submissions for student ${studentId} in classroom ${classroomId}`);
            const response = await apiService.get(`/classrooms/${classroomId}/students/${studentId}/submissions/`);
            console.log('API Student Submissions response:', JSON.stringify(response.data, null, 2));

            if (response.data && response.data.results) {
                const transformedData = response.data.results.map(submission => ({
                    id: submission.id?.toString(),
                    assignmentId: submission.assignment?.toString(),
                    assignmentTitle: submission.assignment_title || 'Vazifa',
                    studentId: submission.student?.id?.toString(),
                    studentName: submission.student?.username || 'O\'quvchi',
                    textAnswer: submission.text_answer || '',
                    attachment: submission.attachment,
                    fileUrl: submission.attachment_url || submission.attachment,
                    submittedAt: submission.submitted_at,
                    grade: submission.grade,
                    feedback: submission.feedback || '',
                    gradedBy: submission.graded_by ? {
                        id: submission.graded_by.id,
                        name: `${submission.graded_by.first_name || ''} ${submission.graded_by.last_name || ''}`.trim() || submission.graded_by.username
                    } : null,
                    status: submission.grade ? 'graded' : 'submitted'
                }));

                return { success: true, data: transformedData, total: response.data.count || transformedData.length };
            } else if (response.data && Array.isArray(response.data)) {
                // Handle case where results are directly in array
                const transformedData = response.data.map(submission => ({
                    id: submission.id?.toString(),
                    assignmentId: submission.assignment?.toString(),
                    assignmentTitle: submission.assignment_title || 'Vazifa',
                    studentId: submission.student?.id?.toString(),
                    studentName: submission.student?.username || 'O\'quvchi',
                    textAnswer: submission.text_answer || '',
                    attachment: submission.attachment,
                    fileUrl: submission.attachment_url || submission.attachment,
                    submittedAt: submission.submitted_at,
                    grade: submission.grade,
                    feedback: submission.feedback || '',
                    gradedBy: submission.graded_by ? {
                        id: submission.graded_by.id,
                        name: `${submission.graded_by.first_name || ''} ${submission.graded_by.last_name || ''}`.trim() || submission.graded_by.username
                    } : null,
                    status: submission.grade ? 'graded' : 'submitted'
                }));

                return { success: true, data: transformedData, total: transformedData.length };
            }
            return { success: true, data: [] };
        } catch (error) {
            console.error(`Error fetching student submissions for ${studentId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Get post/announcements for classroom
    getPosts: async (classroomId) => {
        const cacheKey = CACHE_KEYS.POSTS(classroomId);
        try {
            // Try to get from cache first
            const cachedResult = await getCachedData(cacheKey);
            if (cachedResult) {
                return { success: true, data: cachedResult.data, fromCache: true };
            }

            // If no cache, make API request
            const response = await apiService.get(`/classrooms/${classroomId}/posts/`);
            console.log('API Posts response:', JSON.stringify(response.data, null, 2));

            let results = [];
            if (response.data && response.data.results) {
                results = response.data.results;
            } else if (Array.isArray(response.data)) {
                results = response.data;
            }

            // Map posts to standard format with detailed info
            const transformedData = results.map(post => {
                // Extract author info
                const author = post.author || post.user || {};
                const author_name = author.full_name || author.username || 'Anonim';

                // Extract attachments
                let attachments = [];
                if (post.attachments && Array.isArray(post.attachments)) {
                    attachments = post.attachments.map(att => {
                        if (typeof att === 'string') {
                            return { url: att, name: att.split('/').pop() };
                        }
                        return att;
                    });
                } else if (post.attachment) {
                    const att = post.attachment;
                    if (typeof att === 'string') {
                        attachments = [{ url: att, name: att.split('/').pop() }];
                    } else {
                        attachments = [att];
                    }
                }

                return {
                    id: post.id.toString(),
                    type: post.type || 'announcement',
                    content: post.text || post.content || '',
                    createdAt: post.created_at || post.timestamp,
                    author: author,
                    authorName: author_name,
                    attachments: attachments,
                    comments: post.replies || post.comments || [],
                    commentsCount: post.comments_count || (post.replies ? post.replies.length : 0) || 0
                };
            });

            // Store in cache
            await setCachedData(cacheKey, transformedData);

            return { success: true, data: transformedData };
        } catch (error) {
            console.error(`Error fetching posts for classroom ${classroomId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Create post/announcement
    createPost: async (classroomId, postData) => {
        console.log("data ketvot >>");

        try {
            // Create FormData for file uploads if needed
            const fd = new FormData();
            if (postData?.text || postData?.content) fd.append('text', postData.text ?? postData.content);
            if (postData?.attachment) {
                const attachment = postData.attachment;
                if (typeof attachment === 'object' && attachment.uri) {
                    fd.append('attachment', {
                        uri: attachment.uri,
                        type: attachment.type || attachment.mimeType || 'application/octet-stream',
                        name: attachment.name || 'file'
                    });
                } else {
                    fd.append('attachment', attachment);
                }
            }
            if (postData?.type) fd.append('type', postData.type);

            const response = await apiService.post(
                `/classrooms/${classroomId}/posts/`,
                fd,
                {
                    transformRequest: (data, headers) => {
                        if (headers) {
                            delete headers['Content-Type'];
                            delete headers['content-type'];
                        }
                        return data;
                    }
                }
            );

            if (response.data) {
                const transformedData = transformPostData(response.data);

                // Clear cache to reflect the changes
                await AsyncStorage.removeItem(CACHE_KEYS.POSTS(classroomId));

                return { success: true, data: transformedData };
            } else {
                return { success: false, error: 'Post yaratishda xatolik' };
            }
        } catch (error) {
            console.error(`Error creating post for classroom ${classroomId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Get topics
    getTopics: async (classroomId) => {
        const cacheKey = CACHE_KEYS.TOPICS(classroomId);
        try {
            // Temporarily disable cache for testing
            await clearCacheByPrefix(CACHE_KEYS.TOPICS(''));

            // Make API request
            const response = await apiService.get(`/classrooms/${classroomId}/topics/`);
            console.log('Topics API response:', response.data);

            let results = [];
            if (response.data && response.data.results) {
                results = response.data.results;
            } else if (Array.isArray(response.data)) {
                results = response.data;
            }

            // Transform data and include nested items
            const transformedData = results.map(topic => {
                const topicData = {
                    id: topic.id.toString(),
                    classroomId: topic.classroom?.toString() || classroomId.toString(),
                    title: topic.title || topic.name,
                    description: topic.description || '',
                    order: topic.order || 0,
                    createdAt: topic.created_at,
                    createdBy: topic.created_by?.toString(),
                    // Include nested items if available and transform them
                    materials: (topic.materials || []).map(item => transformAssignmentData({ ...item, type: 'material' })),
                    assignments: (topic.assignments || []).map(item => transformAssignmentData({ ...item, type: 'assignment' })),
                    questions: (topic.questions || []).map(item => transformAssignmentData({ ...item, type: 'question' })),
                    tests: (topic.tests || []).map(item => transformAssignmentData({ ...item, type: 'test' }))
                };
                return topicData;
            });

            // Store in cache
            await setCachedData(cacheKey, transformedData);

            return { success: true, data: transformedData };
        } catch (error) {
            console.error(`Error fetching topics for classroom ${classroomId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Create topic
    createTopic: async (classroomId, topicName) => {
        try {
            const payload = {
                title: topicName,
                classroom_id: classroomId
            };

            const response = await apiService.post(`/classrooms/${classroomId}/topics/`, payload);

            if (response.data) {
                const transformedData = transformTopicData(response.data);

                // Clear cache to reflect the changes
                await AsyncStorage.removeItem(CACHE_KEYS.TOPICS(classroomId));

                return { success: true, data: transformedData };
            } else {
                return { success: false, error: 'Mavzu yaratishda xatolik' };
            }
        } catch (error) {
            console.error(`Error creating topic for classroom ${classroomId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Get topic materials
    getTopicMaterials: async (topicId) => {
        try {
            const response = await apiService.get(`/topics/${topicId}/materials/`);
            let results = [];

            if (response.data && response.data.results) {
                results = response.data.results;
            } else if (Array.isArray(response.data)) {
                results = response.data;
            }

            const transformedData = results.map(material => ({
                id: material.id.toString(),
                topicId: material.topic || topicId,
                title: material.title,
                description: material.description || '',
                type: 'material',
                file: material.file || null,
                fileUrl: material.file_url || material.file || null,
                fileName: material.file_name || (material.file ? material.file.split('/').pop() : null),
                createdAt: material.created_at,
                allow_view_in_browser: material.allow_view_in_browser,
                allow_download: material.allow_download
            }));

            return { success: true, data: transformedData };
        } catch (error) {
            console.error(`Error fetching materials for topic ${topicId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Create topic material
    // Create topic material
    createTopicMaterial: async (topicId, data) => {
        try {
            const fd = new FormData();

            if (data?.title) fd.append('title', data.title);
            if (data?.description) fd.append('description', data.description);
            if (data?.allow_view_in_browser !== undefined) fd.append('allow_view_in_browser', String(data.allow_view_in_browser));
            if (data?.allow_download !== undefined) fd.append('allow_download', String(data.allow_download));

            if (data?.file) {
                const fileData = data.file;
                const uri = fileData.uri || (typeof fileData === 'string' ? fileData : null);

                if (uri) {
                    const uriParts = uri.split('.');
                    const fileType = uriParts[uriParts.length - 1];
                    const ext = fileType.toLowerCase();

                    let mimeType = 'application/octet-stream';
                    if (['jpg', 'jpeg', 'png', 'gif'].includes(ext)) {
                        mimeType = `image/${ext}`;
                    } else if (ext === 'pdf') {
                        mimeType = 'application/pdf';
                    } else if (['doc', 'docx'].includes(ext)) {
                        mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
                    } else if (['xls', 'xlsx'].includes(ext)) {
                        mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
                    }

                    fd.append('file', {
                        uri: uri,
                        name: `file.${fileType}`,
                        type: mimeType
                    });
                }
            }

            const res = await apiService.post(`/topics/${topicId}/materials/`, fd, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            return { success: true, data: res?.data };
        } catch (error) {
            console.error(`Error creating material for topic ${topicId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Get assignments/materials by topic
    getTopicAssignments: async (topicId) => {
        try {
            const response = await apiService.get(`/topics/${topicId}/assignments/`);
            let results = [];

            if (response.data && response.data.results) {
                results = response.data.results;
            } else if (Array.isArray(response.data)) {
                results = response.data;
            }

            const transformedData = results.map(transformAssignmentData);
            return { success: true, data: transformedData };
        } catch (error) {
            console.error(`Error fetching assignments for topic ${topicId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Create topic assignment
    // Create topic assignment
    createTopicAssignment: async (topicId, data) => {
        try {
            const fd = new FormData();

            if (data?.title) fd.append('title', data.title);
            if (data?.instruction || data?.description) {
                fd.append('instruction', data.instruction || data.description);
            }

            fd.append('topic', String(data?.topic ?? topicId));

            if (data?.min_points != null) fd.append('min_points', String(data.min_points));
            if (data?.max_points != null) {
                fd.append('max_points', String(data.max_points));
            } else if (data?.points != null) {
                fd.append('max_points', String(data.points));
            }

            if (data?.due_at || data?.due_date) {
                fd.append('due_at', data.due_at || data.due_date);
            }

            if (data?.file) {
                const fileData = data.file;
                const uri = fileData.uri || (typeof fileData === 'string' ? fileData : null);

                if (uri) {
                    const uriParts = uri.split('.');
                    const fileType = uriParts[uriParts.length - 1];
                    const ext = fileType.toLowerCase();

                    let mimeType = 'application/octet-stream';
                    if (['jpg', 'jpeg', 'png', 'gif'].includes(ext)) {
                        mimeType = `image/${ext}`;
                    } else if (ext === 'pdf') {
                        mimeType = 'application/pdf';
                    } else if (['doc', 'docx'].includes(ext)) {
                        mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
                    } else if (['xls', 'xlsx'].includes(ext)) {
                        mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
                    }

                    fd.append('file', {
                        uri: uri,
                        name: `file.${fileType}`,
                        type: mimeType
                    });
                }
            }

            const res = await apiService.post(`/topics/${topicId}/assignments/`, fd, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            return { success: true, data: res?.data };
        } catch (error) {
            console.error(`Error creating assignment for topic ${topicId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Get topic test
    getTopicTests: async (topicId) => {
        try {
            const response = await apiService.get(`/topics/${topicId}/tests/`);
            let results = [];

            if (response.data && response.data.results) {
                results = response.data.results;
            } else if (Array.isArray(response.data)) {
                results = response.data;
            }

            const transformedData = results.map(test => ({
                id: test.id.toString(),
                topicId: test.topic || topicId,
                title: test.title,
                description: test.description || '',
                type: 'test',
                maxPoints: test.max_points,
                timeLimit: test.time_limit_minutes,
                passPercent: test.pass_percent,
                dueAt: test.due_at || null,
                questionsCount: test.questions_count || 0,
                createdAt: test.created_at
            }));

            return { success: true, data: transformedData };
        } catch (error) {
            console.error(`Error fetching tests for topic ${topicId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Parse test file and return questions
    parseTestFile: async (file) => {
        try {
            if (!file || !file.uri) {
                return { success: false, error: 'Fayl topilmadi' };
            }
            const fd = new FormData();
            fd.append('file', {
                uri: file.uri,
                name: file.name || 'questions.txt',
                type: file.type || 'text/plain',
            });

            const response = await apiService.post(
                '/parse-test-file/',
                fd,
                {
                    headers: {
                        'Content-Type': 'multipart/form-data',
                    },
                    transformRequest: (data, headers) => {
                        return data;
                    }
                }
            );
            if (response.data) {
                return { success: true, data: response.data };
            }
            return { success: false, error: 'Noto\'g\'ri javob' };
        } catch (error) {
            console.error('Error parsing test file:', error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Create topic test
    createTopicTest: async (topicId, data) => {
        try {
            const payload = {
                title: data?.title,
                description: data?.description,
                max_points: data?.max_points ?? data?.points,
                time_limit_minutes: data?.time_limit_minutes ?? data?.time_limit,
                pass_percent: data?.pass_percent ?? data?.passing_score,
                // Optional scheduling fields
                ...(data?.due_at ? { due_at: data.due_at } : {}),
                ...(data?.start_time ? { start_time: data.start_time } : {}),
                ...(data?.end_time ? { end_time: data.end_time } : {}),
                ...(data?.number_of_questions != null ? { number_of_questions: data.number_of_questions } : {}),
                questions: data?.questions || []
            };

            const response = await apiService.post(`/topics/${topicId}/tests/`, payload);

            if (response.data) {
                const test = response.data;
                const transformedData = {
                    id: test.id.toString(),
                    topicId: test.topic || topicId,
                    title: test.title,
                    description: test.description || '',
                    type: 'test',
                    maxPoints: test.max_points,
                    timeLimit: test.time_limit_minutes,
                    passPercent: test.pass_percent,
                    dueAt: test.due_at || null,
                    questionsCount: test.questions_count || 0,
                    questions: test.questions || [],
                    createdAt: test.created_at
                };

                return { success: true, data: transformedData };
            } else {
                return { success: false, error: 'Test yaratishda xatolik' };
            }
        } catch (error) {
            console.error(`Error creating test for topic ${topicId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Get topic questions
    getTopicQuestions: async (topicId) => {
        try {
            const response = await apiService.get(`/topics/${topicId}/questions/`);
            let results = [];

            if (response.data && response.data.results) {
                results = response.data.results;
            } else if (Array.isArray(response.data)) {
                results = response.data;
            }

            const transformedData = results.map(q => ({
                id: q.id.toString(),
                topicId: q.topic || topicId,
                title: q.question || q.title,
                description: q.extra_info || q.description || '',
                type: 'question',
                createdAt: q.created_at,
                answer: q.answer || null,
                answeredAt: q.answered_at || null
            }));

            return { success: true, data: transformedData };
        } catch (error) {
            console.error(`Error fetching questions for topic ${topicId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Create topic question
    createTopicQuestion: async (topicId, data) => {
        try {
            const payload = {
                question: data?.question || data?.title,
                extra_info: data?.extra_info || data?.description,
            };

            const response = await apiService.post(`/topics/${topicId}/questions/`, payload);

            if (response.data) {
                const q = response.data;
                const transformedData = {
                    id: q.id.toString(),
                    topicId: q.topic || topicId,
                    title: q.question || q.title,
                    description: q.extra_info || q.description || '',
                    type: 'question',
                    createdAt: q.created_at,
                    answer: q.answer || null,
                    answeredAt: q.answered_at || null
                };

                return { success: true, data: transformedData };
            } else {
                return { success: false, error: 'Savol yaratishda xatolik' };
            }
        } catch (error) {
            console.error(`Error creating question for topic ${topicId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Delete topic assignment
    deleteTopicAssignment: async (assignmentId) => {
        try {
            const response = await apiService.delete(`/assignments/topic/${assignmentId}/`);
            return response?.data ?? { success: true };
        } catch (error) {
            console.error(`Error deleting assignment ${assignmentId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Get submissions for assignment
    getAssignmentSubmissions: async (assignmentId) => {
        try {
            const response = await apiService.get(`/assignments/topic/${assignmentId}/submissions/`);

            if (response.data && response.data.results) {
                const transformedData = response.data.results.map(transformSubmissionData);
                return { success: true, data: transformedData };
            } else {
                return { success: true, data: [] };
            }
        } catch (error) {
            console.error(`Error fetching submissions for assignment ${assignmentId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Submit assignment (student)
    submitAssignment: async (assignmentId, data) => {
        try {
            const id = (assignmentId ?? '').toString().trim();
            if (!id) {
                return { success: false, error: 'assignmentId topilmadi' };
            }
            const fd = new FormData();
            const textVal = data?.text_answer || data?.text || data?.textAnswer || '';
            fd.append('text_answer', textVal);

            if (data?.attachment || data?.file) {
                const fileToUpload = data.attachment || data.file;
                if (typeof fileToUpload === 'object' && fileToUpload.uri) {
                    fd.append('attachment', {
                        uri: fileToUpload.uri,
                        type: fileToUpload.type || fileToUpload.mimeType || 'application/octet-stream',
                        name: fileToUpload.name || 'file'
                    });
                } else {
                    fd.append('attachment', fileToUpload);
                }
            }

            const requestConfig = {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
                transformRequest: (data, headers) => {
                    return data;
                }
            };

            const urlWithSlash = `/assignments/topic/${id}/submit/`;
            const urlWithoutSlash = `/assignments/topic/${id}/submit`;
            console.log('Submitting classroom assignment:', { assignmentId: id, urlWithSlash, urlWithoutSlash });

            let response;
            try {
                response = await apiService.post(urlWithSlash, fd, requestConfig);
            } catch (error1) {
                const status1 = error1?.response?.status;
                if (status1 !== 404) throw error1;

                try {
                    response = await apiService.post(urlWithoutSlash, fd, requestConfig);
                } catch (error2) {
                    const status2 = error2?.response?.status;
                    if (status2 !== 404) throw error2;

                    let resolvedTopicId;
                    try {
                        const detailRes = await classroomAPI.getTopicAssignment(id);
                        if (detailRes?.success) {
                            resolvedTopicId = detailRes.data?.topicId || detailRes.data?.topic?.id || detailRes.data?.topic;
                        }
                    } catch (e) {
                        resolvedTopicId = null;
                    }

                    if (!resolvedTopicId || resolvedTopicId.toString() === id) {
                        throw error2;
                    }

                    const topicIdStr = resolvedTopicId.toString();
                    const topicUrlWithSlash = `/assignments/topic/${topicIdStr}/submit/`;
                    const topicUrlWithoutSlash = `/assignments/topic/${topicIdStr}/submit`;
                    console.log('Retry submit with resolved topicId:', { assignmentId: id, topicId: topicIdStr, topicUrlWithSlash, topicUrlWithoutSlash });

                    try {
                        response = await apiService.post(topicUrlWithSlash, fd, requestConfig);
                    } catch (error3) {
                        const status3 = error3?.response?.status;
                        if (status3 === 404) {
                            response = await apiService.post(topicUrlWithoutSlash, fd, requestConfig);
                        } else {
                            throw error3;
                        }
                    }
                }
            }

            return { success: true, data: transformSubmissionData(response.data) };
        } catch (error) {
            console.error(`Error submitting assignment ${assignmentId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Grade submission (teacher)
    gradeSubmission: async (assignmentIdOrSubmissionId, data) => {
        try {
            const hasSubmissionId = !!data?.submission_id;
            const assignmentId = hasSubmissionId ? assignmentIdOrSubmissionId : data?.assignment_id;
            const payload = {
                submission_id: data?.submission_id ?? assignmentIdOrSubmissionId,
                grade: data?.grade,
                feedback: data?.feedback,
            };

            const response = await apiService.post(
                `/assignments/topic/${assignmentId}/grade/`,
                payload
            );

            return { success: true, data: transformGradeData(response.data) };
        } catch (error) {
            console.error(`Error grading submission:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Get test questions
    getTestQuestions: async (assignmentId) => {
        try {
            const response = await apiService.get(`/assignments/topic/${assignmentId}/questions/`);

            if (response.data && response.data.results) {
                const transformedData = response.data.results.map(transformQuestionData);
                return { success: true, data: transformedData };
            } else {
                return { success: true, data: [] };
            }
        } catch (error) {
            console.error(`Error fetching test questions for assignment ${assignmentId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Submit test answers
    submitTest: async (assignmentId, answers) => {
        try {
            const response = await apiService.post(`/assignments/topic/${assignmentId}/submit-test/`, {
                answers: answers
            });

            if (response.data) {
                return {
                    success: true,
                    data: {
                        id: response.data.id,
                        assignmentId: assignmentId,
                        totalPoints: response.data.total_points || response.data.max_points,
                        earnedPoints: response.data.earned_points || response.data.score,
                        percentage: response.data.percentage || (response.data.score / response.data.max_points) * 100,
                        submittedAt: response.data.submitted_at || new Date().toISOString(),
                    }
                };
            } else {
                return { success: false, error: 'Test topshirishda xatolik' };
            }
        } catch (error) {
            console.error(`Error submitting test for assignment ${assignmentId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Get student detail
    getStudentDetail: async (studentId, classroomId) => {
        try {
            const response = await apiService.get(`/classrooms/${classroomId}/students/${studentId}/`);

            if (response.data) {
                const student = response.data.student || {};
                const stats = response.data.statistics || {};

                const transformedData = {
                    id: student.id?.toString(),
                    username: student.username,
                    name: `${student.first_name || ''} ${student.last_name || ''}`.trim(),
                    full_name: `${student.first_name || ''} ${student.last_name || ''}`.trim(),
                    email: student.email || '',
                    avatar: student.avatar,
                    statistics: {
                        overall_average: stats.overall_average || 0,
                        progress_percentage: stats.progress_percentage || 0,
                        completed_assignments: stats.completed_assignments || 0,
                        total_assignments: stats.total_assignments || 0,
                        answered_questions: stats.answered_questions || 0,
                        total_questions: stats.total_questions || 0,
                        completed_tests: stats.completed_tests || 0,
                        total_tests: stats.total_tests || 0
                    },
                    grades: (response.data.grades || []).map(g => ({
                        type: g.type,
                        title: g.title,
                        score: g.score,
                        maxScore: g.max_score,
                        maxPoints: g.max_score,
                        grade: g.score,
                        date: g.date
                    })),
                    submissions: [] // Populated from separate endpoint if needed
                };

                return { success: true, data: transformedData };
            } else {
                return { success: false, error: 'O\'quvchi topilmadi' };
            }
        } catch (error) {
            console.error(`Error fetching student ${studentId} details:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Get questions for classroom
    getQuestions: async (classroomId) => {
        try {
            const response = await apiService.get(`/classrooms/${classroomId}/questions/`);

            if (response.data && response.data.results) {
                const transformedData = response.data.results.map(q => {
                    const studentData = q.student || {};
                    const sId = (studentData.id || studentData || '').toString();
                    const sName = studentData.full_name || q.student_name || 'Talaba';

                    return {
                        id: q.id.toString(),
                        classroomId: classroomId,
                        studentId: sId,
                        studentName: sName,
                        student: studentData,
                        title: q.title || q.question || '',
                        question: q.body || q.question || q.title || '',
                        answer: q.answers && q.answers.length > 0 ? q.answers[0].text : (q.answer || null),
                        answeredAt: q.answers && q.answers.length > 0 ? q.answers[0].created_at : (q.answered_at || null),
                        createdAt: q.created_at,
                        status: q.status
                    };
                });

                return { success: true, data: transformedData };
            } else {
                return { success: true, data: [] };
            }
        } catch (error) {
            console.error(`Error fetching questions for classroom ${classroomId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Ask question (student)
    askQuestion: async (classroomId, data) => {
        try {
            const payload = typeof data === 'string' ? { body: data, title: data } : {
                title: data.title || data.question,
                body: data.body || data.question,
                question: data.question || data.body // keeping question for compatibility
            };

            const response = await apiService.post(`/classrooms/${classroomId}/questions/`, payload);

            if (response.data) {
                const transformedData = {
                    id: response.data.id.toString(),
                    classroomId: classroomId,
                    studentId: (response.data.student?.id || response.data.student || '').toString(),
                    studentName: response.data.student_name || response.data.student?.full_name || 'Talaba',
                    title: response.data.title,
                    question: response.data.body || response.data.question || response.data.title,
                    answer: response.data.answers && response.data.answers.length > 0 ? response.data.answers[0].text : null,
                    answeredAt: response.data.answers && response.data.answers.length > 0 ? response.data.answers[0].created_at : null,
                    createdAt: response.data.created_at,
                };

                return { success: true, data: transformedData };
            } else {
                return { success: false, error: 'Savol yaratishda xatolik' };
            }
        } catch (error) {
            console.error(`Error asking question in classroom ${classroomId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Get material detail
    getTopicMaterial: async (id) => {
        try {
            const response = await apiService.get(`/materials/${id}/`);
            if (response.data) {
                const item = response.data;
                const transformed = {
                    id: item.id.toString(),
                    topicId: item.topic,
                    title: item.title,
                    description: item.description || '',
                    type: 'material',
                    file: item.file || null,
                    fileUrl: item.file_url || item.file || null,
                    fileName: item.file_name || (item.file ? item.file.split('/').pop() : null),
                    createdAt: item.created_at,
                    allow_view_in_browser: item.allow_view_in_browser,
                    allow_download: item.allow_download
                };
                return { success: true, data: transformed };
            }
            return { success: false, error: 'Material topilmadi' };
        } catch (error) {
            console.error(`Error fetching material ${id}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Get assignment detail
    getTopicAssignment: async (id) => {
        try {
            const response = await apiService.get(`/assignments/topic/${id}/`);
            if (response.data) {
                return { success: true, data: transformAssignmentData(response.data) };
            }
            return { success: false, error: 'Vazifa topilmadi' };
        } catch (error) {
            console.error(`Error fetching assignment ${id}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Get test detail
    getTopicTest: async (id) => {
        try {
            const response = await apiService.get(`/topic-tests/${id}/detail/`);
            if (response.data) {
                const test = response.data;
                const transformed = {
                    id: test.id.toString(),
                    topicId: test.topic,
                    title: test.title,
                    description: test.description || '',
                    type: 'test',
                    maxPoints: test.max_points,
                    timeLimit: test.time_limit_minutes,
                    passPercent: test.pass_percent,
                    dueAt: test.due_at || null,
                    questionsCount: test.questions_count || 0,
                    createdAt: test.created_at,
                    startDate: test.start_time,
                    endDate: test.end_time
                };
                return { success: true, data: transformed };
            }
            return { success: false, error: 'Test topilmadi' };
        } catch (error) {
            console.error(`Error fetching test ${id}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Get topic question detail
    getTopicQuestion: async (id) => {
        try {
            const response = await apiService.get(`/topic-questions/${id}/`);
            if (response.data) {
                const q = response.data;
                const transformed = {
                    id: q.id.toString(),
                    topicId: q.topic,
                    title: q.question || q.title,
                    description: q.extra_info || q.description || '',
                    type: 'question',
                    createdAt: q.created_at,
                    answer: q.answer || null,
                    answeredAt: q.answered_at || null
                };
                return { success: true, data: transformed };
            }
            return { success: false, error: 'Savol topilmadi' };
        } catch (error) {
            console.error(`Error fetching topic question ${id}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Answer question (teacher)
    answerQuestion: async (questionId, answerText) => {
        try {
            const response = await apiService.post(`/questions/${questionId}/answer/`, {
                text: answerText
            });

            return {
                success: true,
                data: {
                    questionId: questionId,
                    answer: answerText,
                    answeredAt: new Date().toISOString(),
                },
            };
        } catch (error) {
            console.error(`Error answering question ${questionId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Get post comments
    getPostComments: async (postId) => {
        try {
            const response = await apiService.get(`/posts/${postId}/comments/`);

            if (response.data && response.data.results) {
                const transformedData = response.data.results.map(c => ({
                    id: c.id.toString(),
                    postId: postId,
                    authorId: c.author?.id.toString(),
                    authorName: c.author?.full_name,
                    authorAvatar: c.author?.avatar,
                    content: c.content,
                    createdAt: c.created_at,
                }));

                return { success: true, data: transformedData };
            } else {
                return { success: true, data: [] };
            }
        } catch (error) {
            console.error(`Error fetching comments for post ${postId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Add comment to post
    addComment: async (postId, content) => {
        try {
            const response = await apiService.post(`/posts/${postId}/comments/`, {
                content: content
            });

            if (response.data) {
                const transformedData = {
                    id: response.data.id.toString(),
                    postId: postId,
                    authorId: response.data.author?.id.toString(),
                    authorName: response.data.author?.full_name,
                    authorAvatar: response.data.author?.avatar,
                    content: response.data.content,
                    createdAt: response.data.created_at,
                };

                return { success: true, data: transformedData };
            } else {
                return { success: false, error: 'Izoh qo\'shishda xatolik' };
            }
        } catch (error) {
            console.error(`Error adding comment to post ${postId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Delete topic
    deleteTopic: async (topicId) => {
        try {
            await apiService.delete(`/topics/${topicId}/`);
            return { success: true };
        } catch (error) {
            console.error(`Error deleting topic ${topicId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Delete assignment
    deleteAssignment: async (assignmentId) => {
        try {
            await apiService.delete(`/assignments/topic/${assignmentId}/`);
            return { success: true };
        } catch (error) {
            console.error(`Error deleting assignment ${assignmentId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Delete material
    deleteMaterial: async (materialId) => {
        try {
            await apiService.delete(`/materials/${materialId}/`);
            return { success: true };
        } catch (error) {
            console.error(`Error deleting material ${materialId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Delete test
    deleteTest: async (testId) => {
        try {
            await apiService.delete(`/topic-tests/${testId}/detail/`);
            return { success: true };
        } catch (error) {
            console.error(`Error deleting test ${testId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Delete question
    deleteQuestion: async (questionId) => {
        try {
            await apiService.delete(`/topic-questions/${questionId}/`);
            return { success: true };
        } catch (error) {
            console.error(`Error deleting question ${questionId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Get grades
    getGrades: async (classroomId, studentId = null) => {
        try {
            let endpoint = `/classrooms/${classroomId}/grades/`;
            if (studentId) {
                endpoint += `?student_id=${studentId}`;
            }

            const response = await apiService.get(endpoint);

            if (response.data && response.data.results) {
                const transformedData = response.data.results.map(transformGradeData);
                return { success: true, data: transformedData };
            } else {
                return { success: true, data: [] };
            }
        } catch (error) {
            console.error(`Error fetching grades for classroom ${classroomId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },


    // Get all assignments for classroom
    getAssignments: async (classroomId) => {
        try {
            const response = await apiService.get(`/classrooms/${classroomId}/assignments/`);

            if (response.data && response.data.results) {
                const transformedData = response.data.results.map(transformAssignmentData);
                return { success: true, data: transformedData };
            } else {
                return { success: true, data: [] };
            }
        } catch (error) {
            console.error(`Error fetching assignments for classroom ${classroomId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Get all submissions for classroom (Hierarchical approach to avoid 404)
    getAllSubmissions: async (classroomId) => {
        try {
            // Instead of one call, we fetch topics, then assignments, then submissions
            const topicsRes = await apiService.get(`/classrooms/${classroomId}/topics/`);
            if (!topicsRes.data || !topicsRes.data.results) return { success: true, data: [] };

            const topics = topicsRes.data.results;
            let allSubs = [];

            // Parallel fetch assignments for each topic
            const assignmentPromises = topics.map(t => apiService.get(`/topics/${t.id}/assignments/`));
            const assignmentResults = await Promise.all(assignmentPromises);

            let allAssignmentIds = [];
            assignmentResults.forEach(res => {
                if (res.data && res.data.results) {
                    res.data.results.forEach(as => allAssignmentIds.push(as.id));
                }
            });

            if (allAssignmentIds.length === 0) return { success: true, data: [] };

            // Parallel fetch submissions for each assignment
            const submissionPromises = allAssignmentIds.map(id => apiService.get(`/assignments/topic/${id}/submissions/`));
            const submissionResults = await Promise.all(submissionPromises);

            submissionResults.forEach(res => {
                if (res.data && res.data.results) {
                    const transformed = res.data.results.map(transformSubmissionData);
                    allSubs = [...allSubs, ...transformed];
                }
            });

            return { success: true, data: allSubs };
        } catch (error) {
            console.error(`Error in hierarchical getAllSubmissions for ${classroomId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Submit assignment (student)
    // submitAssignment: async (assignmentId, data) => {
    //     try {
    //         const formData = new FormData();

    //         if (data.text) {
    //             formData.append('content', data.text);
    //         }

    //         if (data.file) {
    //             const fileType = data.file.type || 'application/octet-stream';
    //             const fileName = data.file.name || 'file';

    //             formData.append('file', {
    //                 uri: data.file.uri,
    //                 type: fileType,
    //                 name: fileName
    //             });
    //         }

    //         const response = await apiService.post(`/assignments/${assignmentId}/submit/`, formData, {
    //             headers: {
    //                 'Content-Type': 'multipart/form-data',
    //             }
    //         });

    //         if (response.data) {
    //             return { success: true, data: transformSubmissionData(response.data) };
    //         } else {
    //             return { success: false, error: 'Topshirishda xatolik' };
    //         }
    //     } catch (error) {
    //         console.error(`Error submitting assignment ${assignmentId}:`, error);
    //         return { success: false, error: error.response?.data?.detail || error.message };
    //     }
    // },

    // Submit test (student)
    submitTest: async (assignmentId, answers) => {
        try {
            const response = await apiService.post(`/assignments/topic/${assignmentId}/submit-test/`, {
                answers: answers
            });

            if (response.data) {
                return {
                    success: true,
                    data: {
                        earnedPoints: response.data.earned_points || response.data.score || 0,
                        totalPoints: response.data.total_points || response.data.max_points || 100,
                        percentage: response.data.percentage || 0
                    }
                };
            } else {
                return { success: false, error: 'Test topshirishda xatolik' };
            }
        } catch (error) {
            console.error(`Error submitting test for assignment ${assignmentId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Get test questions (student)
    getTestQuestions: async (assignmentId) => {
        try {
            const response = await apiService.get(`/assignments/topic/${assignmentId}/questions/`);

            if (response.data && response.data.results) {
                const questions = response.data.results.map(q => ({
                    id: q.id.toString(),
                    question: q.question || q.title,
                    options: q.options || [],
                    points: q.points || 1
                }));
                return { success: true, data: questions };
            } else {
                return { success: true, data: [] };
            }
        } catch (error) {
            console.error(`Error fetching test questions for assignment ${assignmentId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Submit question answer (student)
    submitQuestionAnswer: async (questionId, answer) => {
        try {
            const response = await apiService.post(`/questions/${questionId}/answer/`, {
                answer: answer
            });

            if (response.data) {
                return { success: true, data: response.data };
            } else {
                return { success: false, error: 'Javob yuborishda xatolik' };
            }
        } catch (error) {
            console.error(`Error answering question ${questionId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // New API Methods

    // Start a test (Initialize session)
    // Start a test (Initialize session)
    // Actually, user says GET is needed first to fetch data
    getTestQuestions: async (testId) => {
        console.log("Fetching test detail for ID:", testId);
        try {
            const response = await apiService.get(`/tests/${testId}/`);
            if (response.data) {
                // Return just the questions array or full object depending on usage
                // Transforming questions to expected format
                const questions = response.data.questions || [];
                // Sort by order if needed
                questions.sort((a, b) => a.order - b.order);

                return { success: true, data: questions, fullData: response.data };
            }
            return { success: false, error: 'Test topilmadi' };
        } catch (error) {
            console.error(`Error fetching test ${testId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    startTestSession: async (testId) => {
        // Keeping this just in case, but user seems to imply GET is enough to "start" or view
        // Maybe this endpoint logs the start time on backend?
        // User said: "post ketib qovoti birinchidan get ketish kere" -> implies GET should be primary
        // We will keep GET behavior primary in the UI
        try {
            // If there's a specific start endpoint, use it. Otherwise, GET might be enough.
            // If POST is failing or not allowed, we can rely on GET.
            // But if specific tracking is needed, we might need a separate call.
            // For now, let's assume getting the questions IS starting the session or we just call getTestQuestions
            return await classroomAPI.getTestQuestions(testId);
        } catch (error) {
            return { success: false, error: error.message };
        }
    },

    // Get specific student detail in a classroom
    getStudentClassroomDetail: async (classroomId, studentId) => {
        try {
            const response = await apiService.get(`/classrooms/${classroomId}/students/${studentId}/`);
            if (response.data) {
                return { success: true, data: response.data };
            }
            return { success: false, error: "Ma'lumot topilmadi" };
        } catch (error) {
            console.error(`Error fetching student detail ${studentId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Submit test answers
    submitTest: async (testId, answersMap) => {
        try {
            // Convert { qId: optId } map to array [{ question: qId, selected_option: optId }]
            const formattedAnswers = Object.entries(answersMap).map(([qId, optId]) => ({
                question: parseInt(qId),
                selected_option: parseInt(optId)
            }));

            console.log("Submitting test answers:", formattedAnswers);
            const response = await apiService.post(`/topic-tests/${testId}/submit/`, {
                answers: formattedAnswers
            });

            return { success: true, data: response.data };
        } catch (error) {
            console.error(`Error submitting test ${testId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Get detailed test feedback
    getTestResultFeedback: async (resultId) => {
        try {
            const response = await apiService.get(`/topic-test-results/${resultId}/feedback/`);
            return { success: true, data: response.data };
        } catch (error) {
            console.error(`Error fetching feedback for result ${resultId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },

    // Get all grades for a classroom (or specific student context if backend filters)
    getClassroomGrades: async (classroomId) => {
        try {
            const response = await apiService.get(`/classrooms/${classroomId}/grades/`);
            if (response.data) {
                return { success: true, data: response.data };
            }
            return { success: false, error: "Baholar topilmadi" };
        } catch (error) {
            console.error(`Error fetching grades for classroom ${classroomId}:`, error);
            return { success: false, error: error.response?.data?.detail || error.message };
        }
    },
};

export default classroomAPI;
