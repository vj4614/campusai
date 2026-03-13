import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, KeyboardAvoidingView,
  Platform, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../store';
import { Colors, Spacing, Radius } from '../../theme';

export default function RegisterScreen({ navigation }: any) {
  const [fullName, setFullName] = useState('');
  const [college, setCollege] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const { register } = useAuthStore();

  const validate = () => {
    if (!fullName.trim()) return 'Please enter your full name.';
    if (!email.trim() || !email.includes('@')) return 'Please enter a valid email.';
    if (password.length < 8) return 'Password must be at least 8 characters.';
    if (password !== confirmPass) return 'Passwords do not match.';
    return null;
  };

  const handleRegister = async () => {
    const error = validate();
    if (error) { Alert.alert('Validation error', error); return; }
    setLoading(true);
    try {
      await register(email.trim().toLowerCase(), password, fullName.trim(), college.trim() || undefined);
    } catch (err: any) {
      Alert.alert('Registration failed', err?.response?.data?.detail || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const Field = ({
    label, value, onChange, placeholder, secureEntry, keyboardType, icon, right,
  }: any) => (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputRow}>
        <Ionicons name={icon} size={18} color={Colors.textMuted} style={styles.inputIcon} />
        <TextInput
          style={[styles.input, right && { flex: 1 }]}
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor={Colors.textMuted}
          secureTextEntry={secureEntry}
          keyboardType={keyboardType || 'default'}
          autoCapitalize={keyboardType === 'email-address' ? 'none' : 'words'}
          autoCorrect={false}
        />
        {right}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

          {/* Back */}
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={22} color={Colors.textSecondary} />
          </TouchableOpacity>

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.logoIcon}>
              <Ionicons name="person-add" size={26} color={Colors.accent} />
            </View>
            <Text style={styles.title}>Create account</Text>
            <Text style={styles.sub}>Start organising your semester</Text>
          </View>

          {/* Form */}
          <View style={styles.card}>
            <Field
              label="Full name"
              value={fullName}
              onChange={setFullName}
              placeholder="Viraj Sharma"
              icon="person-outline"
            />
            <Field
              label="College / University"
              value={college}
              onChange={setCollege}
              placeholder="e.g. SSPU (optional)"
              icon="business-outline"
            />
            <Field
              label="Email"
              value={email}
              onChange={setEmail}
              placeholder="you@university.edu"
              icon="mail-outline"
              keyboardType="email-address"
            />
            <Field
              label="Password"
              value={password}
              onChange={setPassword}
              placeholder="Min. 8 characters"
              icon="lock-closed-outline"
              secureEntry={!showPass}
              right={
                <TouchableOpacity onPress={() => setShowPass(!showPass)} style={styles.eyeBtn}>
                  <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={18} color={Colors.textMuted} />
                </TouchableOpacity>
              }
            />
            <Field
              label="Confirm password"
              value={confirmPass}
              onChange={setConfirmPass}
              placeholder="Re-enter password"
              icon="lock-closed-outline"
              secureEntry={!showPass}
            />

            <TouchableOpacity
              style={[styles.btn, loading && styles.btnDisabled]}
              onPress={handleRegister}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <Text style={styles.btnText}>Create account</Text>
                  <Ionicons name="arrow-forward" size={18} color="#fff" />
                </>
              )}
            </TouchableOpacity>

            <View style={styles.footer}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={styles.footerLink}>Sign in</Text>
              </TouchableOpacity>
            </View>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: Spacing.xl, paddingVertical: Spacing.xl },

  backBtn: { width: 40, height: 40, justifyContent: 'center', marginBottom: Spacing.md },

  header: { alignItems: 'center', marginBottom: Spacing.xl },
  logoIcon: {
    width: 60, height: 60, borderRadius: Radius.lg,
    backgroundColor: Colors.accentLight,
    borderWidth: 1, borderColor: Colors.accentBorder,
    justifyContent: 'center', alignItems: 'center', marginBottom: Spacing.md,
  },
  title: { fontSize: 24, fontWeight: '800', color: Colors.textPrimary },
  sub: { fontSize: 14, color: Colors.textMuted, marginTop: 4 },

  card: {
    backgroundColor: Colors.bgCard, borderRadius: Radius.xl,
    borderWidth: 1, borderColor: Colors.border,
    padding: Spacing.xl,
  },

  fieldWrap: { marginBottom: Spacing.md },
  label: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary, marginBottom: 8, letterSpacing: 0.3 },
  inputRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.bgInput,
    borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    height: 50,
  },
  inputIcon: { marginRight: 8 },
  input: { flex: 1, color: Colors.textPrimary, fontSize: 15 },
  eyeBtn: { padding: 4 },

  btn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: Colors.accent, borderRadius: Radius.md,
    height: 52, marginTop: Spacing.md, marginBottom: Spacing.lg,
  },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  footer: { flexDirection: 'row', justifyContent: 'center' },
  footerText: { color: Colors.textMuted, fontSize: 14 },
  footerLink: { color: Colors.accent, fontSize: 14, fontWeight: '600' },
});
