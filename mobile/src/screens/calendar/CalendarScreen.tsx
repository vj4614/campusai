import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, Alert, Modal, TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Calendar } from 'react-native-calendars';
import { Ionicons } from '@expo/vector-icons';
import { format, parseISO } from 'date-fns';
import { deadlinesApi } from '../../services/api';
import { useAppStore } from '../../store';
import { Colors, Spacing, Radius } from '../../theme';
import { DeadlineCard, SectionLabel, EmptyState } from '../../components/common';

export default function CalendarScreen() {
  const { subjects } = useAppStore();
  const [deadlines, setDeadlines] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState({ label: '', due_date: format(new Date(), 'yyyy-MM-dd'), subject_code: '' });
  const [saving, setSaving] = useState(false);

  const colorMap: Record<string, string> = {};
  subjects.forEach((s) => { colorMap[s.code] = s.color; });

  const load = useCallback(async () => {
    try {
      const { data } = await deadlinesApi.list({});
      setDeadlines(data.deadlines || []);
    } catch (e) { console.warn(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, []);

  // Build markedDates for calendar
  const markedDates: any = {};
  deadlines.forEach((dl) => {
    const key = dl.due_date;
    const color = dl.subject_code ? (colorMap[dl.subject_code] || Colors.accent) : Colors.accent;
    if (!markedDates[key]) {
      markedDates[key] = { dots: [], marked: true };
    }
    markedDates[key].dots.push({ key: dl.id, color: dl.is_completed ? Colors.textMuted : color });
  });
  // Mark selected date
  markedDates[selected] = {
    ...(markedDates[selected] || {}),
    selected: true,
    selectedColor: Colors.accent + '30',
    selectedTextColor: Colors.accent,
  };

  const selectedDeadlines = deadlines.filter((dl) => dl.due_date === selected);
  const upcomingAll = deadlines.filter((dl) => !dl.is_completed && dl.due_date >= format(new Date(), 'yyyy-MM-dd'));

  const toggleComplete = async (dl: any) => {
    try {
      await deadlinesApi.update(dl.id, { is_completed: !dl.is_completed });
      setDeadlines((prev) => prev.map((d) => d.id === dl.id ? { ...d, is_completed: !d.is_completed } : d));
    } catch {}
  };

  const deleteDeadline = (dl: any) => {
    Alert.alert('Delete deadline', `Delete "${dl.label}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          await deadlinesApi.delete(dl.id);
          setDeadlines((prev) => prev.filter((d) => d.id !== dl.id));
        },
      },
    ]);
  };

  const addDeadline = async () => {
    if (!addForm.label.trim() || !addForm.due_date) {
      Alert.alert('Missing fields', 'Please enter a label and date.'); return;
    }
    setSaving(true);
    try {
      const { data } = await deadlinesApi.create({
        label: addForm.label.trim(),
        due_date: addForm.due_date,
        subject_code: addForm.subject_code || null,
      });
      setDeadlines((prev) => [...prev, data]);
      setShowAddModal(false);
      setAddForm({ label: '', due_date: format(new Date(), 'yyyy-MM-dd'), subject_code: '' });
    } catch (err: any) {
      Alert.alert('Failed', err?.response?.data?.detail || 'Could not save deadline.');
    } finally { setSaving(false); }
  };

  if (loading) {
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.center}><ActivityIndicator color={Colors.accent} size="large" /></View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.safe}>
      {/* Header */}
      <View style={s.header}>
        <Text style={s.title}>Calendar</Text>
        <TouchableOpacity style={s.addBtn} onPress={() => setShowAddModal(true)}>
          <Ionicons name="add" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Calendar */}
        <Calendar
          current={selected}
          onDayPress={(day: any) => setSelected(day.dateString)}
          markingType="multi-dot"
          markedDates={markedDates}
          theme={{
            backgroundColor: Colors.bg,
            calendarBackground: Colors.bgCard,
            textSectionTitleColor: Colors.textMuted,
            selectedDayBackgroundColor: Colors.accent,
            selectedDayTextColor: '#fff',
            todayTextColor: Colors.accent,
            dayTextColor: Colors.textPrimary,
            textDisabledColor: Colors.textMuted,
            dotColor: Colors.accent,
            selectedDotColor: '#fff',
            arrowColor: Colors.accent,
            monthTextColor: Colors.textPrimary,
            textMonthFontWeight: '700',
            textDayFontSize: 14,
            textMonthFontSize: 16,
            textDayHeaderFontSize: 12,
          }}
          style={s.calendar}
        />

        <View style={s.scrollContent}>
          {/* Selected day deadlines */}
          <SectionLabel
            text={selected === format(new Date(), 'yyyy-MM-dd') ? "Today's deadlines" : `${format(parseISO(selected), 'dd MMM yyyy')}`}
            right={
              <TouchableOpacity onPress={() => { setAddForm((f) => ({ ...f, due_date: selected })); setShowAddModal(true); }}>
                <Text style={s.addLink}>+ Add</Text>
              </TouchableOpacity>
            }
          />
          {selectedDeadlines.length === 0 ? (
            <View style={s.noneRow}>
              <Ionicons name="calendar-outline" size={16} color={Colors.textMuted} />
              <Text style={s.noneText}>No deadlines on this day</Text>
            </View>
          ) : (
            selectedDeadlines.map((dl) => (
              <TouchableOpacity key={dl.id} onLongPress={() => deleteDeadline(dl)} delayLongPress={500}>
                <DeadlineCard
                  deadline={dl}
                  subjectColor={dl.subject_code ? colorMap[dl.subject_code] : undefined}
                  onPress={() => toggleComplete(dl)}
                />
              </TouchableOpacity>
            ))
          )}

          {/* All upcoming */}
          <SectionLabel text={`All upcoming (${upcomingAll.length})`} />
          {upcomingAll.length === 0 ? (
            <EmptyState icon="checkmark-done-outline" title="All done!" subtitle="No upcoming deadlines. Great work." />
          ) : (
            upcomingAll.map((dl) => (
              <TouchableOpacity key={dl.id} onLongPress={() => deleteDeadline(dl)} delayLongPress={500}>
                <DeadlineCard
                  deadline={dl}
                  subjectColor={dl.subject_code ? colorMap[dl.subject_code] : undefined}
                  onPress={() => { setSelected(dl.due_date); toggleComplete(dl); }}
                />
              </TouchableOpacity>
            ))
          )}

          <View style={{ height: 32 }} />
        </View>
      </ScrollView>

      {/* Add deadline modal */}
      <Modal visible={showAddModal} transparent animationType="slide">
        <TouchableOpacity style={s.overlay} activeOpacity={1} onPress={() => setShowAddModal(false)}>
          <View style={s.sheet}>
            <Text style={s.sheetTitle}>Add deadline</Text>

            <Text style={s.fieldLabel}>Label *</Text>
            <TextInput
              style={s.input}
              value={addForm.label}
              onChangeText={(v) => setAddForm((f) => ({ ...f, label: v }))}
              placeholder="e.g. Assignment 3 submission"
              placeholderTextColor={Colors.textMuted}
              autoFocus
            />

            <Text style={s.fieldLabel}>Due date (YYYY-MM-DD) *</Text>
            <TextInput
              style={s.input}
              value={addForm.due_date}
              onChangeText={(v) => setAddForm((f) => ({ ...f, due_date: v }))}
              placeholder="2025-03-20"
              placeholderTextColor={Colors.textMuted}
              keyboardType="numbers-and-punctuation"
            />

            <Text style={s.fieldLabel}>Subject code (optional)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: Spacing.md }}>
              {subjects.map((sub) => (
                <TouchableOpacity
                  key={sub.id}
                  style={[s.subChip, addForm.subject_code === sub.code && { backgroundColor: sub.color + '25', borderColor: sub.color }]}
                  onPress={() => setAddForm((f) => ({ ...f, subject_code: f.subject_code === sub.code ? '' : sub.code }))}
                >
                  <Text style={[s.subChipText, addForm.subject_code === sub.code && { color: sub.color }]}>{sub.short_name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TouchableOpacity style={[s.saveBtn, saving && { opacity: 0.6 }]} onPress={addDeadline} disabled={saving}>
              {saving ? <ActivityIndicator color="#fff" size="small" /> : <Text style={s.saveBtnText}>Save deadline</Text>}
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl, paddingTop: Spacing.lg, paddingBottom: Spacing.md,
  },
  title: { fontSize: 26, fontWeight: '800', color: Colors.textPrimary },
  addBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.accent, justifyContent: 'center', alignItems: 'center' },
  calendar: { borderRadius: Radius.lg, marginHorizontal: Spacing.xl, overflow: 'hidden', borderWidth: 1, borderColor: Colors.border },
  scrollContent: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.sm },
  noneRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: Spacing.md },
  noneText: { fontSize: 13, color: Colors.textMuted },
  addLink: { fontSize: 12, color: Colors.accent, fontWeight: '600' },
  overlay: { flex: 1, backgroundColor: '#00000080', justifyContent: 'flex-end' },
  sheet: { backgroundColor: Colors.bgCard, borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl, padding: Spacing.xl },
  sheetTitle: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary, marginBottom: Spacing.lg },
  fieldLabel: { fontSize: 11, fontWeight: '600', color: Colors.textMuted, marginBottom: 6, letterSpacing: 0.3 },
  input: { backgroundColor: Colors.bgInput, borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border, padding: Spacing.md, color: Colors.textPrimary, fontSize: 14, marginBottom: Spacing.md },
  subChip: { borderRadius: Radius.full, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 12, paddingVertical: 6, marginRight: 8 },
  subChipText: { fontSize: 12, fontWeight: '600', color: Colors.textMuted },
  saveBtn: { backgroundColor: Colors.accent, borderRadius: Radius.md, height: 50, justifyContent: 'center', alignItems: 'center', marginTop: Spacing.sm },
  saveBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
