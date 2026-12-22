import type { PropsWithChildren } from 'react';
import { Modal as NativeModal, StyleSheet, View } from 'react-native';
import { colors, spacing } from '@/constants/theme';

export function Modal({ visible, children }: PropsWithChildren<{ visible: boolean }>) { return <NativeModal transparent visible={visible} animationType="fade"><View style={styles.backdrop}><View style={styles.content}>{children}</View></View></NativeModal>; }
const styles = StyleSheet.create({ backdrop: { alignItems: 'center', backgroundColor: '#00000066', flex: 1, justifyContent: 'center', padding: spacing.lg }, content: { backgroundColor: colors.surface, borderRadius: 12, padding: spacing.lg, width: '100%' } });
