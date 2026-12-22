import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Screen } from '@/components/ui/Screen';
import { colors, spacing } from '@/constants/theme';
import { useAuth } from '@/state/auth/AuthContext';
import type { UserRole } from '@/types/user';
import { RoleSelector } from '../components/RoleSelector';
import { validateLogin, type FormErrors } from '../utils/validation';

export function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('buyer');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit() {
    const nextErrors = validateLogin({ email, password, role });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setSubmitError(null); setIsSubmitting(true);
    try { await login({ email, password, role }); } catch { setSubmitError('Unable to sign in. Please try again.'); } finally { setIsSubmitting(false); }
  }

  return <Screen><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled"><Text style={styles.title}>Welcome back</Text><Text style={styles.subtitle}>Sign in to continue.</Text><Card><View style={styles.form}><Text style={styles.label}>Email</Text><Input accessibilityLabel="Email" autoCapitalize="none" autoComplete="email" keyboardType="email-address" onChangeText={setEmail} value={email} />{errors.email ? <Text style={styles.error}>{errors.email}</Text> : null}<Text style={styles.label}>Password</Text><Input accessibilityLabel="Password" autoComplete="password" onChangeText={setPassword} secureTextEntry value={password} />{errors.password ? <Text style={styles.error}>{errors.password}</Text> : null}<Text style={styles.label}>Account type</Text><RoleSelector value={role} onChange={setRole} />{submitError ? <Text accessibilityRole="alert" style={styles.error}>{submitError}</Text> : null}<Button disabled={isSubmitting} title={isSubmitting ? 'Signing in…' : 'Sign in'} onPress={() => void submit()} /><Pressable onPress={() => router.push('/register' as Href)}><Text style={styles.link}>New here? Create an account</Text></Pressable></View></Card></ScrollView></Screen>;
}

const styles = StyleSheet.create({ content: { flexGrow: 1, gap: spacing.md, justifyContent: 'center' }, title: { color: colors.text, fontSize: 30, fontWeight: '700' }, subtitle: { color: colors.mutedText, fontSize: 16 }, form: { gap: spacing.sm }, label: { color: colors.text, fontSize: 15, fontWeight: '600', marginTop: spacing.xs }, error: { color: colors.danger, fontSize: 14 }, link: { color: colors.primary, fontSize: 15, fontWeight: '600', textAlign: 'center', padding: spacing.sm } });
