// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ScrollView, Alert, TextInput } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Feather from 'react-native-vector-icons/Feather';
import DocumentPicker, { types as DocumentTypes } from 'react-native-document-picker';
import { getCtAssignmentByType, submitCtAssignment } from '../../services/apiCourseType';
import { useTheme } from '../../context/ThemeContext';

export default function MonthlyAssignmentScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation();
  const route = useRoute();
  const { courseTypeId } = route.params || {};

  const [assignment, setAssignment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [textAnswer, setTextAnswer] = useState('');
  const [externalLink, setExternalLink] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      if (!courseTypeId) return;
      try {
        const data = await getCtAssignmentByType(courseTypeId);
        if (data) {
          setAssignment(data);
        } else {
          Alert.alert('Xato', 'Vazifa topilmadi');
          navigation.goBack();
        }
      } catch (error) {
        console.error('Error loading assignment:', error);
        Alert.alert('Xato', 'Vazifa yuklanishida xatolik');
        navigation.goBack();
      } finally {
        setLoading(false);
      }
    })();
  }, [courseTypeId]);

  const pickFile = async () => {
    try {
      const res = await DocumentPicker.pickSingle({
        type: [DocumentTypes.allFiles],
        copyTo: 'cachesDirectory',
      });
      setAttachment({
        uri: res.fileCopyUri || res.uri,
        name: res.name,
        mimeType: res.type,
        size: res.size,
      });
    } catch (error) {
      if (DocumentPicker.isCancel(error)) return;
      console.error('Error picking file:', error);
      Alert.alert('Xato', 'Fayl tanlashda xatolik');
    }
  };

  const handleSubmit = async () => {
    if (!textAnswer.trim() && !externalLink.trim() && !attachment) {
      Alert.alert('Xato', 'Kamida bitta javob berish kerak');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('assignment_id', assignment.id);
      if (textAnswer.trim()) formData.append('text_answer', textAnswer);
      if (externalLink.trim()) formData.append('external_link', externalLink);
      if (attachment) {
        formData.append('attachment', {
          uri: attachment.uri,
          type: attachment.mimeType || 'application/octet-stream',
          name: attachment.name,
        });
      }

      await submitCtAssignment(formData);

      Alert.alert(
        'Muvaffaqiyat!',
        'Vazifa muvaffaqiyatli topshirildi',
        [{
          text: 'OK',
          onPress: () => {
            navigation.goBack();
          }
        }]
      );
    } catch (error) {
      console.error('Error submitting assignment:', error);
      Alert.alert('Xato', 'Vazifa topshirishda xatolik');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <View style={styles.loadingContainer}>
          <Text style={{ color: theme.text }}>Yuklanmoqda...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!assignment) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <View style={styles.loadingContainer}>
          <Text style={{ color: theme.text }}>Vazifa topilmadi</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 16 }}>
        {/* Header */}
        <TouchableOpacity style={styles.backRow} onPress={() => navigation.goBack()}>
          <Feather name="arrow-left" size={18} color={theme.text} />
          <Text style={[styles.backText, { color: theme.text }]}>Orqaga</Text>
        </TouchableOpacity>

        <Text style={[styles.title, { color: theme.text }]}>{assignment.title}</Text>
        {assignment.description && (
          <Text style={[styles.desc, { color: theme.secondaryText }]}>{assignment.description}</Text>
        )}

        <View style={[styles.infoGrid, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
          <View style={styles.infoItem}>
            <Feather name="award" size={16} color={theme.primary} />
            <Text style={[styles.infoLabel, { color: theme.secondaryText }]}>Maksimal ball</Text>
            <Text style={[styles.infoValue, { color: theme.text }]}>{assignment.max_points || 100}</Text>
          </View>
          {assignment.due_days_after_completion && (
            <View style={styles.infoItem}>
              <Feather name="clock" size={16} color={theme.primary} />
              <Text style={[styles.infoLabel, { color: theme.secondaryText }]}>Muddat</Text>
              <Text style={[styles.infoValue, { color: theme.text }]}>{assignment.due_days_after_completion} kun</Text>
            </View>
          )}
          {assignment.due_at && (
            <View style={styles.infoItem}>
              <Feather name="calendar" size={16} color={theme.primary} />
              <Text style={[styles.infoLabel, { color: theme.secondaryText }]}>Topshirish sanasi</Text>
              <Text style={[styles.infoValue, { color: theme.text }]}>{new Date(assignment.due_at).toLocaleDateString('uz-UZ')}</Text>
            </View>
          )}
        </View>

        <Text style={[styles.sectionTitle, { color: theme.text }]}>Javob Berish</Text>

        {/* Text Answer */}
        <View style={[styles.inputBox, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
          <Text style={[styles.inputLabel, { color: theme.text }]}>Matn Javob</Text>
          <TextInput
            style={[styles.textInput, { color: theme.text, borderColor: theme.border }]}
            placeholder="Javobingizni yozing..."
            placeholderTextColor={theme.placeholderText}
            multiline
            numberOfLines={4}
            value={textAnswer}
            onChangeText={setTextAnswer}
          />
        </View>

        {/* External Link */}
        <View style={[styles.inputBox, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
          <Text style={[styles.inputLabel, { color: theme.text }]}>Tashqi Havola</Text>
          <TextInput
            style={[styles.textInput, { color: theme.text, borderColor: theme.border }]}
            placeholder="URL yozing..."
            placeholderTextColor={theme.placeholderText}
            value={externalLink}
            onChangeText={setExternalLink}
          />
        </View>

        {/* File Upload */}
        <TouchableOpacity
          style={[styles.uploadBox, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
          onPress={pickFile}
        >
          <Feather name="upload" size={20} color={theme.primary} />
          <Text style={[styles.uploadText, { color: theme.text }]}>
            {attachment ? attachment.name : 'Fayl tanlang'}
          </Text>
        </TouchableOpacity>

        {attachment && (
          <View style={[styles.fileInfo, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
            <Feather name="file" size={14} color={theme.primary} />
            <Text style={[styles.fileName, { color: theme.text }]}>{attachment.name}</Text>
            <TouchableOpacity onPress={() => setAttachment(null)}>
              <Feather name="x" size={16} color={theme.placeholderText} />
            </TouchableOpacity>
          </View>
        )}

        <TouchableOpacity
          style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
          disabled={submitting}
          onPress={handleSubmit}
        >
          <Text style={styles.submitBtnText}>
            {submitting ? 'Yuborilmoqda...' : 'Vazifani Topshirish'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  backText: { fontWeight: '800' },

  title: { fontWeight: '900', fontSize: 20, textAlign: 'center', marginBottom: 10 },
  desc: { textAlign: 'center', marginBottom: 16, lineHeight: 20 },

  infoGrid: { flexDirection: 'row', gap: 12, marginBottom: 16, borderWidth: 1, borderRadius: 12, padding: 12 },
  infoItem: { flex: 1, alignItems: 'center', gap: 4 },
  infoLabel: { fontSize: 11, fontWeight: '600', textAlign: 'center' },
  infoValue: { fontSize: 14, fontWeight: '900', textAlign: 'center' },

  sectionTitle: { fontWeight: '900', fontSize: 16, marginBottom: 12, marginTop: 16 },

  inputBox: { borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 12 },
  inputLabel: { fontWeight: '700', fontSize: 13, marginBottom: 8 },
  textInput: { borderWidth: 1, borderRadius: 8, padding: 10, minHeight: 100, textAlignVertical: 'top' },

  uploadBox: { borderWidth: 2, borderStyle: 'dashed', borderRadius: 10, padding: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  uploadText: { fontWeight: '600', fontSize: 14, marginTop: 8 },

  fileInfo: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 8, borderWidth: 1, marginBottom: 12 },
  fileName: { flex: 1, fontWeight: '600', fontSize: 13 },

  submitBtn: { backgroundColor: '#22c55e', paddingVertical: 14, borderRadius: 10, alignItems: 'center', marginTop: 20, marginBottom: 20 },
  submitBtnDisabled: { opacity: 0.5 },
  submitBtnText: { color: '#fff', fontWeight: '900', fontSize: 16 },
});
