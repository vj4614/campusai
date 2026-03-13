import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, RefreshControl, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { format } from 'date-fns';
import { profileApi } from '../../services/api';
import { useAuthStore, useAppStore } from '../../store';
import { Colors, Spacing, Radius } from '../../theme';
import { SectionLabel, FileCard, DeadlineCard, EmptyState } from '../../components/common';

export default function DashboardScreen() {
  const navigation = useNavigation<any>();
  const { user } = useAuthStore();
  const { subjects, recentFiles, upcomingDeadlines, totalFiles, reviewCount, setDashboardData } = useAppStore();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const { data } = await profileApi.stats();
      setDashboardData(data);
    } catch (e) { console.warn('Dashboard load failed', e); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { loadData(); }, []);

  const greeting = () => {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  };

  const colorMap: Record<string, string> = {};
  subjects.forEach((s) => { colorMap[s.code] = s.color; });

  if (loading) {
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.center}><ActivityIndicator color={Colors.accent} size="large" /></View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView
        contentContainerStyle={s.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); loadData(); }}
            tintColor={Colors.accent}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={s.header}>
          <View style={{ flex: 1 }}>
            <Text style={s.greeting}>{greeting()}</Text>
            <Text style={s.name}>{user?.full_name?.split(' ')[0] || 'Student'} 👋</Text>
            <Text style={s.date}>{format(new Date(), 'EEEE, dd MMMM yyyy')}</Text>
          </View>
          <TouchableOpacity
            style={s.iconBtn}
            onPress={() => navigation.navigate('Settings')}
          >
            <Ionicons name="person-circle-outline" size={24} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Stats row */}
        <View style={s.statsRow}>
          {[
            { num: subjects.length, label: 'Subjects', type: 'normal' },
            { num: totalFiles, label: 'Files', type: 'normal' },
            { num: upcomingDeadlines.length, label: 'Upcoming', type: upcomingDeadlines.length > 0 ? 'warn' : 'normal' },
            ...(reviewCount > 0 ? [{ num: reviewCount, label: 'Review', type: 'danger' }] : []),
          ].map((item, i) => (
            <View key={i} style={[
              s.statCard,
              item.type === 'warn' && s.statWarn,
              item.type === 'danger' && s.statDanger,
            ]}>
              <Text style={[
                s.statNum,
                item.type === 'warn' && s.statNumWarn,
                item.type === 'danger' && s.statNumDanger,
              ]}>{item.num}</Text>
              <Text style={s.statLabel}>{item.label}</Text>
            </View>
          ))}
        </View>

        {/* Upcoming deadlines */}
        <SectionLabel
          text="Upcoming deadlines"
          right={upcomingDeadlines.length > 0
            ? <TouchableOpacity onPress={() => navigation.navigate('Calendar')}><Text style={s.link}>See all</Text></TouchableOpacity>
            : undefined}
        />
        {upcomingDeadlines.length === 0 ? (
          <View style={s.allClear}>
            <Ionicons name="checkmark-circle-outline" size={16} color={Colors.success} />
            <Text style={s.allClearText}>No upcoming deadlines — you're all clear!</Text>
          </View>
        ) : (
          upcomingDeadlines.slice(0, 4).map((dl) => (
            <DeadlineCard
              key={dl.id} deadline={dl}
              subjectColor={dl.subject_code ? colorMap[dl.subject_code] : undefined}
              onPress={() => navigation.navigate('Calendar')}
            />
          ))
        )}

        {/* Subject pills */}
        {subjects.length > 0 && (
          <>
            <SectionLabel
              text="Your subjects"
              right={<TouchableOpacity onPress={() => navigation.navigate('Subjects')}><Text style={s.link}>See all</Text></TouchableOpacity>}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: Spacing.sm }}>
              {subjects.map((sub) => (
                <TouchableOpacity
                  key={sub.id}
                  style={[s.pill, { borderColor: sub.color + '50', backgroundColor: sub.color + '18' }]}
                  onPress={() =>
                    // Navigate into the Subjects tab → SubjectDetail screen
                    navigation.navigate('Subjects', {
                      screen: 'SubjectDetail',
                      params: { subject: sub },
                    })
                  }
                >
                  <View style={[s.dot, { backgroundColor: sub.color }]} />
                  <Text style={[s.pillCode, { color: sub.color }]}>{sub.short_name}</Text>
                  <Text style={s.pillCount}>{sub.file_count}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </>
        )}

        {/* Recent files */}
        <SectionLabel
          text="Recently uploaded"
          right={recentFiles.length > 0
            ? <TouchableOpacity onPress={() => navigation.navigate('Subjects')}><Text style={s.link}>Browse all</Text></TouchableOpacity>
            : undefined}
        />
        {recentFiles.length === 0 ? (
          <EmptyState
            icon="cloud-upload-outline"
            title="No files yet"
            subtitle="Tap the + tab to upload your first file."
            action={() => navigation.navigate('Upload')}
            actionLabel="Upload a file"
          />
        ) : (
          recentFiles.map((file) => (
            <FileCard
              key={file.id}
              file={file as any}
              subjectColor={file.subject_code ? colorMap[file.subject_code] : undefined}
            />
          ))
        )}

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  scroll: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.lg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  header: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: Spacing.xl },
  greeting: { fontSize: 13, color: Colors.textMuted, fontWeight: '500' },
  name: { fontSize: 28, fontWeight: '800', color: Colors.textPrimary, letterSpacing: -0.5, marginTop: 2 },
  date: { fontSize: 12, color: Colors.textMuted, marginTop: 4 },
  iconBtn: {
    width: 42, height: 42, borderRadius: Radius.md,
    backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: Colors.border,
    justifyContent: 'center', alignItems: 'center',
  },

  statsRow: { flexDirection: 'row', gap: 8, marginBottom: Spacing.md },
  statCard: {
    flex: 1, backgroundColor: Colors.bgCard, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.border, padding: Spacing.md, alignItems: 'center',
  },
  statWarn: { borderColor: Colors.warning + '40', backgroundColor: Colors.warningLight },
  statDanger: { borderColor: Colors.danger + '40', backgroundColor: Colors.dangerLight },
  statNum: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary },
  statNumWarn: { color: Colors.warning },
  statNumDanger: { color: Colors.danger },
  statLabel: { fontSize: 10, color: Colors.textMuted, marginTop: 2, fontWeight: '600' },

  link: { fontSize: 12, color: Colors.accent, fontWeight: '600' },

  allClear: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: Colors.successLight, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.success + '30',
    padding: Spacing.md, marginBottom: 8,
  },
  allClearText: { fontSize: 13, color: Colors.success },

  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    borderRadius: Radius.full, borderWidth: 1,
    paddingHorizontal: 14, paddingVertical: 8, marginRight: 8,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  pillCode: { fontSize: 13, fontWeight: '700' },
  pillCount: { fontSize: 11, color: Colors.textMuted },
});
