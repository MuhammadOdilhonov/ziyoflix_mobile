// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useState, useEffect } from 'react';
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
    ActivityIndicator,
    Modal
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import Feather from 'react-native-vector-icons/Feather';
import DateTimePicker from '@react-native-community/datetimepicker';
import { classroomAPI } from '../../services/apiClassroom';
import { pickDocument } from '../../utils/fileUtils';


export default function CreateTestScreen({ navigation, route }) {
    const { theme } = useTheme();
    const { topicId, topicTitle } = route.params;

    const [currentStep, setCurrentStep] = useState(1); // 1: Test details, 2: Test questions
    const [loading, setLoading] = useState(false);
    const [uploadMode, setUploadMode] = useState(null); // null, 'file', 'manual'
    const [createdTestId, setCreatedTestId] = useState(null);

    const [testData, setTestData] = useState({
        title: '',
        description: '',
        passScore: '70',
        maxScore: '100',
        timeLimit: '60',
        questionsCount: '10',
        startDate: '',
        showStartDatePicker: false,
        showStartTimePicker: false,
        startPickerMode: 'date',
        tempStartTime: null,
        endDate: '',
        showEndDatePicker: false,
        showEndTimePicker: false,
        endPickerMode: 'date',
        tempEndTime: null,
        file: null,
    });

    const [questions, setQuestions] = useState([]);
    const [parsedQuestions, setParsedQuestions] = useState([]);
    const [selectedFile, setSelectedFile] = useState(null);
    const [parseLoading, setParseLoading] = useState(false);
    const [showAddQuestionModal, setShowAddQuestionModal] = useState(false);
    const [newQuestion, setNewQuestion] = useState({
        text: '',
        options: [
            { text: '', is_correct: true },
            { text: '', is_correct: false },
            { text: '', is_correct: false }
        ]
    });

    // Handle test creation - first step
    const handleCreateTest = async () => {
        // Validate form
        if (!testData.title) {
            Alert.alert('Xato', 'Iltimos, test nomini kiriting');
            return;
        }

        if (!testData.startDate || !testData.endDate) {
            Alert.alert('Xato', 'Iltimos, test boshlanish va tugash muddatlarini kiriting');
            return;
        }

        if (uploadMode !== 'file' && uploadMode !== 'manual') {
            Alert.alert('Xato', 'Iltimos, test savollarini yuklash usulini tanlang');
            return;
        }

        // If manual mode, go to next step
        if (uploadMode === 'manual') {
            setCurrentStep(2);
            return;
        }

        // If file mode but no file selected
        if (uploadMode === 'file' && !selectedFile) {
            Alert.alert('Xato', 'Iltimos, test fayli tanlang');
            return;
        }
    };

    // Handle file picking
    const pickTestFile = async () => {
        try {
            const result = await pickDocument({
                allowedMimeTypes: ['text/plain'],
                multiple: false
            });

            if (result) {
                console.log('Selected file:', result);
                setSelectedFile(result);
                await parseTestFile(result);
            }
        } catch (error) {
            console.error('Error picking document:', error);
            Alert.alert('Xato', 'Faylni tanlashda xatolik yuz berdi');
        }
    };

    // Parse test file
    const parseTestFile = async (file) => {
        if (!file || !file.uri) {
            Alert.alert('Xato', 'Fayl topilmadi');
            return;
        }

        setParseLoading(true);
        try {
            // Parse file via Classroom API service
            const result = await classroomAPI.parseTestFile(file);

            if (result.success && result.data && result.data.questions) {
                console.log('Parsed questions:', result.data.questions);
                setParsedQuestions(result.data.questions);
                setQuestions(result.data.questions.map((q, index) => ({
                    text: q.text,
                    order: index + 1,
                    points: 1,
                    options: q.options.map((opt, optIndex) => ({
                        text: opt.text,
                        is_correct: opt.is_correct,
                        order: optIndex + 1
                    }))
                })));
                setTestData(prev => ({
                    ...prev,
                    questionsCount: (result.data.count ?? result.data.questions.length).toString()
                }));
                setCurrentStep(2); // Go to next step
            } else {
                Alert.alert('Xato', result.error || 'Faylni o\'qishda xatolik');
            }
        } catch (error) {
            console.error('Error parsing test file:', error);
            Alert.alert('Xato', 'Faylni qayta ishlashda xatolik: ' + (error.response?.data?.detail || error.message));
        } finally {
            setParseLoading(false);
        }
    };

    // Handle adding new question
    const handleAddQuestion = () => {
        setShowAddQuestionModal(true);
    };

    // Add new question from modal
    const addNewQuestion = () => {
        // Validate question
        if (!newQuestion.text.trim()) {
            Alert.alert('Xato', 'Iltimos, savol matnini kiriting');
            return;
        }

        // Validate at least 2 options
        const validOptions = newQuestion.options.filter(opt => opt.text.trim() !== '');
        if (validOptions.length < 2) {
            Alert.alert('Xato', 'Kamida 2 ta javob variantini kiriting');
            return;
        }

        // Check if there's a correct answer
        const hasCorrectAnswer = newQuestion.options.some(opt => opt.is_correct);
        if (!hasCorrectAnswer) {
            Alert.alert('Xato', 'Iltimos, to\'g\'ri javobni belgilang');
            return;
        }

        // Add question
        const newQ = {
            text: newQuestion.text,
            order: questions.length + 1,
            points: 1,
            options: newQuestion.options
                .filter(opt => opt.text.trim() !== '')
                .map((opt, index) => ({
                    text: opt.text,
                    is_correct: opt.is_correct,
                    order: index + 1
                }))
        };

        setQuestions([...questions, newQ]);

        // Reset form
        setNewQuestion({
            text: '',
            options: [
                { text: '', is_correct: true },
                { text: '', is_correct: false },
                { text: '', is_correct: false }
            ]
        });
        setShowAddQuestionModal(false);
    };

    // Update question field
    const updateQuestion = (index, field, value) => {
        const updatedQuestions = [...questions];
        updatedQuestions[index][field] = value;
        setQuestions(updatedQuestions);
    };

    // Update option text
    const updateOption = (questionIndex, optionIndex, value) => {
        const updatedQuestions = [...questions];
        updatedQuestions[questionIndex].options[optionIndex].text = value;
        setQuestions(updatedQuestions);
    };
    // Handle setting correct answer
    const handleSetCorrectAnswer = (questionIndex, optionIndex) => {
        const updatedQuestions = [...questions];

        // Reset all options to false first
        updatedQuestions[questionIndex].options.forEach(option => {
            option.is_correct = false;
        });

        // Set the selected option to true
        updatedQuestions[questionIndex].options[optionIndex].is_correct = true;

        setQuestions(updatedQuestions);
    };

    // Handle new question option text change
    const handleNewQuestionOptionChange = (optionIndex, text) => {
        const updatedOptions = [...newQuestion.options];
        updatedOptions[optionIndex] = { ...updatedOptions[optionIndex], text };
        setNewQuestion({ ...newQuestion, options: updatedOptions });
    };

    // Handle setting correct answer in new question modal
    const handleSetNewQuestionCorrectAnswer = (optionIndex) => {
        const updatedOptions = [...newQuestion.options].map((opt, idx) => ({
            ...opt,
            is_correct: idx === optionIndex
        }));
        setNewQuestion({ ...newQuestion, options: updatedOptions });
    };

    // Add option to new question
    const addOptionToNewQuestion = () => {
        if (newQuestion.options.length >= 6) {
            Alert.alert('Limit', 'Ko\'pi bilan 6 ta variant qo\'shish mumkin');
            return;
        }

        setNewQuestion({
            ...newQuestion,
            options: [...newQuestion.options, { text: '', is_correct: false }]
        });
    };

    // Handle submitting test with questions
    const handleSubmitQuestions = async () => {
        // Validate questions
        if (questions.length === 0) {
            Alert.alert('Xato', 'Kamida bitta savol kiritish kerak');
            return;
        }

        // Validate each question
        const invalidQuestions = questions.filter(q =>
            !q.text || q.text.trim() === '' ||
            q.options.length < 2 ||
            !q.options.some(opt => opt.is_correct)
        );

        if (invalidQuestions.length > 0) {
            Alert.alert('Xato', 'Barcha savollar to\'g\'ri to\'ldirilganini tekshiring');
            return;
        }

        setLoading(true);
        try {
            // Create final test data
            const finalTestData = {
                title: testData.title,
                description: testData.description,
                max_points: parseInt(testData.maxScore, 10),
                pass_percent: parseInt(testData.passScore, 10),
                time_limit_minutes: parseInt(testData.timeLimit, 10),
                number_of_questions: questions.length,
                start_time: testData.startDate,
                end_time: testData.endDate,
                questions: questions.map((q, index) => ({
                    text: q.text,
                    order: index + 1,
                    points: 1,
                    options: q.options.map((opt, optIndex) => ({
                        text: opt.text,
                        is_correct: opt.is_correct,
                        order: optIndex + 1
                    }))
                }))
            };

            // Send to API
            const result = await classroomAPI.createTopicTest(topicId, finalTestData);

            if (result.success) {
                Alert.alert('Muvaffaqiyatli', 'Test va savollar yaratildi', [
                    { text: 'OK', onPress: () => navigation.goBack() }
                ]);
            } else {
                Alert.alert('Xato', result.error || 'Testni saqlashda xatolik');
            }
        } catch (error) {
            console.error('Submit test error:', error);
            Alert.alert('Xato', 'Testni saqlashda xatolik: ' + (error.response?.data?.detail || error.message));
        } finally {
            setLoading(false);
        }
    };

    // Date picker handlers
    const handleStartDateChange = (event, selectedDate) => {
        // Datepicker dismiss edilgan holatni ham tekshiramiz
        if (event.type === 'dismissed') {
            setTestData({
                ...testData,
                showStartDatePicker: false,
                showStartTimePicker: false
            });
            return;
        }

        const currentDate = selectedDate || (testData.tempStartTime || new Date());

        if (testData.startPickerMode === 'date') {
            // Kun tanlagandan keyin, vaqtni tanlashga o'tish
            setTestData({
                ...testData,
                showStartDatePicker: Platform.OS === 'ios',
                showStartTimePicker: true,
                startPickerMode: 'time',
                tempStartTime: currentDate
            });
        } else if (testData.startPickerMode === 'time') {
            // Vaqt tanlangandan keyin yakunlash
            const year = testData.tempStartTime.getFullYear();
            const month = testData.tempStartTime.getMonth();
            const day = testData.tempStartTime.getDate();
            const hours = currentDate.getHours();
            const minutes = currentDate.getMinutes();

            // Sana va vaqtni birlashtirish
            const fullDateTime = new Date(year, month, day, hours, minutes);

            setTestData({
                ...testData,
                showStartTimePicker: false,
                startPickerMode: 'date',
                startDate: fullDateTime.toISOString()
            });
        }
    };

    const handleEndDateChange = (event, selectedDate) => {
        // Datepicker dismiss edilgan holatni ham tekshiramiz
        if (event.type === 'dismissed') {
            setTestData({
                ...testData,
                showEndDatePicker: false,
                showEndTimePicker: false
            });
            return;
        }

        const currentDate = selectedDate || (testData.tempEndTime || new Date());

        if (testData.endPickerMode === 'date') {
            // Kun tanlagandan keyin, vaqtni tanlashga o'tish
            setTestData({
                ...testData,
                showEndDatePicker: Platform.OS === 'ios',
                showEndTimePicker: true,
                endPickerMode: 'time',
                tempEndTime: currentDate
            });
        } else if (testData.endPickerMode === 'time') {
            // Vaqt tanlangandan keyin yakunlash
            const year = testData.tempEndTime.getFullYear();
            const month = testData.tempEndTime.getMonth();
            const day = testData.tempEndTime.getDate();
            const hours = currentDate.getHours();
            const minutes = currentDate.getMinutes();

            // Sana va vaqtni birlashtirish
            const fullDateTime = new Date(year, month, day, hours, minutes);

            setTestData({
                ...testData,
                showEndTimePicker: false,
                endPickerMode: 'date',
                endDate: fullDateTime.toISOString()
            });
        }
    };

    const showStartDatepicker = () => {
        setTestData({
            ...testData,
            showStartDatePicker: true,
            showStartTimePicker: false,
            startPickerMode: 'date'
        });
    };

    const showEndDatepicker = () => {
        setTestData({
            ...testData,
            showEndDatePicker: true,
            showEndTimePicker: false,
            endPickerMode: 'date'
        });
    };
    // Render test details form (first step)
    const renderTestDetailsForm = () => (
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Topic info */}
            <View style={styles.topicContainer}>
                <Text style={[styles.topicLabel, { color: theme.secondaryText }]}>Mavzu</Text>
                <Text style={[styles.topicTitle, { color: theme.text }]}>{topicTitle}</Text>
            </View>

            {/* Title */}
            <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.text }]}>Test nomi *</Text>
                <TextInput
                    style={[styles.input, { backgroundColor: theme.cardBackground, color: theme.text }]}
                    placeholder="Test nomini kiriting"
                    placeholderTextColor={theme.secondaryText}
                    value={testData.title}
                    onChangeText={(text) => setTestData({ ...testData, title: text })}
                />
            </View>

            {/* Description */}
            <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.text }]}>Tafsir</Text>
                <TextInput
                    style={[styles.textArea, { backgroundColor: theme.cardBackground, color: theme.text }]}
                    placeholder="Test tavsifi"
                    placeholderTextColor={theme.secondaryText}
                    value={testData.description}
                    onChangeText={(text) => setTestData({ ...testData, description: text })}
                    multiline
                    numberOfLines={5}
                    textAlignVertical="top"
                />
            </View>

            {/* Scores */}
            <View style={styles.row}>
                <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                    <Text style={[styles.label, { color: theme.text }]}>O'tish ball *</Text>
                    <TextInput
                        style={[styles.input, { backgroundColor: theme.cardBackground, color: theme.text }]}
                        placeholder="70"
                        placeholderTextColor={theme.secondaryText}
                        value={testData.passScore}
                        onChangeText={(text) => setTestData({ ...testData, passScore: text.replace(/[^0-9]/g, '') })}
                        keyboardType="numeric"
                    />
                </View>

                <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                    <Text style={[styles.label, { color: theme.text }]}>Umumiy ball *</Text>
                    <TextInput
                        style={[styles.input, { backgroundColor: theme.cardBackground, color: theme.text }]}
                        placeholder="100"
                        placeholderTextColor={theme.secondaryText}
                        value={testData.maxScore}
                        onChangeText={(text) => setTestData({ ...testData, maxScore: text.replace(/[^0-9]/g, '') })}
                        keyboardType="numeric"
                    />
                </View>
            </View>

            {/* Time and Questions Count */}
            <View style={styles.row}>
                <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                    <Text style={[styles.label, { color: theme.text }]}>Vaqt (daqiqa) *</Text>
                    <TextInput
                        style={[styles.input, { backgroundColor: theme.cardBackground, color: theme.text }]}
                        placeholder="60"
                        placeholderTextColor={theme.secondaryText}
                        value={testData.timeLimit}
                        onChangeText={(text) => setTestData({ ...testData, timeLimit: text.replace(/[^0-9]/g, '') })}
                        keyboardType="numeric"
                    />
                </View>

                <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                    <Text style={[styles.label, { color: theme.text }]}>Savollar soni</Text>
                    <TextInput
                        style={[styles.input, { backgroundColor: theme.cardBackground, color: theme.text }]}
                        placeholder="10"
                        placeholderTextColor={theme.secondaryText}
                        value={testData.questionsCount}
                        onChangeText={(text) => setTestData({ ...testData, questionsCount: text.replace(/[^0-9]/g, '') })}
                        keyboardType="numeric"
                    />
                </View>
            </View>

            {/* Start Date */}
            <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.text }]}>Test boshlanish muddati *</Text>
                <TouchableOpacity
                    style={[styles.dateInput, { backgroundColor: theme.cardBackground }]}
                    onPress={showStartDatepicker}
                >
                    <Text style={{ color: testData.startDate ? theme.text : theme.secondaryText }}>
                        {testData.startDate
                            ? new Date(testData.startDate).toLocaleString('uz-UZ')
                            : 'Test boshlanish muddatini tanlang'}
                    </Text>
                    <Feather name="calendar" size={20} color={theme.secondaryText} />
                </TouchableOpacity>

                {/* Date picker */}
                {testData.showStartDatePicker && (
                    <DateTimePicker
                        testID="startDateTimePicker"
                        value={testData.tempStartTime || new Date()}
                        mode="date"
                        is24Hour={true}
                        display="default"
                        onChange={handleStartDateChange}
                        minimumDate={new Date()}
                    />
                )}

                {/* Time picker */}
                {testData.showStartTimePicker && (
                    <DateTimePicker
                        testID="startTimeTimePicker"
                        value={testData.tempStartTime || new Date()}
                        mode="time"
                        is24Hour={true}
                        display="default"
                        onChange={handleStartDateChange}
                    />
                )}
            </View>

            {/* End Date */}
            <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.text }]}>Test tugash muddati *</Text>
                <TouchableOpacity
                    style={[styles.dateInput, { backgroundColor: theme.cardBackground }]}
                    onPress={showEndDatepicker}
                >
                    <Text style={{ color: testData.endDate ? theme.text : theme.secondaryText }}>
                        {testData.endDate
                            ? new Date(testData.endDate).toLocaleString('uz-UZ')
                            : 'Test tugash muddatini tanlang'}
                    </Text>
                    <Feather name="calendar" size={20} color={theme.secondaryText} />
                </TouchableOpacity>

                {/* Date picker */}
                {testData.showEndDatePicker && (
                    <DateTimePicker
                        testID="endDateTimePicker"
                        value={testData.tempEndTime || new Date()}
                        mode="date"
                        is24Hour={true}
                        display="default"
                        onChange={handleEndDateChange}
                        minimumDate={testData.startDate ? new Date(testData.startDate) : new Date()}
                    />
                )}

                {/* Time picker */}
                {testData.showEndTimePicker && (
                    <DateTimePicker
                        testID="endTimeTimePicker"
                        value={testData.tempEndTime || new Date()}
                        mode="time"
                        is24Hour={true}
                        display="default"
                        onChange={handleEndDateChange}
                    />
                )}
            </View>

            {/* Upload options */}
            <View style={styles.uploadOptions}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>Test savollari</Text>

                <View style={styles.uploadButtonsRow}>
                    <TouchableOpacity
                        style={[
                            styles.uploadOptionButton,
                            { backgroundColor: uploadMode === 'file' ? theme.primary + '30' : theme.cardBackground }
                        ]}
                        onPress={() => setUploadMode('file')}
                    >
                        <Feather
                            name="upload-cloud"
                            size={24}
                            color={uploadMode === 'file' ? theme.primary : theme.secondaryText}
                        />
                        <Text style={[
                            styles.uploadButtonText,
                            { color: uploadMode === 'file' ? theme.primary : theme.text }
                        ]}>
                            Fayldan yuklash
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[
                            styles.uploadOptionButton,
                            { backgroundColor: uploadMode === 'manual' ? theme.primary + '30' : theme.cardBackground }
                        ]}
                        onPress={() => setUploadMode('manual')}
                    >
                        <Feather
                            name="edit-3"
                            size={24}
                            color={uploadMode === 'manual' ? theme.primary : theme.secondaryText}
                        />
                        <Text style={[
                            styles.uploadButtonText,
                            { color: uploadMode === 'manual' ? theme.primary : theme.text }
                        ]}>
                            Qo'lda kiritish
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* File upload section */}
            {uploadMode === 'file' && (
                <View style={styles.fileUploadContainer}>
                    <TouchableOpacity
                        style={[styles.fileButton, { backgroundColor: theme.cardBackground }]}
                        onPress={pickTestFile}
                    >
                        <Feather name="upload" size={20} color={theme.primary} />
                        <Text style={{ color: theme.text, marginLeft: 8 }}>
                            TXT faylni tanlash
                        </Text>
                    </TouchableOpacity>

                    {selectedFile && (
                        <View style={[styles.selectedFileContainer, { backgroundColor: theme.cardBackground + '30' }]}>
                            <Feather name="file-text" size={18} color={theme.primary} />
                            <Text style={[styles.selectedFileName, { color: theme.text }]} numberOfLines={1}>
                                {selectedFile.name}
                            </Text>
                            <TouchableOpacity onPress={() => setSelectedFile(null)}>
                                <Feather name="x" size={18} color={theme.secondaryText} />
                            </TouchableOpacity>
                        </View>
                    )}

                    <Text style={[styles.helpText, { color: theme.secondaryText }]}>
                        Fayl formatini ko'rish uchun namunaviy faylni yuklab oling
                    </Text>

                    <TouchableOpacity style={styles.sampleButton}>
                        <Feather name="download" size={16} color={theme.primary} />
                        <Text style={[styles.sampleText, { color: theme.primary }]}>
                            Namunaviy fayl
                        </Text>
                    </TouchableOpacity>

                    {parseLoading && (
                        <View style={styles.loadingContainer}>
                            <ActivityIndicator size="small" color={theme.primary} />
                            <Text style={[styles.loadingText, { color: theme.text }]}>
                                Fayl tahlil qilinmoqda...
                            </Text>
                        </View>
                    )}
                </View>
            )}
        </ScrollView>
    );
    // Render questions form (second step)
    const renderQuestionsForm = () => (
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            <Text style={[styles.formTitle, { color: theme.text }]}>Test savollari ({questions.length})</Text>

            {questions.length === 0 ? (
                <View style={[styles.emptyContainer, { backgroundColor: theme.cardBackground }]}>
                    <Feather name="help-circle" size={40} color={theme.secondaryText} />
                    <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
                        Hali savollar yo'q. Savol qo'shish uchun pastdagi tugmani bosing.
                    </Text>
                </View>
            ) : (
                questions.map((question, qIndex) => (
                    <View key={qIndex} style={[styles.questionContainer, { backgroundColor: theme.cardBackground }]}>
                        <View style={styles.questionHeader}>
                            <Text style={[styles.questionNumber, { color: theme.text }]}>Savol {qIndex + 1}</Text>
                            <TouchableOpacity
                                onPress={() => {
                                    const newQuestions = [...questions];
                                    newQuestions.splice(qIndex, 1);
                                    setQuestions(newQuestions);
                                }}
                            >
                                <Feather name="trash-2" size={20} color="#e53935" />
                            </TouchableOpacity>
                        </View>

                        <Text style={[styles.questionText, { color: theme.text }]}>{question.text}</Text>

                        <Text style={[styles.optionsLabel, { color: theme.text }]}>Javob variantlari:</Text>

                        {question.options.map((option, oIndex) => (
                            <View key={oIndex} style={styles.optionContainer}>
                                <View
                                    style={[
                                        styles.radioButton,
                                        {
                                            borderColor: option.is_correct ? theme.primary : theme.secondaryText,
                                            backgroundColor: option.is_correct ? theme.primary : 'transparent'
                                        }
                                    ]}
                                >
                                    {option.is_correct && (
                                        <View style={styles.radioButtonSelected} />
                                    )}
                                </View>

                                <Text style={[styles.optionText, { color: theme.text }]}>
                                    {option.text}
                                </Text>
                            </View>
                        ))}
                    </View>
                ))
            )}

            <TouchableOpacity
                style={[styles.addButton, { backgroundColor: theme.primary + '20' }]}
                onPress={handleAddQuestion}
            >
                <Feather name="plus" size={20} color={theme.primary} />
                <Text style={[styles.addButtonText, { color: theme.primary }]}>
                    Yangi savol qo'shish
                </Text>
            </TouchableOpacity>

            {/* Add Question Modal */}
            <Modal
                visible={showAddQuestionModal}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setShowAddQuestionModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: theme.cardBackground }]}>
                        <View style={styles.modalHeader}>
                            <Text style={[styles.modalTitle, { color: theme.text }]}>Yangi savol</Text>
                            <TouchableOpacity onPress={() => setShowAddQuestionModal(false)}>
                                <Feather name="x" size={24} color={theme.secondaryText} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.modalScroll}>
                            <Text style={[styles.modalLabel, { color: theme.text }]}>Savol matni:</Text>
                            <TextInput
                                style={[styles.modalInput, { backgroundColor: theme.background, color: theme.text }]}
                                placeholder="Savolni kiriting"
                                placeholderTextColor={theme.secondaryText}
                                value={newQuestion.text}
                                onChangeText={(text) => setNewQuestion({ ...newQuestion, text })}
                                multiline
                            />

                            <Text style={[styles.modalLabel, { color: theme.text }]}>Javob variantlari:</Text>
                            {newQuestion.options.map((option, index) => (
                                <View key={index} style={styles.modalOptionContainer}>
                                    <TouchableOpacity
                                        style={[
                                            styles.radioButton,
                                            {
                                                borderColor: option.is_correct ? theme.primary : theme.secondaryText,
                                                backgroundColor: option.is_correct ? theme.primary : 'transparent'
                                            }
                                        ]}
                                        onPress={() => handleSetNewQuestionCorrectAnswer(index)}
                                    >
                                        {option.is_correct && (
                                            <View style={styles.radioButtonSelected} />
                                        )}
                                    </TouchableOpacity>

                                    <TextInput
                                        style={[styles.optionInput, { backgroundColor: theme.background, color: theme.text, flex: 1 }]}
                                        placeholder={`Variant ${index + 1}`}
                                        placeholderTextColor={theme.secondaryText}
                                        value={option.text}
                                        onChangeText={(text) => handleNewQuestionOptionChange(index, text)}
                                    />
                                </View>
                            ))}

                            <TouchableOpacity
                                style={[styles.addOptionButton, { borderColor: theme.border }]}
                                onPress={addOptionToNewQuestion}
                            >
                                <Feather name="plus" size={16} color={theme.secondaryText} />
                                <Text style={[styles.addOptionText, { color: theme.secondaryText }]}>Variant qo'shish</Text>
                            </TouchableOpacity>
                        </ScrollView>

                        <View style={styles.modalFooter}>
                            <TouchableOpacity
                                style={[styles.modalCancelButton, { borderColor: theme.border }]}
                                onPress={() => setShowAddQuestionModal(false)}
                            >
                                <Text style={[styles.modalCancelText, { color: theme.text }]}>Bekor qilish</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.modalAddButton, { backgroundColor: theme.primary }]}
                                onPress={addNewQuestion}
                            >
                                <Text style={styles.modalAddText}>Savolni qo'shish</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </ScrollView>
    );

    // Main render
    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={{ flex: 1 }}
        >
            <View style={[styles.container, { backgroundColor: theme.background }]}>
                <View style={[styles.header, { backgroundColor: theme.primary }]}>
                    <TouchableOpacity
                        style={styles.backButton}
                        onPress={() => {
                            if (currentStep === 2) {
                                setCurrentStep(1);
                            } else {
                                navigation.goBack();
                            }
                        }}
                    >
                        <Feather name="arrow-left" size={24} color="#fff" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Test yaratish</Text>
                    <View style={{ width: 24 }} />
                </View>

                <View style={styles.stepIndicator}>
                    <View style={[styles.step, { backgroundColor: theme.primary }]}>
                        <Text style={styles.stepText}>1</Text>
                    </View>
                    <View style={[styles.stepLine, { backgroundColor: currentStep === 2 ? theme.primary : theme.border }]} />
                    <View style={[styles.step, { backgroundColor: currentStep === 2 ? theme.primary : theme.border }]}>
                        <Text style={styles.stepText}>2</Text>
                    </View>
                </View>

                {currentStep === 1 ? renderTestDetailsForm() : renderQuestionsForm()}

                <View style={[styles.footer, { backgroundColor: theme.cardBackground, borderTopColor: theme.border }]}>
                    {currentStep === 1 ? (
                        <>
                            <TouchableOpacity
                                style={[styles.cancelButton, { borderColor: theme.border }]}
                                onPress={() => navigation.goBack()}
                            >
                                <Text style={[styles.cancelButtonText, { color: theme.text }]}>Bekor qilish</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[
                                    styles.submitButton,
                                    { backgroundColor: (testData.title && testData.startDate && testData.endDate && uploadMode) ? theme.primary : theme.border }
                                ]}
                                onPress={handleCreateTest}
                                disabled={loading || !testData.title || !testData.startDate || !testData.endDate || !uploadMode}
                            >
                                {loading ? (
                                    <ActivityIndicator color="#fff" size="small" />
                                ) : (
                                    <Text style={styles.submitButtonText}>Keyingi</Text>
                                )}
                            </TouchableOpacity>
                        </>
                    ) : (
                        <>
                            <TouchableOpacity
                                style={[styles.cancelButton, { borderColor: theme.border }]}
                                onPress={() => setCurrentStep(1)}
                            >
                                <Text style={[styles.cancelButtonText, { color: theme.text }]}>Orqaga</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.submitButton, { backgroundColor: theme.primary }]}
                                onPress={handleSubmitQuestions}
                                disabled={loading}
                            >
                                {loading ? (
                                    <ActivityIndicator color="#fff" size="small" />
                                ) : (
                                    <Text style={styles.submitButtonText}>Saqlash va yuborish</Text>
                                )}
                            </TouchableOpacity>
                        </>
                    )}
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
    stepIndicator: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
    },
    step: {
        width: 30,
        height: 30,
        borderRadius: 15,
        justifyContent: 'center',
        alignItems: 'center',
    },
    stepText: {
        color: '#fff',
        fontWeight: '600',
    },
    stepLine: {
        height: 2,
        width: 50,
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
    formTitle: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 16,
    },
    inputGroup: {
        marginBottom: 20,
    },
    row: {
        flexDirection: 'row',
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
        textAlignVertical: 'top',
    },
    dateInput: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderRadius: 8,
        padding: 12,
    },
    uploadOptions: {
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 12,
    },
    uploadButtonsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 12,
    },
    uploadOptionButton: {
        flex: 1,
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        borderRadius: 8,
        gap: 8,
    },
    uploadButtonText: {
        fontWeight: '500',
        textAlign: 'center',
    },
    fileUploadContainer: {
        alignItems: 'center',
        marginTop: 16,
    },
    fileButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 8,
        padding: 12,
        width: '100%',
    },
    selectedFileContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 12,
        padding: 8,
        borderRadius: 8,
        width: '100%',
    },
    selectedFileName: {
        flex: 1,
        marginLeft: 8,
        fontSize: 14,
    },
    helpText: {
        fontSize: 14,
        marginTop: 16,
        textAlign: 'center',
    },
    sampleButton: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
        padding: 8,
    },
    sampleText: {
        fontSize: 14,
        marginLeft: 4,
        textDecorationLine: 'underline',
    },
    loadingContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 16,
    },
    loadingText: {
        marginLeft: 8,
        fontSize: 14,
    },
    emptyContainer: {
        padding: 32,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
    },
    emptyText: {
        fontSize: 16,
        textAlign: 'center',
        marginTop: 16,
    },
    questionContainer: {
        borderRadius: 8,
        padding: 16,
        marginBottom: 20,
    },
    questionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    questionNumber: {
        fontSize: 16,
        fontWeight: '600',
    },
    questionText: {
        fontSize: 16,
        fontWeight: '500',
        marginBottom: 16,
    },
    optionsLabel: {
        fontSize: 14,
        fontWeight: '500',
        marginBottom: 12,
    },
    optionContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    radioButton: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 2,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    radioButtonSelected: {
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: '#fff',
    },
    optionText: {
        fontSize: 16,
    },
    optionInput: {
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
    },
    addButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
        borderRadius: 8,
        marginBottom: 20,
    },
    addButtonText: {
        marginLeft: 8,
        fontWeight: '500',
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
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 16,
    },
    modalContent: {
        width: '100%',
        borderRadius: 12,
        padding: 16,
        maxHeight: '90%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '600',
    },
    modalScroll: {
        maxHeight: '70%',
    },
    modalLabel: {
        fontSize: 16,
        fontWeight: '500',
        marginBottom: 8,
        marginTop: 16,
    },
    modalInput: {
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
        minHeight: 80,
        textAlignVertical: 'top',
    },
    modalOptionContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    addOptionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
        borderRadius: 8,
        borderWidth: 1,
        borderStyle: 'dashed',
        marginTop: 12,
    },
    addOptionText: {
        marginLeft: 8,
        fontSize: 14,
    },
    modalFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 24,
    },
    modalCancelButton: {
        flex: 1,
        borderWidth: 1,
        borderRadius: 8,
        padding: 12,
        marginRight: 8,
        alignItems: 'center',
    },
    modalCancelText: {
        fontWeight: '500',
    },
    modalAddButton: {
        flex: 2,
        borderRadius: 8,
        padding: 12,
        alignItems: 'center',
    },
    modalAddText: {
        color: '#fff',
        fontWeight: '600',
    },
});
