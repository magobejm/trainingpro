import { StyleSheet } from 'react-native';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';

export function createNutritionPlanStyles(t: MobileTheme) {
  return StyleSheet.create({
    center: { alignItems: 'center', justifyContent: 'center', minHeight: 160, padding: 24 },
    container: { backgroundColor: t.bgSoft, flex: 1 },
    content: { paddingBottom: 32 },
    dayButton: { paddingHorizontal: 12, paddingVertical: 8 },
    dayLabel: { color: t.textStrong, flex: 1, fontSize: 15, fontWeight: '800', textAlign: 'center' },
    dayRow: { alignItems: 'center', flexDirection: 'row', marginBottom: 16, marginHorizontal: 16 },
    empty: { color: t.textMuted, fontSize: 14, textAlign: 'center' },
    error: { color: t.error, fontSize: 14, textAlign: 'center' },
    hint: {
      backgroundColor: t.accentSoft,
      borderColor: t.borderStrong,
      borderRadius: t.radiusSm,
      borderWidth: 1,
      marginBottom: 16,
      marginHorizontal: 16,
      padding: 12,
    },
    hintText: { color: t.accentText, fontSize: 12, textAlign: 'center' },
    planDescription: { color: t.textMuted, fontSize: 13, marginBottom: 12, marginHorizontal: 16 },
    planName: { color: t.textStrong, fontSize: 18, fontWeight: '800', marginBottom: 4, marginHorizontal: 16 },
    subtitle: { color: t.textMuted, fontSize: 13, marginBottom: 12, paddingHorizontal: 16 },
    toggleBtn: {
      alignItems: 'center',
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusFull,
      borderWidth: 1,
      flex: 1,
      paddingVertical: 10,
    },
    toggleBtnActive: { backgroundColor: t.accent, borderColor: t.accent },
    toggleRow: { flexDirection: 'row', gap: 8, marginBottom: 16, marginHorizontal: 16 },
    toggleText: { color: t.textMuted, fontSize: 13, fontWeight: '700' },
    toggleTextActive: { color: t.textOnNavy },
    shoppingButton: {
      alignItems: 'center',
      backgroundColor: t.accent,
      borderRadius: t.radiusFull,
      marginBottom: 16,
      marginHorizontal: 16,
      paddingVertical: 12,
    },
    backToday: { color: t.accentText, fontSize: 13, fontWeight: '700', textAlign: 'center' },
    comment: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusSm,
      borderWidth: 1,
      color: t.textStrong,
      marginTop: 8,
      padding: 8,
    },
    bought: { color: t.textMuted, fontSize: 14, textDecorationLine: 'line-through' },
    item: { color: t.textStrong, fontSize: 14, paddingVertical: 6 },
    mealCard: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusXl,
      borderWidth: 1,
      marginBottom: 12,
      marginHorizontal: 16,
      padding: 12,
    },
    amount: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusSm,
      borderWidth: 1,
      color: t.textStrong,
      minWidth: 64,
      padding: 8,
    },
    photo: { borderRadius: t.radiusSm, height: 72, marginTop: 8, width: 72 },
    sheet: {
      backgroundColor: t.bgSoft,
      borderColor: t.border,
      borderRadius: t.radiusXl,
      borderWidth: 1,
      marginHorizontal: 16,
      marginTop: 8,
      padding: 12,
    },
  });
}

export function useNutritionPlanStyles() {
  return useThemedStyles(createNutritionPlanStyles);
}
