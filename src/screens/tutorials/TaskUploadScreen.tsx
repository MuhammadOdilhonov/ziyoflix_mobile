// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useMemo, useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ScrollView, TextInput, Pressable, Alert } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Feather from 'react-native-vector-icons/Feather';
import DocumentPicker, { types as DocumentTypes } from 'react-native-document-picker';
import { getAssignmentsByVideo, submitVideoAssignment } from '../../services/apiAssignments';
import { classroomAPI, submitAssignment } from '../../services/apiClassroom';
import { useTheme } from '../../context/ThemeContext';

export default function TaskUploadScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation();
  const route = useRoute();
  const { videoId, onSubmit, assignmentId, title, maxPoints, dueDate, classroomId } = route.params || {};

  const [assignments, setAssignments] = useState([]);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [textAnswer, setTextAnswer] = useState('');
  const [externalLink, setExternalLink] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Load assignments
  useEffect(() => {
    (async () => {
      // If assignmentId passed directly (Classroom mode)
      if (assignmentId) {
        setLoading(false);
        setSelectedAssignment({
          id: assignmentId,
          title: title || 'Vazifa',
          max_points: maxPoints || 100,
          due_at: dueDate,
          description: '', // Desc not passed, maybe fetch detail if needed?
          isClassroom: true
        });
        return;
      }

      // If videoId passed (Course mode)
      if (videoId) {
        try {
          setLoading(true);
          const assignmentsData = await getAssignmentsByVideo(videoId);
          setAssignments(assignmentsData.results || []);
          if (assignmentsData.results && assignmentsData.results.length > 0) {
            setSelectedAssignment(assignmentsData.results[0]);
          }
        } catch (error) {
          console.error('Error loading assignments:', error);
        } finally {
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    })();
  }, [videoId, assignmentId, title, maxPoints, dueDate]);

  const pickFile = async () => {
    try {
      const res = await DocumentPicker.pickSingle({
        type: [DocumentTypes.allFiles],
        copyTo: 'cachesDirectory',
      });
      setSelectedFile({
        uri: res.fileCopyUri || res.uri,
        name: res.name,
        mimeType: res.type,
        size: res.size,
      });
    } catch (error) {
      if (DocumentPicker.isCancel(error)) return;
      console.error('Error picking file:', error);
      Alert.alert('Xatolik', 'Fayl tanlashda xatolik yuz berdi');
    }
  };

  const submit = async () => {
    if (!selectedAssignment) {
      Alert.alert('Xatolik', 'Vazifa topilmadi');
      return;
    }

    if (!textAnswer.trim() && !externalLink.trim() && !selectedFile) {
      Alert.alert('Xatolik', 'Kamida bitta maydonni to\'ldiring');
      return;
    }

    try {
      setSubmitting(true);

      let result;

      // Check if it's Classroom Assignment or Video Assignment
      if (classroomId || selectedAssignment.isClassroom) {
        // Classroom Submission
        result = await classroomAPI.submitAssignment(selectedAssignment.id, {
          text: textAnswer + (externalLink ? `\n\nLink: ${externalLink}` : ''), // Append link to text as classroom may not support link field separately
          file: selectedFile
        });
      } else {
        // Video Course Submission
        result = await submitVideoAssignment({
          assignment_id: selectedAssignment.id,
          text_answer: textAnswer.trim() || undefined,
          external_link: externalLink.trim() || undefined,
          attachment: selectedFile ? {
            uri: selectedFile.uri,
            type: selectedFile.mimeType || 'application/octet-stream',
            name: selectedFile.name || 'file'
          } : undefined
        });
      }

      if (result && (result.success || result.id)) { // classroomAPI returns success:true, videoAPI returns object with id
        Alert.alert(
          'Muvaffaqiyat',
          'Vazifa muvaffaqiyatli yuborildi!',
          [{
            text: 'OK',
            onPress: () => {
              try { onSubmit && onSubmit(videoId); } catch { }
              navigation.goBack();
            }
          }]
        );
      } else {
        throw new Error(result?.error || 'Unknown error');
      }

    } catch (error) {
      console.error('Error submitting assignment:', error);
      Alert.alert('Xatolik', 'Vazifa yuborishda xatolik yuz berdi: ' + (error.message || ''));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <View style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: theme.text }]}>Vazifalar yuklanmoqda...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!selectedAssignment) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Feather name="arrow-left" color={theme.text} size={18} />
            <Text style={[styles.backText, { color: theme.text }]}>Orqaga</Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Vazifa</Text>
          <View style={{ width: 60 }} />
        </View>
        <View style={styles.noAssignmentContainer}>
          <Text style={[styles.noAssignmentText, { color: theme.text }]}>Bu video uchun vazifa topilmadi</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Feather name="arrow-left" color={theme.text} size={18} />
          <Text style={[styles.backText, { color: theme.text }]}>Orqaga</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]} numberOfLines={1}>{selectedAssignment?.title}</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <Text style={[styles.title, { color: theme.text }]}>Vazifa</Text>
        <Text style={[styles.desc, { color: theme.secondaryText }]}>{selectedAssignment?.description || 'Vazifa tafsilotlari'}</Text>

        {/* Assignment details */}
        <View style={[styles.detailsCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
          <View style={styles.detailRow}>
            <Feather name="calendar" color={theme.primary} size={16} />
            <Text style={[styles.detailText, { color: theme.text }]}>Muddat: {selectedAssignment?.due_at ? new Date(selectedAssignment.due_at).toLocaleDateString() : 'Cheklanmagan'}</Text>
          </View>
          <View style={styles.detailRow}>
            <Feather name="award" color={theme.primary} size={16} />
            <Text style={[styles.detailText, { color: theme.text }]}>Maksimal ball: {selectedAssignment?.max_points || 100}</Text>
          </View>
          {selectedAssignment?.file && (
            <View style={styles.detailRow}>
              <Feather name="download" color={theme.primary} size={16} />
              <TouchableOpacity onPress={() => {/* Open file */ }}>
                <Text style={[styles.linkText, { color: theme.primary }]}>Vazifa faylini yuklab olish</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Text Answer */}
        <View style={[styles.inputSection, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Matn javob</Text>
          <TextInput
            placeholder="Vazifa haqida yozma javob kiriting..."
            placeholderTextColor={theme.placeholderText}
            style={[styles.textArea, { backgroundColor: theme.inputBackground, borderColor: theme.inputBorder, color: theme.inputText }]}
            value={textAnswer}
            onChangeText={setTextAnswer}
            multiline
          />
        </View>

        {/* External Link */}
        <View style={[styles.inputSection, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Tashqi havola</Text>
          <TextInput
            placeholder="GitHub, Google Drive yoki boshqa havola..."
            placeholderTextColor={theme.placeholderText}
            style={[styles.linkInput, { backgroundColor: theme.inputBackground, borderColor: theme.inputBorder, color: theme.inputText }]}
            value={externalLink}
            onChangeText={setExternalLink}
          />
        </View>

        {/* File Upload */}
        <View style={[styles.inputSection, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Fayl yuklash</Text>
          <TouchableOpacity onPress={pickFile} style={[styles.filePickerBtn, { borderColor: theme.border }]}>
            <Feather name="upload" color={theme.primary} size={18} />
            <Text style={[styles.filePickerText, { color: theme.text }]}>
              {selectedFile ? selectedFile.name : 'Fayl tanlash (istalgan format)'}
            </Text>
          </TouchableOpacity>
          {selectedFile && (
            <View style={styles.selectedFileInfo}>
              <Feather name="file" color={theme.primary} size={16} />
              <Text style={[styles.selectedFileName, { color: theme.text }]}>{selectedFile.name}</Text>
              <TouchableOpacity onPress={() => setSelectedFile(null)}>
                <Feather name="x" color={theme.secondaryText} size={16} />
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Submit Button */}
        <View style={styles.submitSection}>
          <TouchableOpacity
            onPress={submit}
            style={[styles.submitBtn, { backgroundColor: submitting ? theme.placeholderText : '#22c55e' }]}
            disabled={submitting}
          >
            <Text style={styles.submitBtnText}>
              {submitting ? 'Yuborilmoqda...' : 'Vazifani yuborish'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0b1220' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { fontSize: 16, fontWeight: '600' },
  noAssignmentContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  noAssignmentText: { fontSize: 16, fontWeight: '600' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10 },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  backText: { fontWeight: '800' },
  headerTitle: { fontWeight: '900', fontSize: 16, maxWidth: '60%' },

  title: { fontWeight: '900', fontSize: 20 },
  desc: { marginTop: 6, lineHeight: 20 },

  detailsCard: { marginTop: 16, padding: 12, borderRadius: 12, borderWidth: 1 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  detailText: { fontSize: 14, fontWeight: '600' },
  linkText: { fontSize: 14, fontWeight: '600', textDecorationLine: 'underline' },

  inputSection: { marginTop: 16, padding: 12, borderRadius: 12, borderWidth: 1 },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 8 },
  textArea: { borderWidth: 1, borderRadius: 8, padding: 12, minHeight: 100, textAlignVertical: 'top' },
  linkInput: { borderWidth: 1, borderRadius: 8, padding: 12, height: 44 },

  filePickerBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderWidth: 2, borderRadius: 8, borderStyle: 'dashed' },
  filePickerText: { fontSize: 14, fontWeight: '600' },
  selectedFileInfo: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, padding: 8, backgroundColor: 'rgba(59, 130, 246, 0.1)', borderRadius: 6 },
  selectedFileName: { flex: 1, fontSize: 14, fontWeight: '600' },

  submitSection: { marginTop: 24, marginBottom: 16 },
  submitBtn: { padding: 16, borderRadius: 12, alignItems: 'center' },
  submitBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
