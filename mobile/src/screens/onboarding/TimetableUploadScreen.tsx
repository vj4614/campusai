import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert, Image, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { subjectsApi } from '../../services/api';
import { Colors, Spacing, Radius } from '../../theme';

export default function TimetableUploadScreen({ navigation }: any) {
  const [file, setFile] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [semester, setSemester] = useState(1);

  const pickDocument = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'image/*'],
      copyToCacheDirectory: true,
    });
    if (!result.canceled && result.assets[0]) {
      setFile(result.assets[0]);
    }
  };

  const pickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { Alert.alert('Permission needed', 'Please allow photo access.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setFile({ name: 'timetable.jpg', uri: asset.uri, mimeType: 'image/jpeg', size: asset.fileSize });
    }
  };

  const handleParse = async () => {
    if (!file) { Alert.alert('No file', 'Please select your timetable first.'); return; }
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', { uri: file.uri, type: file.mimeType || 'application/pdf', name: file.name } as any);
      formData.append('semester', String(semester));
      const { data } = await subjectsApi.parseTimetable(formData);
      if (!data.subjects || data.subjects.length === 0) {
        Alert.alert('No subjects found', 'AI could not extract subjects. Try a clearer image or manually add them.');
        return;
      }
      navigation.navigate('SubjectConfirm', { subjects: data.subjects, semester });
    } catch (err: any) {
      Alert.alert('Parse failed', err?.response?.data?.detail || 'Could not process file. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const skipToManual = () => {
    navigation.navigate('SubjectConfirm', { subjects: [], semester, manual: true });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <Ionicons name="calendar-outline" size={32} color={Colors.accent} />
          </View>
          <Text style={styles.title}>Upload your timetable</Text>
          <Text style={styles.sub}>
            We'll extract your subjects automatically.{'\n'}This only takes a moment.
          </Text>
        </View>

        {/* Semester selector */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>CURRENT SEMESTER</Text>
          <View style={styles.semesterRow}>
            {[1,2,3,4,5,6,7,8].map((s) => (
              <TouchableOpacity
                key={s}
                style={[styles.semBtn, semester === s && styles.semBtnActive]}
                onPress={() => setSemester(s)}
              >
                <Text style={[styles.semBtnText, semester === s && styles.semBtnTextActive]}>{s}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Upload area */}
        {file ? (
          <View style={styles.fileCard}>
            <View style={styles.fileIconWrap}>
              <Ionicons
                name={file.mimeType?.startsWith('image') ? 'image-outline' : 'document-outline'}
                size={28} color={Colors.accent}
              />
            </View>
            <View style={styles.fileMeta}>
              <Text style={styles.fileName} numberOfLines={1}>{file.name}</Text>
              <Text style={styles.fileSize}>
                {file.size ? `${(file.size / 1024).toFixed(0)} KB` : 'Ready to process'}
              </Text>
            </View>
            <TouchableOpacity onPress={() => setFile(null)} style={styles.removeBtn}>
              <Ionicons name="close-circle" size={22} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.uploadArea}>
            <Ionicons name="cloud-upload-outline" size={40} color={Colors.textMuted} />
            <Text style={styles.uploadText}>Upload timetable</Text>
            <Text style={styles.uploadSub}>PDF or image (JPG, PNG)</Text>
            <View style={styles.uploadBtns}>
              <TouchableOpacity style={styles.uploadBtn} onPress={pickDocument}>
                <Ionicons name="document-outline" size={18} color={Colors.textSecondary} />
                <Text style={styles.uploadBtnText}>PDF / File</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.uploadBtn} onPress={pickImage}>
                <Ionicons name="image-outline" size={18} color={Colors.textSecondary} />
                <Text style={styles.uploadBtnText}>Photo</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* How it works */}
        <View style={styles.howWrap}>
          {[
            { icon: 'scan-outline', text: 'AI reads your timetable' },
            { icon: 'folder-open-outline', text: 'Subjects extracted automatically' },
            { icon: 'checkmark-circle-outline', text: 'You confirm and can edit' },
          ].map((item, i) => (
            <View key={i} style={styles.howItem}>
              <View style={styles.howIcon}>
                <Ionicons name={item.icon as any} size={16} color={Colors.accent} />
              </View>
              <Text style={styles.howText}>{item.text}</Text>
            </View>
          ))}
        </View>

        {/* Actions */}
        <TouchableOpacity
          style={[styles.btn, (loading || !file) && styles.btnDisabled]}
          onPress={handleParse}
          disabled={loading || !file}
          activeOpacity={0.85}
        >
          {loading ? (
            <>
              <ActivityIndicator color="#fff" size="small" />
              <Text style={styles.btnText}>AI is reading your timetable…</Text>
            </>
          ) : (
            <>
              <Ionicons name="sparkles-outline" size={18} color="#fff" />
              <Text style={styles.btnText}>Extract subjects</Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.skipBtn} onPress={skipToManual}>
          <Text style={styles.skipText}>Skip — I'll add subjects manually</Text>
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  scroll: { flexGrow: 1, paddingHorizontal: Spacing.xl, paddingVertical: Spacing.xxl },

  header: { alignItems: 'center', marginBottom: Spacing.xxl },
  headerIcon: {
    width: 72, height: 72, borderRadius: Radius.xl,
    backgroundColor: Colors.accentLight, borderWidth: 1, borderColor: Colors.accentBorder,
    justifyContent: 'center', alignItems: 'center', marginBottom: Spacing.lg,
  },
  title: { fontSize: 26, fontWeight: '800', color: Colors.textPrimary, textAlign: 'center' },
  sub: { fontSize: 14, color: Colors.textMuted, textAlign: 'center', marginTop: 8, lineHeight: 22 },

  section: { marginBottom: Spacing.xl },
  sectionLabel: { fontSize: 11, fontWeight: '600', color: Colors.textMuted, letterSpacing: 0.5, marginBottom: 10 },
  semesterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  semBtn: {
    width: 44, height: 44, borderRadius: Radius.md,
    backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: Colors.border,
    justifyContent: 'center', alignItems: 'center',
  },
  semBtnActive: { backgroundColor: Colors.accentLight, borderColor: Colors.accent },
  semBtnText: { fontSize: 14, fontWeight: '600', color: Colors.textMuted },
  semBtnTextActive: { color: Colors.accent },

  uploadArea: {
    borderWidth: 1.5, borderColor: Colors.border, borderStyle: 'dashed',
    borderRadius: Radius.xl, padding: Spacing.xxl,
    alignItems: 'center', marginBottom: Spacing.xl,
    backgroundColor: Colors.bgCard,
  },
  uploadText: { fontSize: 16, fontWeight: '600', color: Colors.textSecondary, marginTop: 12 },
  uploadSub: { fontSize: 13, color: Colors.textMuted, marginTop: 4, marginBottom: 20 },
  uploadBtns: { flexDirection: 'row', gap: 12 },
  uploadBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: Colors.bgCard2, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.border,
    paddingHorizontal: 16, paddingVertical: 10,
  },
  uploadBtnText: { fontSize: 14, color: Colors.textSecondary, fontWeight: '500' },

  fileCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.bgCard, borderRadius: Radius.lg,
    borderWidth: 1, borderColor: Colors.accentBorder,
    padding: Spacing.md, marginBottom: Spacing.xl,
  },
  fileIconWrap: {
    width: 44, height: 44, borderRadius: Radius.sm,
    backgroundColor: Colors.accentLight, justifyContent: 'center', alignItems: 'center', marginRight: 12,
  },
  fileMeta: { flex: 1 },
  fileName: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary },
  fileSize: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  removeBtn: { padding: 4 },

  howWrap: { marginBottom: Spacing.xl },
  howItem: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  howIcon: {
    width: 32, height: 32, borderRadius: Radius.sm,
    backgroundColor: Colors.accentLight, justifyContent: 'center', alignItems: 'center',
  },
  howText: { fontSize: 14, color: Colors.textSecondary },

  btn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: Colors.accent, borderRadius: Radius.md,
    height: 54, marginBottom: Spacing.md,
  },
  btnDisabled: { opacity: 0.5 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  skipBtn: { alignItems: 'center', paddingVertical: 12 },
  skipText: { fontSize: 14, color: Colors.textMuted },
});
