import React, { useState, useCallback, useRef } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  TextInput, ActivityIndicator, Keyboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { filesApi } from '../../services/api';
import { useAppStore } from '../../store';
import { Colors, Spacing, Radius, FILE_TYPE_META } from '../../theme';
import { FileTypeBadge, SubjectChip, EmptyState } from '../../components/common';
import { format, parseISO } from 'date-fns';

const FILE_TYPES = ['notes', 'assignment', 'lab', 'question_paper', 'other'];

export default function SearchScreen() {
  const { subjects } = useAppStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [filterSubject, setFilterSubject] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<string | null>(null);
  const inputRef = useRef<TextInput>(null);
  const debounceRef = useRef<any>(null);

  const colorMap: Record<string, string> = {};
  subjects.forEach((s) => { colorMap[s.code] = s.color; });

  const doSearch = useCallback(async (q: string, subject?: string | null, type?: string | null) => {
    if (!q.trim()) { setResults([]); setSearched(false); return; }
    setLoading(true);
    setSearched(true);
    try {
      const { data } = await filesApi.search(q.trim(), {
        ...(subject ? { subject_code: subject } : {}),
        ...(type ? { file_type: type } : {}),
      });
      setResults(data.results || []);
    } catch { setResults([]); }
    finally { setLoading(false); }
  }, []);

  const onChangeText = (text: string) => {
    setQuery(text);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(text, filterSubject, filterType), 400);
  };

  const applyFilter = (subject: string | null, type: string | null) => {
    setFilterSubject(subject);
    setFilterType(type);
    if (query.trim()) doSearch(query, subject, type);
  };

  return (
    <SafeAreaView style={s.safe}>
      {/* Search bar */}
      <View style={s.searchBarWrap}>
        <View style={s.searchBar}>
          <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
          <TextInput
            ref={inputRef}
            style={s.searchInput}
            value={query}
            onChangeText={onChangeText}
            placeholder="Search notes, assignments, deadlines…"
            placeholderTextColor={Colors.textMuted}
            returnKeyType="search"
            onSubmitEditing={() => { Keyboard.dismiss(); doSearch(query, filterSubject, filterType); }}
            autoFocus={false}
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => { setQuery(''); setResults([]); setSearched(false); }}>
              <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Filters */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.filterBar} contentContainerStyle={s.filterContent}>
        {/* Subject filters */}
        {subjects.map((sub) => (
          <TouchableOpacity
            key={sub.id}
            style={[s.chip, filterSubject === sub.code && { backgroundColor: sub.color + '25', borderColor: sub.color }]}
            onPress={() => applyFilter(filterSubject === sub.code ? null : sub.code, filterType)}
          >
            <View style={[s.chipDot, { backgroundColor: sub.color }]} />
            <Text style={[s.chipText, filterSubject === sub.code && { color: sub.color }]}>{sub.short_name}</Text>
          </TouchableOpacity>
        ))}
        {/* Type filters */}
        {FILE_TYPES.map((t) => {
          const meta = FILE_TYPE_META[t];
          return (
            <TouchableOpacity
              key={t}
              style={[s.chip, filterType === t && { backgroundColor: meta.bg, borderColor: meta.color + '60' }]}
              onPress={() => applyFilter(filterSubject, filterType === t ? null : t)}
            >
              <Text style={[s.chipText, filterType === t && { color: meta.color }]}>{meta.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={s.center}><ActivityIndicator color={Colors.accent} /></View>
        ) : !searched ? (
          <View style={s.tips}>
            <Text style={s.tipsTitle}>Search your academic files</Text>
            {[
              '"binary trees notes"',
              '"OS assignment deadline"',
              '"ML lecture 5"',
              '"question paper"',
            ].map((tip, i) => (
              <TouchableOpacity key={i} style={s.tipChip} onPress={() => { setQuery(tip.replace(/"/g, '')); doSearch(tip.replace(/"/g, ''), filterSubject, filterType); }}>
                <Ionicons name="search-outline" size={13} color={Colors.textMuted} />
                <Text style={s.tipText}>{tip}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : results.length === 0 ? (
          <EmptyState icon="document-outline" title="No results" subtitle={`No files match "${query}"`} />
        ) : (
          <>
            <Text style={s.resultCount}>{results.length} result{results.length !== 1 ? 's' : ''} for "{query}"</Text>
            {results.map((file) => (
              <View key={file.id} style={s.resultCard}>
                <View style={s.resultTop}>
                  <FileTypeBadge type={file.file_type} small />
                  {file.subject_code && <SubjectChip code={file.subject_code} color={colorMap[file.subject_code]} small />}
                  <Text style={s.resultDate}>{format(parseISO(file.created_at), 'dd MMM')}</Text>
                </View>
                <Text style={s.resultName}>{file.display_name}</Text>
                {file.snippet && <Text style={s.resultSnippet} numberOfLines={2}>…{file.snippet}…</Text>}
              </View>
            ))}
          </>
        )}
        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  searchBarWrap: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.lg, paddingBottom: Spacing.sm },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: Colors.bgCard, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.border,
    paddingHorizontal: Spacing.md, height: 48,
  },
  searchInput: { flex: 1, color: Colors.textPrimary, fontSize: 15 },
  filterBar: { borderBottomWidth: 1, borderBottomColor: Colors.border },
  filterContent: { paddingHorizontal: Spacing.xl, paddingVertical: 10, gap: 8 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    borderRadius: Radius.full, borderWidth: 1, borderColor: Colors.border,
    backgroundColor: Colors.bgCard, paddingHorizontal: 12, paddingVertical: 6,
  },
  chipDot: { width: 6, height: 6, borderRadius: 3 },
  chipText: { fontSize: 12, fontWeight: '600', color: Colors.textMuted },
  scroll: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.md },
  center: { paddingVertical: Spacing.xxl, alignItems: 'center' },
  resultCount: { fontSize: 12, color: Colors.textMuted, marginBottom: Spacing.md },
  resultCard: {
    backgroundColor: Colors.bgCard, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.border,
    padding: Spacing.md, marginBottom: 8,
  },
  resultTop: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  resultDate: { fontSize: 10, color: Colors.textMuted, marginLeft: 'auto' },
  resultName: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary, marginBottom: 4 },
  resultSnippet: { fontSize: 12, color: Colors.textMuted, lineHeight: 18 },
  tips: { paddingTop: Spacing.lg },
  tipsTitle: { fontSize: 16, fontWeight: '700', color: Colors.textSecondary, marginBottom: Spacing.lg },
  tipChip: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: Colors.bgCard, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.border,
    padding: Spacing.md, marginBottom: 8,
  },
  tipText: { fontSize: 14, color: Colors.textMuted },
});
