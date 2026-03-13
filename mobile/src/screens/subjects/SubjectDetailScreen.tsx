import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, RefreshControl, ActivityIndicator,
  Alert, Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { filesApi, deadlinesApi } from '../../services/api';
import { Colors, Spacing, Radius, FILE_TYPE_META } from '../../theme';
import { FileCard, DeadlineCard, EmptyState, SectionLabel } from '../../components/common';

const TABS = ['All', 'Notes', 'Assignments', 'Lab', 'Other'] as const;
type Tab = typeof TABS[number];

const TAB_TYPE_MAP: Record<Tab, string | null> = {
  All: null, Notes: 'notes', Assignments: 'assignment', Lab: 'lab', Other: 'other',
};

export default function SubjectDetailScreen({ navigation, route }: any) {
  const { subject } = route.params;
  const [tab, setTab] = useState<Tab>('All');
  const [files, setFiles] = useState<any[]>([]);
  const [deadlines, setDeadlines] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const fileType = TAB_TYPE_MAP[tab];
      const [fRes, dRes] = await Promise.all([
        filesApi.list({ subject_id: subject.id, ...(fileType ? { file_type: fileType } : {}) }),
        deadlinesApi.list({ subject_code: subject.code }),
      ]);
      setFiles(fRes.data || []);
      setDeadlines(dRes.data?.deadlines || []);
    } catch (e) { console.warn(e); }
    finally { setLoading(false); setRefreshing(false); }
  }, [tab, subject.id]);

  useEffect(() => { setLoading(true); load(); }, [tab]);

  const openFile = async (file: any) => {
    try {
      const { data } = await filesApi.downloadUrl(file.id);
      await Linking.openURL(data.url);
    } catch {
      Alert.alert('Error', 'Could not open file.');
    }
  };

  const toggleDeadline = async (dl: any) => {
    try {
      await deadlinesApi.update(dl.id, { is_completed: !dl.is_completed });
      setDeadlines((prev) => prev.map((d) => d.id === dl.id ? { ...d, is_completed: !d.is_completed } : d));
    } catch { Alert.alert('Error', 'Could not update deadline.'); }
  };

  const deleteFile = (file: any) => {
    Alert.alert('Delete file', `Delete "${file.display_name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          try {
            await filesApi.delete(file.id);
            setFiles((prev) => prev.filter((f) => f.id !== file.id));
          } catch { Alert.alert('Error', 'Delete failed.'); }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={s.safe}>
      {/* Header */}
      <View style={[s.header, { borderBottomColor: subject.color + '30' }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.textSecondary} />
        </TouchableOpacity>
        <View style={[s.subjectBadge, { backgroundColor: subject.color + '20' }]}>
          <Text style={[s.subjectCode, { color: subject.color }]}>{subject.short_name}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.subjectName} numberOfLines={1}>{subject.name}</Text>
          <Text style={s.subjectMeta}>{subject.code}{subject.credits ? ` · ${subject.credits} credits` : ''}</Text>
        </View>
      </View>

      {/* Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.tabBar} contentContainerStyle={s.tabContent}>
        {TABS.map((t) => (
          <TouchableOpacity
            key={t}
            style={[s.tab, tab === t && s.tabActive, tab === t && { borderColor: subject.color }]}
            onPress={() => setTab(t)}
          >
            <Text style={[s.tabText, tab === t && { color: subject.color }]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView
        contentContainerStyle={s.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={Colors.accent} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Deadlines (only on All tab) */}
        {tab === 'All' && deadlines.length > 0 && (
          <>
            <SectionLabel text="Deadlines" />
            {deadlines.map((dl) => (
              <DeadlineCard
                key={dl.id}
                deadline={dl}
                subjectColor={subject.color}
                onPress={() => toggleDeadline(dl)}
              />
            ))}
          </>
        )}

        {/* Files */}
        <SectionLabel text={tab === 'All' ? 'Files' : `${tab}`} />
        {loading ? (
          <View style={s.center}><ActivityIndicator color={Colors.accent} /></View>
        ) : files.length === 0 ? (
          <EmptyState
            icon="document-outline"
            title="No files here"
            subtitle={tab === 'All' ? 'Upload files for this subject using the + tab.' : `No ${tab.toLowerCase()} uploaded yet.`}
          />
        ) : (
          files.map((file) => (
            <TouchableOpacity
              key={file.id}
              onLongPress={() => deleteFile(file)}
              delayLongPress={500}
            >
              <FileCard
                file={file}
                subjectColor={subject.color}
                onPress={() => openFile(file)}
              />
            </TouchableOpacity>
          ))
        )}
        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.xl, paddingTop: Spacing.md, paddingBottom: Spacing.md,
    borderBottomWidth: 1, gap: 12,
  },
  backBtn: { width: 36, height: 36, justifyContent: 'center', alignItems: 'center' },
  subjectBadge: { width: 44, height: 44, borderRadius: Radius.sm, justifyContent: 'center', alignItems: 'center' },
  subjectCode: { fontSize: 14, fontWeight: '800' },
  subjectName: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary },
  subjectMeta: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  tabBar: { borderBottomWidth: 1, borderBottomColor: Colors.border },
  tabContent: { paddingHorizontal: Spacing.xl, paddingVertical: 10, gap: 8 },
  tab: {
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: Radius.full,
    borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.bgCard,
  },
  tabActive: { backgroundColor: Colors.bgCard2 },
  tabText: { fontSize: 13, fontWeight: '600', color: Colors.textMuted },
  scroll: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.sm },
  center: { paddingVertical: Spacing.xxl, alignItems: 'center' },
});
