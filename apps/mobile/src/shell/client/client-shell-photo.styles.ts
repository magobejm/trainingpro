import type { MobileTheme } from '../../theme/theme';

export function createClientPhotoStyles(t: MobileTheme) {
  return {
    photoBtn: {
      alignItems: 'center' as const,
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusXl,
      borderWidth: 1,
      flex: 1,
      justifyContent: 'center' as const,
      minHeight: 120,
      padding: 16,
    },
    photoBtnText: { color: t.text, fontSize: 14, fontWeight: '600' as const, marginTop: 8 },
    photoEmptyCard: {
      alignItems: 'center' as const,
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusXl,
      borderWidth: 1,
      gap: 8,
      justifyContent: 'center' as const,
      padding: 16,
    },
    photoEmptyText: { color: t.textMuted, fontSize: 13, textAlign: 'center' as const },
    photoThumb: { borderColor: t.borderStrong, borderRadius: t.radiusSm, borderWidth: 1, height: 80, width: 80 },
    photoUploadBtn: {
      alignItems: 'center' as const,
      backgroundColor: t.accent,
      borderRadius: t.radiusFull,
      paddingHorizontal: 14,
      paddingVertical: 8,
    },
    photoUploadBtnText: { color: t.textOnNavy, fontSize: 12, fontWeight: '700' as const },
    photosRow: { gap: 10 },
  };
}
