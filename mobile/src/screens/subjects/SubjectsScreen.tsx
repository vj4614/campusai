import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, RefreshControl, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { subjectsApi } from '../../services/api';
import { useAppStore } from '../../store';
import { Colors, Spacing, Radius } from '../../theme';
import { ScreenHeader, EmptyState, SectionLabel } from '../../components/common';

export default function SubjectsScreen() {
  const navigation = useNavigation<any>();
  const { subjects, setSubjects } = useAppStore();
  const [loading, setLoading] = useState(subjects.length === 0);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await subjectsApi.list();
      setSubjects(data.subjects || []);
    } catch (e) { console.warn(e); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { if (subjects.length === 0) load(); }, []);

  if (loading) {
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.center}><ActivityIndicator color={Colors.accent} size="large" /></View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.safe}>
      <ScreenHeader title="Subjects" subtitle={`${subjects.length} this semester`} />
      <ScrollView
        contentContainerStyle={s.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={Colors.accent} />}
        showsVerticalScrollIndicator={false}
      >
        {subjects.length === 0 ? (
          <EmptyState
            icon="library-outline"
            title="No subjects yet"
            subtitle="Complete onboarding to add your semester subjects."
          />
        ) : (
          subjects.map((sub) => (
            <TouchableOpacity
              key={sub.id}
              style={[s.card, { borderLeftColor: sub.color, borderLeftWidth: 3 }]}
              onPress={() => navigation.navigate('SubjectDetail', { subject: sub })}
              activeOpacity={0.75}
            >
              {/* Color badge */}
              <View style={[s.badge, { backgroundColor: sub.color + '20' }]}>
                <Text style={[s.badgeText, { color: sub.color }]}>{sub.short_name}</Text>
              </View>

              {/* Info */}
              <View style={s.info}>
                <Text style={s.subjectName} numberOfLines={1}>{sub.name}</Text>
                <Text style={s.meta}>
                  {sub.code}{sub.credits ? ` · ${sub.credits} credits` : ''}
                  {sub.slot_info ? ` · ${sub.slot_info}` : ''}
                </Text>
              </View>

              {/* File count */}
              <View style={s.right}>
                <Text style={s.fileNum}>{sub.file_count}</Text>
                <Text style={s.fileLabel}>files</Text>
              </View>

              <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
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
  scroll: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.sm },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  card: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.bgCard, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.border,
    padding: Spacing.md, marginBottom: 10,
  },
  badge: {
    width: 46, height: 46, borderRadius: Radius.sm,
    justifyContent: 'center', alignItems: 'center', marginRight: 12,
  },
  badgeText: { fontSize: 13, fontWeight: '800' },
  info: { flex: 1 },
  subjectName: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary, marginBottom: 3 },
  meta: { fontSize: 12, color: Colors.textMuted },
  right: { alignItems: 'center', marginRight: 10 },
  fileNum: { fontSize: 18, fontWeight: '800', color: Colors.textPrimary },
  fileLabel: { fontSize: 10, color: Colors.textMuted },
});
