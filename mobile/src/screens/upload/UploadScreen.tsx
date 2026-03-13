import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, Alert, TextInput, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { filesApi } from '../../services/api';
import { useAppStore } from '../../store';
import { Colors, Spacing, Radius, FILE_TYPE_META } from '../../theme';
import { SubjectChip, FileTypeBadge } from '../../components/common';

type Stage = 'idle' | 'uploading' | 'result' | 'done';

export default function UploadScreen() {
  const { subjects } = useAppStore();
  const [stage, setStage] = useState<Stage>('idle');
  const [result, setResult] = useState<any>(null);
  const [overrideSubject, setOverrideSubject] = useState<string | null>(null);
  const [showSubjectPicker, setShowSubjectPicker] = useState(false);

  const colorMap: Record<string, string> = {};
  subjects.forEach((s) => { colorMap[s.code] = s.color; });

  const upload = useCallback(async (uri: string, name: string, mime: string) => {
    setStage('uploading');
    setResult(null);
    try {
      const formData = new FormData();
      formData.append('file', { uri, type: mime, name } as any);
      const { data } = await filesApi.upload(formData);
      setResult(data);
      setOverrideSubject(data.classification.subject_code !== 'UNKNOWN' ? data.classification.subject_code : null);
      setStage('result');
    } catch (err: any) {
      setStage('idle');
      Alert.alert('Upload failed', err?.response?.data?.detail || 'Something went wrong. Please try again.');
    }
  }, []);

  const pickFile = async () => {
    const res = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'image/*', 'text/plain', 'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
      copyToCacheDirectory: true,
    });
    if (!res.canceled && res.assets[0]) {
      const a = res.assets[0];
      await upload(a.uri, a.name, a.mimeType || 'application/octet-stream');
    }
  };

  const pickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { Alert.alert('Permission needed', 'Allow photo library access.'); return; }
    const res = await ImagePicker.launchImageLibraryAsync({ quality: 0.85 });
    if (!res.canceled && res.assets[0]) {
      const a = res.assets[0];
      await upload(a.uri, `image_${Date.now()}.jpg`, 'image/jpeg');
    }
  };

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) { Alert.alert('Permission needed', 'Allow camera access.'); return; }
    const res = await ImagePicker.launchCameraAsync({ quality: 0.85 });
    if (!res.canceled && res.assets[0]) {
      const a = res.assets[0];
      await upload(a.uri, `photo_${Date.now()}.jpg`, 'image/jpeg');
    }
  };

  const confirmFile = async () => {
    if (!result) return;
    // If user changed subject, re-assign it
    if (overrideSubject && overrideSubject !== result.classification.subject_code) {
      try {
        await filesApi.assign(result.file.id, overrideSubject);
      } catch {}
    }
    setStage('done');
  };

  const reset = () => { setStage('idle'); setResult(null); setOverrideSubject(null); };

  // ── DONE STATE ────────────────────────────────────────────────
  if (stage === 'done') {
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.center}>
          <View style={s.successCircle}>
            <Ionicons name="checkmark-circle" size={56} color={Colors.success} />
          </View>
          <Text style={s.successTitle}>File organised!</Text>
          <Text style={s.successSub}>
            Saved to{' '}
            <Text style={{ color: Colors.accent, fontWeight: '700' }}>
              {overrideSubject || result?.classification?.subject_code || 'UNKNOWN'}
            </Text>
            {result?.deadlines_created > 0
              ? ` · ${result.deadlines_created} deadline${result.deadlines_created > 1 ? 's' : ''} added to calendar`
              : ''}
          </Text>
          <TouchableOpacity style={s.uploadAnotherBtn} onPress={reset}>
            <Ionicons name="add-circle-outline" size={18} color="#fff" />
            <Text style={s.uploadAnotherText}>Upload another</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── RESULT STATE ──────────────────────────────────────────────
  if (stage === 'result' && result) {
    const { classification, file, deadlines_created } = result;
    const subColor = overrideSubject ? colorMap[overrideSubject] : colorMap[classification.subject_code];
    const confidence = Math.round(classification.confidence * 100);

    return (
      <SafeAreaView style={s.safe}>
        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          {/* AI result header */}
          <View style={s.resultHeader}>
            <View style={s.aiIcon}>
              <Ionicons name="sparkles" size={22} color={Colors.accent} />
            </View>
            <Text style={s.resultTitle}>AI Classification</Text>
            <View style={[s.confBadge, { backgroundColor: confidence >= 70 ? Colors.successLight : Colors.warningLight }]}>
              <Text style={[s.confText, { color: confidence >= 70 ? Colors.success : Colors.warning }]}>
                {confidence}% confident
              </Text>
            </View>
          </View>

          {/* File name */}
          <View style={s.fileNameCard}>
            <Ionicons
              name={file.mime_type?.startsWith('image') ? 'image-outline' : 'document-outline'}
              size={18} color={Colors.textMuted}
            />
            <Text style={s.fileNameText} numberOfLines={1}>{file.display_name}</Text>
          </View>

          {/* Classification result */}
          <View style={s.classCard}>
            <Row label="Subject">
              <TouchableOpacity
                style={[s.subjectRow, { backgroundColor: (subColor || Colors.accent) + '18', borderColor: (subColor || Colors.accent) + '40' }]}
                onPress={() => setShowSubjectPicker(true)}
              >
                <SubjectChip
                  code={overrideSubject || classification.subject_code}
                  color={subColor}
                />
                <Ionicons name="chevron-down" size={14} color={Colors.textMuted} />
              </TouchableOpacity>
            </Row>

            <Row label="Type">
              <FileTypeBadge type={classification.file_type} />
            </Row>

            {classification.summary ? (
              <Row label="Summary">
                <Text style={s.summaryText}>{classification.summary}</Text>
              </Row>
            ) : null}

            {classification.deadlines?.length > 0 ? (
              <Row label="Deadlines detected">
                <View>
                  {classification.deadlines.map((dl: any, i: number) => (
                    <View key={i} style={s.dlRow}>
                      <Ionicons name="calendar-outline" size={13} color={Colors.warning} />
                      <Text style={s.dlText}>{dl.label} · {dl.date}</Text>
                    </View>
                  ))}
                </View>
              </Row>
            ) : null}
          </View>

          {/* Confidence warning */}
          {confidence < 60 && (
            <View style={s.warnCard}>
              <Ionicons name="alert-circle-outline" size={16} color={Colors.warning} />
              <Text style={s.warnText}>Low confidence — please verify the subject above is correct.</Text>
            </View>
          )}

          {/* Actions */}
          <TouchableOpacity style={s.confirmBtn} onPress={confirmFile} activeOpacity={0.85}>
            <Ionicons name="checkmark-circle" size={20} color="#fff" />
            <Text style={s.confirmText}>Confirm & save</Text>
          </TouchableOpacity>

          <TouchableOpacity style={s.cancelBtn} onPress={reset}>
            <Text style={s.cancelText}>Discard and upload different file</Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Subject picker modal */}
        <Modal visible={showSubjectPicker} transparent animationType="slide">
          <TouchableOpacity style={s.modalOverlay} activeOpacity={1} onPress={() => setShowSubjectPicker(false)}>
            <View style={s.modalSheet}>
              <Text style={s.modalTitle}>Select subject</Text>
              <ScrollView>
                <TouchableOpacity
                  style={s.modalItem}
                  onPress={() => { setOverrideSubject('UNKNOWN'); setShowSubjectPicker(false); }}
                >
                  <Text style={s.modalItemText}>Unknown / Unclassified</Text>
                </TouchableOpacity>
                {subjects.map((sub) => (
                  <TouchableOpacity
                    key={sub.id}
                    style={[s.modalItem, overrideSubject === sub.code && s.modalItemActive]}
                    onPress={() => { setOverrideSubject(sub.code); setShowSubjectPicker(false); }}
                  >
                    <View style={[s.modalDot, { backgroundColor: sub.color }]} />
                    <Text style={s.modalItemText}>{sub.name}</Text>
                    {overrideSubject === sub.code && <Ionicons name="checkmark" size={16} color={Colors.accent} />}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </TouchableOpacity>
        </Modal>
      </SafeAreaView>
    );
  }

  // ── UPLOADING STATE ───────────────────────────────────────────
  if (stage === 'uploading') {
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.center}>
          <View style={s.uploadingIcon}>
            <ActivityIndicator size="large" color={Colors.accent} />
          </View>
          <Text style={s.uploadingTitle}>Analysing with AI…</Text>
          <Text style={s.uploadingSub}>Extracting text and classifying your file</Text>
        </View>
      </SafeAreaView>
    );
  }

  // ── IDLE STATE ────────────────────────────────────────────────
  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <Text style={s.pageTitle}>Upload a file</Text>
        <Text style={s.pageSub}>AI will detect the subject, type, and any deadlines automatically.</Text>

        {/* Upload options */}
        <View style={s.optionsGrid}>
          <UploadOption icon="document-text-outline" label="PDF / Document" onPress={pickFile} color={Colors.accent} />
          <UploadOption icon="image-outline" label="From Gallery" onPress={pickImage} color={Colors.accent2} />
          <UploadOption icon="camera-outline" label="Take Photo" onPress={takePhoto} color={Colors.accent3} />
        </View>

        {/* What AI does */}
        <View style={s.infoCard}>
          <Text style={s.infoTitle}>What happens when you upload</Text>
          {[
            { icon: 'scan-outline', text: 'Text is extracted from PDF or image' },
            { icon: 'sparkles-outline', text: 'Claude AI detects the subject' },
            { icon: 'folder-open-outline', text: 'File is placed in the right folder' },
            { icon: 'calendar-outline', text: 'Deadlines are added to your calendar' },
          ].map((item, i) => (
            <View key={i} style={s.infoRow}>
              <View style={s.infoIconWrap}>
                <Ionicons name={item.icon as any} size={15} color={Colors.accent} />
              </View>
              <Text style={s.infoText}>{item.text}</Text>
            </View>
          ))}
        </View>

        {/* Supported formats */}
        <View style={s.formatsRow}>
          {['PDF', 'JPG', 'PNG', 'DOCX', 'TXT'].map((f) => (
            <View key={f} style={s.formatBadge}>
              <Text style={s.formatText}>{f}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function UploadOption({ icon, label, onPress, color }: any) {
  return (
    <TouchableOpacity style={[s.option, { borderColor: color + '30', backgroundColor: color + '0e' }]} onPress={onPress} activeOpacity={0.75}>
      <View style={[s.optionIcon, { backgroundColor: color + '20' }]}>
        <Ionicons name={icon} size={26} color={color} />
      </View>
      <Text style={s.optionLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={s.classRow}>
      <Text style={s.classLabel}>{label}</Text>
      <View style={{ flex: 1, alignItems: 'flex-end' }}>{children}</View>
    </View>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  scroll: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.xxl },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: Spacing.xxl },

  pageTitle: { fontSize: 26, fontWeight: '800', color: Colors.textPrimary, letterSpacing: -0.5 },
  pageSub: { fontSize: 14, color: Colors.textMuted, marginTop: 6, marginBottom: Spacing.xl, lineHeight: 22 },

  optionsGrid: { flexDirection: 'row', gap: 10, marginBottom: Spacing.xl },
  option: {
    flex: 1, borderRadius: Radius.lg, borderWidth: 1,
    padding: Spacing.md, alignItems: 'center', gap: 10,
  },
  optionIcon: { width: 52, height: 52, borderRadius: Radius.md, justifyContent: 'center', alignItems: 'center' },
  optionLabel: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary, textAlign: 'center' },

  infoCard: {
    backgroundColor: Colors.bgCard, borderRadius: Radius.lg,
    borderWidth: 1, borderColor: Colors.border, padding: Spacing.lg, marginBottom: Spacing.lg,
  },
  infoTitle: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary, marginBottom: Spacing.md },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  infoIconWrap: { width: 28, height: 28, borderRadius: 8, backgroundColor: Colors.accentLight, justifyContent: 'center', alignItems: 'center' },
  infoText: { fontSize: 13, color: Colors.textMuted, flex: 1 },

  formatsRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  formatBadge: { backgroundColor: Colors.bgCard, borderRadius: 6, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 10, paddingVertical: 5 },
  formatText: { fontSize: 11, fontWeight: '600', color: Colors.textMuted },

  // uploading
  uploadingIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: Colors.accentLight, justifyContent: 'center', alignItems: 'center', marginBottom: Spacing.xl },
  uploadingTitle: { fontSize: 20, fontWeight: '700', color: Colors.textPrimary, marginBottom: 8 },
  uploadingSub: { fontSize: 14, color: Colors.textMuted, textAlign: 'center' },

  // result
  resultHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: Spacing.lg },
  aiIcon: { width: 38, height: 38, borderRadius: Radius.sm, backgroundColor: Colors.accentLight, justifyContent: 'center', alignItems: 'center' },
  resultTitle: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary, flex: 1 },
  confBadge: { borderRadius: Radius.sm, paddingHorizontal: 10, paddingVertical: 4 },
  confText: { fontSize: 12, fontWeight: '700' },

  fileNameCard: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: Colors.bgCard, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.border,
    padding: Spacing.md, marginBottom: Spacing.md,
  },
  fileNameText: { fontSize: 14, color: Colors.textPrimary, flex: 1 },

  classCard: {
    backgroundColor: Colors.bgCard, borderRadius: Radius.lg,
    borderWidth: 1, borderColor: Colors.border,
    padding: Spacing.lg, marginBottom: Spacing.md,
  },
  classRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  classLabel: { fontSize: 13, color: Colors.textMuted, fontWeight: '500' },

  subjectRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    borderRadius: Radius.sm, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 6,
  },
  summaryText: { fontSize: 13, color: Colors.textSecondary, textAlign: 'right', flex: 1, flexWrap: 'wrap' },

  dlRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  dlText: { fontSize: 12, color: Colors.warning },

  warnCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: Colors.warningLight, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.warning + '30',
    padding: Spacing.md, marginBottom: Spacing.md,
  },
  warnText: { fontSize: 13, color: Colors.warning, flex: 1 },

  confirmBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: Colors.accent, borderRadius: Radius.md, height: 54,
    marginBottom: Spacing.md,
  },
  confirmText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  cancelBtn: { alignItems: 'center', paddingVertical: 12 },
  cancelText: { fontSize: 14, color: Colors.textMuted },

  // done
  successCircle: { width: 96, height: 96, borderRadius: 48, backgroundColor: Colors.successLight, justifyContent: 'center', alignItems: 'center', marginBottom: Spacing.xl },
  successTitle: { fontSize: 24, fontWeight: '800', color: Colors.textPrimary, marginBottom: 8 },
  successSub: { fontSize: 14, color: Colors.textMuted, textAlign: 'center', lineHeight: 22, marginBottom: Spacing.xl },
  uploadAnotherBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Colors.accent, borderRadius: Radius.md, paddingHorizontal: Spacing.xxl, paddingVertical: 14 },
  uploadAnotherText: { color: '#fff', fontSize: 15, fontWeight: '700' },

  // modal
  modalOverlay: { flex: 1, backgroundColor: '#00000080', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: Colors.bgCard, borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl, padding: Spacing.xl, maxHeight: '70%' },
  modalTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, marginBottom: Spacing.lg },
  modalItem: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: Spacing.md, borderRadius: Radius.md },
  modalItemActive: { backgroundColor: Colors.accentLight },
  modalDot: { width: 10, height: 10, borderRadius: 5 },
  modalItemText: { flex: 1, fontSize: 14, color: Colors.textPrimary },
});
