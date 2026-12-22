import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Screen } from '@/components/ui/Screen';
import { colors, spacing } from '@/constants/theme';
import { useAuth } from '@/state/auth/AuthContext';
import type { UserRole } from '@/types/user';
import { RoleSelector } from '../components/RoleSelector';
import { validateRegistration, type FormErrors } from '../utils/validation';

export function RegisterScreen() {
  const router = useRouter(); const { register } = useAuth();
  const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [confirmPassword, setConfirmPassword] = useState(''); const [role, setRole] = useState<UserRole>('artisan');
  const [errors, setErrors] = useState<FormErrors>({}); const [submitError, setSubmitError] = useState<string | null>(null); const [isSubmitting, setIsSubmitting] = useState(false);
  async function submit() { const nextErrors = validateRegistration({ name, email, password, confirmPassword, role }); setErrors(nextErrors); if (Object.keys(nextErrors).length) return; setSubmitError(null); setIsSubmitting(true); try { await register({ name, email, password, role }); } catch { setSubmitError('Unable to create your account. Please try again.'); } finally { setIsSubmitting(false); } }
  return <Screen><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled"><Text style={styles.title}>Create your account</Text><Text style={styles.subtitle}>Choose how you will use the marketplace.</Text><Card><View style={styles.form}><Text style={styles.label}>Name</Text><Input accessibilityLabel="Name" autoComplete="name" onChangeText={setName} value={name} />{errors.name ? <Text style={styles.error}>{errors.name}</Text> : null}<Text style={styles.label}>Email</Text><Input accessibilityLabel="Email" autoCapitalize="none" autoComplete="email" keyboardType="email-address" onChangeText={setEmail} value={email} />{errors.email ? <Text style={styles.error}>{errors.email}</Text> : null}<Text style={styles.label}>Password</Text><Input accessibilityLabel="Password" autoComplete="new-password" onChangeText={setPassword} secureTextEntry value={password} />{errors.password ? <Text style={styles.error}>{errors.password}</Text> : null}<Text style={styles.label}>Confirm password</Text><Input accessibilityLabel="Confirm password" onChangeText={setConfirmPassword} secureTextEntry value={confirmPassword} />{errors.confirmPassword ? <Text style={styles.error}>{errors.confirmPassword}</Text> : null}<Text style={styles.label}>Account type</Text><RoleSelector value={role} onChange={setRole} />{submitError ? <Text accessibilityRole="alert" style={styles.error}>{submitError}</Text> : null}<Button disabled={isSubmitting} title={isSubmitting ? 'Creating account…' : 'Create account'} onPress={() => void submit()} /><Pressable onPress={() => router.back()}><Text style={styles.link}>Already have an account? Sign in</Text></Pressable></View></Card></ScrollView></Screen>;
}
const styles = StyleSheet.create({ content: { flexGrow: 1, gap: spacing.md, justifyContent: 'center' }, title: { color: colors.text, fontSize: 30, fontWeight: '700' }, subtitle: { color: colors.mutedText, fontSize: 16 }, form: { gap: spacing.sm }, label: { color: colors.text, fontSize: 15, fontWeight: '600', marginTop: spacing.xs }, error: { color: colors.danger, fontSize: 14 }, link: { color: colors.primary, fontSize: 15, fontWeight: '600', textAlign: 'center', padding: spacing.sm } });
