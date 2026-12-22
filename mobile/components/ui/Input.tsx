import { StyleSheet, TextInput, type TextInputProps } from 'react-native';
import { colors, spacing } from '@/constants/theme';

export function Input(props: TextInputProps) { return <TextInput placeholderTextColor={colors.mutedText} style={styles.input} {...props} />; }
const styles = StyleSheet.create({ input: { borderColor: colors.border, borderRadius: 10, borderWidth: 1, color: colors.text, minHeight: 48, paddingHorizontal: spacing.sm } });
