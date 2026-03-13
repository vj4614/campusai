import React from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ActivityIndicator, ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, FILE_TYPE_META } from '../../theme';
import { FileRecord, Deadline, Subject } from '../../store';
import { format, isToday, isTomorrow, differenceInDays, parseISO } from 'date-fns';

// ─── Screen Header ────────────────────────────────────────────
export function ScreenHeader({
  title, subtitle, right,
}: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <View style={hdr.wrap}>
      <View style={{ flex: 1 }}>
        <Text style={hdr.title}>{title}</Text>
        {subtitle ? <Text style={hdr.sub}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}
const hdr = StyleSheet.create({
  wrap: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.lg, paddingBottom: Spacing.md, flexDirection: 'row', alignItems: 'flex-end' },
  title: { fontSize: 26, fontWeight: '800', color: Colors.textPrimary, letterSpacing: -0.5 },
  sub: { fontSize: 13, color: Colors.textMuted, marginTop: 3 },
});

// ─── Subject Badge / Chip ─────────────────────────────────────
export function SubjectChip({ code, color, small }: { code: string; color?: string; small?: boolean }) {
  const bg = (color || Colors.accent) + '25';
  const text = color || Colors.accent;
  return (
    <View style={[chip.wrap, { backgroundColor: bg, borderColor: (color || Colors.accent) + '50' }, small && chip.small]}>
      <Text style={[chip.text, { color: text }, small && chip.textSmall]}>{code}</Text>
    </View>
  );
}
const chip = StyleSheet.create({
  wrap: { borderRadius: Radius.sm, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 3 },
  small: { paddingHorizontal: 6, paddingVertical: 2 },
  text: { fontSize: 11, fontWeight: '700' },
  textSmall: { fontSize: 10 },
});

// ─── File Type Badge ──────────────────────────────────────────
export function FileTypeBadge({ type, small }: { type: string; small?: boolean }) {
  const meta = FILE_TYPE_META[type] || FILE_TYPE_META.other;
  return (
    <View style={[badge.wrap, { backgroundColor: meta.bg }, small && badge.small]}>
      <Text style={[badge.text, { color: meta.color }, small && badge.textSmall]}>{meta.label}</Text>
    </View>
  );
}
const badge = StyleSheet.create({
  wrap: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  small: { paddingHorizontal: 6, paddingVertical: 2 },
  text: { fontSize: 11, fontWeight: '600' },
  textSmall: { fontSize: 10 },
});

// ─── File Card ────────────────────────────────────────────────
export function FileCard({
  file, subjectColor, onPress,
}: { file: FileRecord; subjectColor?: string; onPress?: () => void }) {
  const meta = FILE_TYPE_META[file.file_type] || FILE_TYPE_META.other;
  const isImage = file.mime_type?.startsWith('image/');
  return (
    <TouchableOpacity style={fc.card} onPress={onPress} activeOpacity={0.7}>
      <View style={[fc.iconWrap, { backgroundColor: meta.bg }]}>
        <Ionicons name={meta.icon as any} size={20} color={meta.color} />
      </View>
      <View style={fc.body}>
        <Text style={fc.name} numberOfLines={1}>{file.display_name}</Text>
        {file.summary ? <Text style={fc.summary} numberOfLines={1}>{file.summary}</Text> : null}
        <View style={fc.row}>
          {file.subject_code ? (
            <SubjectChip code={file.subject_code} color={subjectColor} small />
          ) : null}
          <FileTypeBadge type={file.file_type} small />
          <Text style={fc.date}>{format(parseISO(file.created_at), 'dd MMM')}</Text>
        </View>
      </View>
      {file.needs_review ? (
        <View style={fc.reviewDot}>
          <Ionicons name="alert-circle" size={16} color={Colors.warning} />
        </View>
      ) : null}
    </TouchableOpacity>
  );
}
const fc = StyleSheet.create({
  card: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.bgCard, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.border,
    padding: Spacing.md, marginBottom: 8,
  },
  iconWrap: { width: 42, height: 42, borderRadius: Radius.sm, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  body: { flex: 1 },
  name: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary, marginBottom: 3 },
  summary: { fontSize: 12, color: Colors.textMuted, marginBottom: 5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  date: { fontSize: 10, color: Colors.textMuted, marginLeft: 'auto' },
  reviewDot: { marginLeft: 8 },
});

// ─── Deadline Card ────────────────────────────────────────────
export function DeadlineCard({
  deadline, subjectColor, onPress, compact,
}: { deadline: Deadline; subjectColor?: string; onPress?: () => void; compact?: boolean }) {
  const due = parseISO(deadline.due_date);
  const days = differenceInDays(due, new Date());
  const isOverdue = days < 0 && !deadline.is_completed;

  let urgencyColor = Colors.success;
  let urgencyBg = Colors.successLight;
  let urgencyLabel = `${days}d left`;
  if (isOverdue) { urgencyColor = Colors.danger; urgencyBg = Colors.dangerLight; urgencyLabel = 'Overdue'; }
  else if (isToday(due)) { urgencyColor = Colors.danger; urgencyBg = Colors.dangerLight; urgencyLabel = 'Today'; }
  else if (isTomorrow(due)) { urgencyColor = Colors.warning; urgencyBg = Colors.warningLight; urgencyLabel = 'Tomorrow'; }
  else if (days <= 3) { urgencyColor = Colors.warning; urgencyBg = Colors.warningLight; urgencyLabel = `${days}d`; }

  return (
    <TouchableOpacity
      style={[dc.card, deadline.is_completed && dc.completed, { borderLeftColor: urgencyColor }]}
      onPress={onPress} activeOpacity={0.7}
    >
      <View style={dc.body}>
        <Text style={[dc.label, deadline.is_completed && dc.labelDone]} numberOfLines={1}>
          {deadline.label}
        </Text>
        <View style={dc.row}>
          {deadline.subject_code ? (
            <SubjectChip code={deadline.subject_code} color={subjectColor} small />
          ) : null}
          <Text style={dc.date}>{format(due, 'dd MMM yyyy')}</Text>
        </View>
      </View>
      <View style={[dc.badge, { backgroundColor: urgencyBg }]}>
        <Text style={[dc.badgeText, { color: urgencyColor }]}>{urgencyLabel}</Text>
      </View>
    </TouchableOpacity>
  );
}
const dc = StyleSheet.create({
  card: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.bgCard, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.border, borderLeftWidth: 3,
    padding: Spacing.md, marginBottom: 8,
  },
  completed: { opacity: 0.45 },
  body: { flex: 1 },
  label: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary, marginBottom: 5 },
  labelDone: { textDecorationLine: 'line-through', color: Colors.textMuted },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  date: { fontSize: 12, color: Colors.textMuted },
  badge: { borderRadius: Radius.sm, paddingHorizontal: 10, paddingVertical: 4, marginLeft: 8 },
  badgeText: { fontSize: 11, fontWeight: '700' },
});

// ─── Empty State ──────────────────────────────────────────────
export function EmptyState({
  icon, title, subtitle, action, actionLabel,
}: { icon: string; title: string; subtitle?: string; action?: () => void; actionLabel?: string }) {
  return (
    <View style={es.wrap}>
      <View style={es.iconWrap}>
        <Ionicons name={icon as any} size={32} color={Colors.textMuted} />
      </View>
      <Text style={es.title}>{title}</Text>
      {subtitle ? <Text style={es.sub}>{subtitle}</Text> : null}
      {action ? (
        <TouchableOpacity style={es.btn} onPress={action}>
          <Text style={es.btnText}>{actionLabel || 'Get started'}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}
const es = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.xxl, paddingVertical: Spacing.xxxl },
  iconWrap: { width: 72, height: 72, borderRadius: Radius.xl, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: Colors.border, justifyContent: 'center', alignItems: 'center', marginBottom: Spacing.lg },
  title: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary, textAlign: 'center', marginBottom: 8 },
  sub: { fontSize: 14, color: Colors.textMuted, textAlign: 'center', lineHeight: 22 },
  btn: { marginTop: Spacing.lg, backgroundColor: Colors.accentLight, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.accentBorder, paddingHorizontal: Spacing.xl, paddingVertical: 12 },
  btnText: { fontSize: 14, fontWeight: '600', color: Colors.accent },
});

// ─── Loading Skeleton ─────────────────────────────────────────
export function Skeleton({ width, height, style }: { width?: any; height: number; style?: ViewStyle }) {
  return (
    <View style={[{ width: width || '100%', height, backgroundColor: Colors.bgCard2, borderRadius: Radius.sm }, style]} />
  );
}

// ─── Section Label ─────────────────────────────────────────────
export function SectionLabel({ text, right }: { text: string; right?: React.ReactNode }) {
  return (
    <View style={sl.row}>
      <Text style={sl.text}>{text}</Text>
      {right}
    </View>
  );
}
const sl = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, marginTop: Spacing.lg },
  text: { fontSize: 11, fontWeight: '700', color: Colors.textMuted, letterSpacing: 0.6, textTransform: 'uppercase' },
});
