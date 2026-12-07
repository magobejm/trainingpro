import { StyleSheet } from 'react-native';
import type { MobileTheme } from '../../../theme/light';
import { useThemedStyles } from '../../../theme/theme';

function createToolsLayoutStyles(t: MobileTheme) {
  return {
    badgeSoon: {
      backgroundColor: t.bgSoft,
      borderColor: t.borderStrong,
      borderRadius: t.radiusFull,
      borderWidth: 1,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    badgeSoonText: { color: t.textMuted, fontSize: 11, fontWeight: '700' as const },
    card: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusXl,
      borderWidth: 1,
      gap: 14,
      padding: 16,
    },
    chip: {
      backgroundColor: t.bgSoft,
      borderColor: t.border,
      borderRadius: t.radiusFull,
      borderWidth: 1,
      minHeight: 38,
      justifyContent: 'center' as const,
      paddingHorizontal: 14,
      paddingVertical: 8,
    },
    chipActive: { backgroundColor: t.accent, borderColor: t.accent },
    chipDisabled: { opacity: 0.45 },
    chipGrid: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 8 },
    chipText: { color: t.textStrong, fontSize: 13, fontWeight: '700' as const },
    chipTextActive: { color: t.textOnNavy },
    disabledRow: { opacity: 0.65 },
    divider: { backgroundColor: t.border, height: 1 },
    headerRow: {
      alignItems: 'center' as const,
      flexDirection: 'row' as const,
      gap: 10,
      justifyContent: 'space-between' as const,
    },
    hint: { color: t.textMuted, fontSize: 12, lineHeight: 17 },
    linkButton: {
      alignSelf: 'flex-start' as const,
      backgroundColor: t.accentSoft,
      borderRadius: t.radiusMd,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    linkButtonText: { color: t.accentText, fontSize: 13, fontWeight: '700' as const },
    root: { backgroundColor: t.bgSoft, flex: 1 },
    scrollContent: { gap: 16, padding: 16, paddingBottom: 48 },
    sectionTitle: {
      color: t.textMuted,
      fontSize: 12,
      fontWeight: '800' as const,
      letterSpacing: 0.8,
      paddingHorizontal: 4,
      textTransform: 'uppercase' as const,
    },
  };
}

function createToolsControlStyles(t: MobileTheme) {
  return {
    segmentBtn: {
      alignItems: 'center' as const,
      backgroundColor: t.bgSoft,
      borderColor: t.border,
      borderRadius: t.radiusMd,
      borderWidth: 1,
      flex: 1,
      justifyContent: 'center' as const,
      minHeight: 40,
      paddingHorizontal: 8,
      paddingVertical: 8,
    },
    segmentBtnActive: { backgroundColor: t.accent, borderColor: t.accent },
    segmentRow: { flexDirection: 'row' as const, gap: 8 },
    segmentText: {
      color: t.textStrong,
      fontSize: 13,
      fontWeight: '700' as const,
      textAlign: 'center' as const,
    },
    segmentTextActive: { color: t.textOnNavy },
    settingLabel: { color: t.textStrong, fontSize: 15, fontWeight: '700' as const },
    settingMeta: { flex: 1, gap: 2, paddingRight: 8 },
    settingRow: {
      alignItems: 'center' as const,
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
    },
    testBtn: {
      backgroundColor: t.accentSoft,
      borderRadius: t.radiusFull,
      minHeight: 36,
      justifyContent: 'center' as const,
      paddingHorizontal: 14,
      paddingVertical: 6,
    },
    testBtnText: { color: t.accentText, fontSize: 13, fontWeight: '800' as const },
    utilityBtn: {
      alignItems: 'center' as const,
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusXl,
      borderWidth: 1,
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      padding: 16,
    },
    utilityLeft: { alignItems: 'center' as const, flex: 1, flexDirection: 'row' as const, gap: 12 },
    utilityIconBox: {
      alignItems: 'center' as const,
      backgroundColor: t.accentSoft,
      borderRadius: t.radiusMd,
      height: 46,
      justifyContent: 'center' as const,
      width: 46,
    },
    utilityChevron: { color: t.accentMuted, fontSize: 20, fontWeight: '700' as const },
    warningBox: { backgroundColor: t.redSoft, borderRadius: t.radiusMd, gap: 8, padding: 12 },
    warningText: { color: t.error, fontSize: 12, fontWeight: '600' as const, lineHeight: 17 },
  };
}

export function createToolsStyles(t: MobileTheme) {
  return StyleSheet.create({
    ...createToolsLayoutStyles(t),
    ...createToolsControlStyles(t),
  });
}

export function useToolsStyles() {
  return useThemedStyles(createToolsStyles);
}
