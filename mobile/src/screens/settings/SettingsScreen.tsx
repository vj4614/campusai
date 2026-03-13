import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Alert, ActivityIndicator, TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../store';
import { profileApi } from '../../services/api';
import { Colors, Spacing, Radius } from '../../theme';

export default function SettingsScreen({ navigation }: any) {
  const { user, logout, setUser } = useAuthStore();
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [college, setCollege] = useState('');
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await profileApi.update({ full_name: fullName.trim() || undefined });
      setUser({ ...user!, full_name: fullName.trim() });
      Alert.alert('Saved', 'Profile updated.');
    } catch {
      Alert.alert('Error', 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out', style: 'destructive',
        onPress: async () => {
          setLoggingOut(true);
          await logout();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.back}>
          <Ionicons name="arrow-back" size={22} color={Colors.textSecondary} />
        </TouchableOpacity>
        <Text style={s.title}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        {/* Profile section */}
        <Text style={s.sectionTitle}>PROFILE</Text>
        <View style={s.card}>
          <View style={s.avatarRow}>
            <View style={s.avatar}>
              <Text style={s.avatarText}>
                {(user?.full_name || user?.email || 'U')[0].toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.name}>{user?.full_name || 'Student'}</Text>
              <Text style={s.email}>{user?.email}</Text>
            </View>
          </View>
        </View>

        <View style={s.card}>
          <Text style={s.label}>Full name</Text>
          <TextInput
            style={s.input}
            value={fullName}
            onChangeText={setFullName}
            placeholder="Your full name"
            placeholderTextColor={Colors.textMuted}
          />
          <TouchableOpacity
            style={[s.saveBtn, saving && s.saveBtnDisabled]}
            onPress={save}
            disabled={saving}
          >
            {saving
              ? <ActivityIndicator color="#fff" size="small" />
              : <Text style={s.saveBtnText}>Save changes</Text>
            }
          </TouchableOpacity>
        </View>

        {/* App info */}
        <Text style={s.sectionTitle}>APP</Text>
        <View style={s.card}>
          {[
            { icon: 'information-circle-outline', label: 'Version', value: '1.0.0' },
            { icon: 'server-outline', label: 'Backend', value: process.env.EXPO_PUBLIC_API_URL || 'localhost' },
          ].map((item) => (
            <View key={item.label} style={s.infoRow}>
              <Ionicons name={item.icon as any} size={18} color={Colors.textMuted} />
              <Text style={s.infoLabel}>{item.label}</Text>
              <Text style={s.infoValue}>{item.value}</Text>
            </View>
          ))}
        </View>

        {/* Sign out */}
        <TouchableOpacity
          style={s.logoutBtn}
          onPress={handleLogout}
          disabled={loggingOut}
        >
          {loggingOut
            ? <ActivityIndicator color={Colors.danger} size="small" />
            : <>
                <Ionicons name="log-out-outline" size={18} color={Colors.danger} />
                <Text style={s.logoutText}>Sign out</Text>
              </>
          }
        </TouchableOpacity>

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: Spacing.xl, paddingTop: Spacing.md, paddingBottom: Spacing.md,
  },
  back: { width: 36, height: 36, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 20, fontWeight: '800', color: Colors.textPrimary },
  scroll: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.sm },

  sectionTitle: {
    fontSize: 11, fontWeight: '700', color: Colors.textMuted,
    letterSpacing: 0.6, marginBottom: 8, marginTop: Spacing.lg,
  },
  card: {
    backgroundColor: Colors.bgCard, borderRadius: Radius.lg,
    borderWidth: 1, borderColor: Colors.border,
    padding: Spacing.lg, marginBottom: 10,
  },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: Colors.accentLight, borderWidth: 1, borderColor: Colors.accentBorder,
    justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { fontSize: 22, fontWeight: '700', color: Colors.accent },
  name: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  email: { fontSize: 13, color: Colors.textMuted, marginTop: 2 },

  label: { fontSize: 11, fontWeight: '600', color: Colors.textMuted, marginBottom: 8, letterSpacing: 0.3 },
  input: {
    backgroundColor: Colors.bgInput, borderRadius: Radius.sm,
    borderWidth: 1, borderColor: Colors.border,
    paddingHorizontal: Spacing.md, paddingVertical: 12,
    color: Colors.textPrimary, fontSize: 15, marginBottom: Spacing.md,
  },
  saveBtn: {
    backgroundColor: Colors.accent, borderRadius: Radius.sm,
    paddingVertical: 12, alignItems: 'center',
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },

  infoRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  infoLabel: { fontSize: 14, color: Colors.textSecondary, flex: 1 },
  infoValue: { fontSize: 13, color: Colors.textMuted },

  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: Colors.dangerLight, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.danger + '30',
    padding: Spacing.lg, marginTop: Spacing.lg,
  },
  logoutText: { fontSize: 15, fontWeight: '700', color: Colors.danger },
});
