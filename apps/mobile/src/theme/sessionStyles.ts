import { StyleSheet } from 'react-native';
import type { MobileTheme } from './light';
import { useThemedStyles } from './theme';

/** Shared themed styles for session / overlay screens */
export function createSessionStyles(t: MobileTheme) {
  return StyleSheet.create({
    safeArea: { backgroundColor: t.bgSoft, flex: 1 },
    container: { backgroundColor: t.bgSoft, flex: 1 },
    header: {
      borderBottomColor: t.border,
      borderBottomWidth: 1,
      paddingHorizontal: 16,
      paddingVertical: 14,
    },
    title: { color: t.textStrong, fontSize: 20, fontWeight: '800' },
    subtitle: { color: t.textMuted, fontSize: 14, marginTop: 4 },
    emptyText: { color: t.textMuted, fontSize: 16 },
    card: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusXl,
      borderWidth: 1,
      padding: 16,
    },
    primaryBtn: {
      alignItems: 'center',
      backgroundColor: t.accent,
      borderRadius: t.radiusMd,
      paddingVertical: 14,
    },
    primaryBtnSuccess: { backgroundColor: t.emeraldBg },
    primaryBtnDanger: { backgroundColor: t.redBg },
    primaryBtnText: { color: t.textOnNavy, fontSize: 16, fontWeight: '700', textAlign: 'center' },
    secondaryBtn: {
      alignItems: 'center',
      backgroundColor: t.accentSoft,
      borderRadius: t.radiusMd,
      paddingVertical: 12,
    },
    secondaryBtnText: { color: t.accentText, fontSize: 14, fontWeight: '600', textAlign: 'center' },
    input: {
      backgroundColor: t.bgSoft,
      borderColor: t.border,
      borderRadius: t.radiusSm,
      borderWidth: 1,
      color: t.textStrong,
      fontSize: 18,
      fontWeight: '700',
      padding: 12,
      textAlign: 'center',
    },
    inputLabel: {
      color: t.textMuted,
      fontSize: 10,
      fontWeight: '700',
      marginBottom: 6,
      textAlign: 'center',
      textTransform: 'uppercase',
    },
    backBtn: {
      alignItems: 'center',
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusFull,
      borderWidth: 1,
      height: 40,
      justifyContent: 'center',
      width: 40,
    },
    backArrow: { color: t.text, fontSize: 20, fontWeight: '700' },
    modalOverlay: { backgroundColor: t.bgSoft, flex: 1 },
    panel: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusMd,
      borderWidth: 1,
      padding: 12,
    },
    label: { color: t.textMuted, fontSize: 12, fontWeight: '600' },
    value: { color: t.textStrong, fontSize: 16, fontWeight: '700' },
    error: { color: t.error, fontSize: 13, textAlign: 'center' },
    screenPadding: { padding: 16, paddingBottom: 40 },
  });
}

/** Active exercise screen styles */
export function createActiveStyles(t: MobileTheme) {
  return StyleSheet.create({
    root: { backgroundColor: t.bgSoft, flex: 1 },
    header: {
      alignItems: 'center',
      backgroundColor: t.bgCard,
      borderBottomColor: t.border,
      borderBottomWidth: 1,
      flexDirection: 'row',
      gap: 8,
      paddingHorizontal: 12,
      paddingVertical: 12,
    },
    backBtn: {
      alignItems: 'center',
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusFull,
      borderWidth: 1,
      height: 40,
      justifyContent: 'center',
      width: 40,
    },
    backArrow: { color: t.text, fontSize: 20, fontWeight: '700' },
    title: { color: t.textStrong, fontSize: 16, fontWeight: '800', textAlign: 'center' },
    body: { padding: 16, paddingBottom: 120 },
    footer: {
      backgroundColor: t.bgCard,
      borderTopColor: t.border,
      borderTopWidth: 1,
      gap: 8,
      padding: 16,
    },
    footerSecondary: {
      alignItems: 'center',
      backgroundColor: t.accentSoft,
      borderRadius: t.radiusMd,
      paddingVertical: 12,
    },
    footerSecondaryText: { color: t.accentText, fontSize: 14, fontWeight: '600' },
    footerPrimary: {
      alignItems: 'center',
      backgroundColor: t.emeraldBg,
      borderRadius: t.radiusMd,
      paddingVertical: 14,
    },
    footerPrimaryText: { color: t.textOnNavy, fontSize: 16, fontWeight: '700' },
    footerElapsed: {
      color: t.textMuted,
      fontSize: 13,
      textAlign: 'center',
    },
    setCard: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusXl,
      borderWidth: 1,
      marginBottom: 16,
      padding: 16,
    },
  });
}

export function createScreenStyles(t: MobileTheme) {
  return StyleSheet.create({
    root: { backgroundColor: t.bgSoft, flex: 1 },
    header: {
      alignItems: 'center',
      backgroundColor: t.bgCard,
      borderBottomColor: t.border,
      borderBottomWidth: 1,
      flexDirection: 'row',
      gap: 12,
      paddingHorizontal: 16,
      paddingVertical: 14,
    },
    headerTitle: { color: t.textStrong, flex: 1, fontSize: 18, fontWeight: '800' },
    content: { flex: 1, padding: 16 },
    card: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusXl,
      borderWidth: 1,
      marginBottom: 12,
      padding: 16,
    },
    muted: { color: t.textMuted, fontSize: 14 },
    text: { color: t.textStrong, fontSize: 15 },
  });
}

export function useSessionStyles() {
  return useThemedStyles(createSessionStyles);
}

export function useActiveStyles() {
  return useThemedStyles(createActiveStyles);
}

export function useScreenStyles() {
  return useThemedStyles(createScreenStyles);
}
