import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, TextInput, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { subjectsApi } from '../../services/api';
import { useAuthStore, useAppStore } from '../../store';
import { Colors, Spacing, Radius } from '../../theme';

const COLORS = [
  '#7c5cfc','#22d3ee','#22c55e','#f97316',
  '#f43f5e','#e879f9','#fbbf24','#3b82f6',
];

const EMPTY_SUBJECT = { code: '', name: '', short_name: '', color: COLORS[0], credits: null, slot_info: '' };

export default function SubjectConfirmScreen({ navigation, route }: any) {
  const { subjects: initial = [], semester = 1 } = route.params || {};
  const [subjects, setSubjects] = useState(initial.length > 0 ? initial : [{ ...EMPTY_SUBJECT }]);
  const [loading, setLoading] = useState(false);
  const { setUser, user } = useAuthStore();
  const { setSubjects: storeSubjects } = useAppStore();

  const updateSubject = (index: number, field: string, value: string) => {
    setSubjects((prev: any[]) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      // Auto-generate short_name from code
      if (field === 'code' && !updated[index].short_name_edited) {
        updated[index].short_name = value.slice(0, 4).toUpperCase();
      }
      return updated;
    });
  };

  const setColor = (index: number, color: string) => {
    setSubjects((prev: any[]) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], color };
      return updated;
    });
  };

  const addSubject = () => {
    const nextColor = COLORS[subjects.length % COLORS.length];
    setSubjects((prev: any[]) => [...prev, { ...EMPTY_SUBJECT, color: nextColor }]);
  };

  const removeSubject = (index: number) => {
    if (subjects.length === 1) { Alert.alert('Cannot remove', 'Add at least one subject.'); return; }
    setSubjects((prev: any[]) => prev.filter((_: any, i: number) => i !== index));
  };

  const validate = () => {
    for (let i = 0; i < subjects.length; i++) {
      const s = subjects[i];
      if (!s.name.trim()) return `Subject ${i + 1}: Name is required`;
      if (!s.code.trim()) return `Subject ${i + 1}: Code is required`;
    }
    return null;
  };

  const handleSave = async () => {
    const error = validate();
    if (error) { Alert.alert('Incomplete', error); return; }
    setLoading(true);
    try {
      const payload = subjects.map((s: any) => ({
        code: s.code.trim().toUpperCase(),
        name: s.name.trim(),
        short_name: (s.short_name || s.code).trim().toUpperCase().slice(0, 4),
        color: s.color || COLORS[0],
        credits: s.credits ? Number(s.credits) : null,
        slot_info: s.slot_info || null,
        semester,
      }));
      const { data } = await subjectsApi.bulkCreate(payload);
      storeSubjects(data.subjects || []);
      setUser({ ...user!, onboarding_complete: true });
    } catch (err: any) {
      Alert.alert('Failed to save', err?.response?.data?.detail || 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Confirm your subjects</Text>
          <Text style={styles.sub}>
            {initial.length > 0
              ? `AI found ${initial.length} subjects. Review and edit as needed.`
              : 'Add your subjects for this semester.'}
          </Text>
          <View style={styles.badge}>
            <Ionicons name="school-outline" size={14} color={Colors.accent} />
            <Text style={styles.badgeText}>Semester {semester}</Text>
          </View>
        </View>

        {/* Subject cards */}
        {subjects.map((subject: any, index: number) => (
          <View key={index} style={[styles.subjectCard, { borderLeftColor: subject.color, borderLeftWidth: 3 }]}>

            {/* Card header */}
            <View style={styles.cardHeader}>
              <View style={[styles.colorDot, { backgroundColor: subject.color }]} />
              <Text style={styles.cardNum}>Subject {index + 1}</Text>
              <TouchableOpacity onPress={() => removeSubject(index)} style={styles.removeBtn}>
                <Ionicons name="trash-outline" size={16} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>

            {/* Fields */}
            <View style={styles.row}>
              <View style={[styles.fieldWrap, { flex: 1 }]}>
                <Text style={styles.label}>Code *</Text>
                <TextInput
                  style={styles.input}
                  value={subject.code}
                  onChangeText={(v) => updateSubject(index, 'code', v)}
                  placeholder="CS301"
                  placeholderTextColor={Colors.textMuted}
                  autoCapitalize="characters"
                  maxLength={8}
                />
              </View>
              <View style={[styles.fieldWrap, { flex: 1 }]}>
                <Text style={styles.label}>Short name *</Text>
                <TextInput
                  style={styles.input}
                  value={subject.short_name}
                  onChangeText={(v) => updateSubject(index, 'short_name', v)}
                  placeholder="DSA"
                  placeholderTextColor={Colors.textMuted}
                  autoCapitalize="characters"
                  maxLength={4}
                />
              </View>
            </View>

            <View style={styles.fieldWrap}>
              <Text style={styles.label}>Subject name *</Text>
              <TextInput
                style={styles.input}
                value={subject.name}
                onChangeText={(v) => updateSubject(index, 'name', v)}
                placeholder="Data Structures and Algorithms"
                placeholderTextColor={Colors.textMuted}
              />
            </View>

            <View style={styles.row}>
              <View style={[styles.fieldWrap, { flex: 1 }]}>
                <Text style={styles.label}>Credits</Text>
                <TextInput
                  style={styles.input}
                  value={subject.credits?.toString() || ''}
                  onChangeText={(v) => updateSubject(index, 'credits', v)}
                  placeholder="4"
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="numeric"
                  maxLength={1}
                />
              </View>
              <View style={[styles.fieldWrap, { flex: 2 }]}>
                <Text style={styles.label}>Schedule</Text>
                <TextInput
                  style={styles.input}
                  value={subject.slot_info || ''}
                  onChangeText={(v) => updateSubject(index, 'slot_info', v)}
                  placeholder="MON 9AM, WED 11AM"
                  placeholderTextColor={Colors.textMuted}
                />
              </View>
            </View>

            {/* Color picker */}
            <View style={styles.colorPickerWrap}>
              <Text style={styles.label}>Colour</Text>
              <View style={styles.colorRow}>
                {COLORS.map((c) => (
                  <TouchableOpacity
                    key={c}
                    style={[
                      styles.colorBtn,
                      { backgroundColor: c },
                      subject.color === c && styles.colorBtnActive,
                    ]}
                    onPress={() => setColor(index, c)}
                  >
                    {subject.color === c && (
                      <Ionicons name="checkmark" size={12} color="#fff" />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
        ))}

        {/* Add subject */}
        <TouchableOpacity style={styles.addBtn} onPress={addSubject}>
          <Ionicons name="add-circle-outline" size={20} color={Colors.accent} />
          <Text style={styles.addBtnText}>Add another subject</Text>
        </TouchableOpacity>

        {/* Save */}
        <TouchableOpacity
          style={[styles.saveBtn, loading && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={loading}
          activeOpacity={0.85}
        >
          {loading ? (
            <>
              <ActivityIndicator color="#fff" size="small" />
              <Text style={styles.saveBtnText}>Saving…</Text>
            </>
          ) : (
            <>
              <Ionicons name="checkmark-circle" size={20} color="#fff" />
              <Text style={styles.saveBtnText}>Save & start organising</Text>
            </>
          )}
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  scroll: { flexGrow: 1, paddingHorizontal: Spacing.xl, paddingVertical: Spacing.xxl },

  header: { marginBottom: Spacing.xl },
  title: { fontSize: 24, fontWeight: '800', color: Colors.textPrimary, marginBottom: 6 },
  sub: { fontSize: 14, color: Colors.textMuted, lineHeight: 22, marginBottom: 12 },
  badge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: Colors.accentLight, borderWidth: 1, borderColor: Colors.accentBorder,
    borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 4, alignSelf: 'flex-start',
  },
  badgeText: { fontSize: 12, fontWeight: '600', color: Colors.accent },

  subjectCard: {
    backgroundColor: Colors.bgCard, borderRadius: Radius.lg,
    borderWidth: 1, borderColor: Colors.border,
    padding: Spacing.lg, marginBottom: Spacing.md,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.md },
  colorDot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  cardNum: { flex: 1, fontSize: 12, fontWeight: '600', color: Colors.textMuted, letterSpacing: 0.3 },
  removeBtn: { padding: 4 },

  row: { flexDirection: 'row', gap: 10 },
  fieldWrap: { marginBottom: Spacing.sm },
  label: { fontSize: 11, fontWeight: '600', color: Colors.textMuted, marginBottom: 6, letterSpacing: 0.3 },
  input: {
    backgroundColor: Colors.bgInput, borderRadius: Radius.sm,
    borderWidth: 1, borderColor: Colors.border,
    paddingHorizontal: 12, paddingVertical: 10,
    color: Colors.textPrimary, fontSize: 14,
  },

  colorPickerWrap: { marginTop: 4 },
  colorRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  colorBtn: {
    width: 28, height: 28, borderRadius: 14,
    justifyContent: 'center', alignItems: 'center',
  },
  colorBtnActive: { borderWidth: 2, borderColor: '#fff' },

  addBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    borderWidth: 1.5, borderColor: Colors.accentBorder, borderStyle: 'dashed',
    borderRadius: Radius.lg, paddingVertical: 14, marginBottom: Spacing.xl,
  },
  addBtnText: { fontSize: 14, color: Colors.accent, fontWeight: '600' },

  saveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: Colors.accent, borderRadius: Radius.md, height: 54,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
