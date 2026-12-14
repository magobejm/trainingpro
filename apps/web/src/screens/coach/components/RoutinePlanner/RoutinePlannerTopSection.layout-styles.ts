import { StyleSheet } from 'react-native';
import { colors, fontSize, radius, space } from '@trainerpro/ui';

export const topSectionStyles = StyleSheet.create({
  clientBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'var(--tp-successSoft)',
    borderRadius: radius.sm,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
  },
  clientBadgeText: {
    color: colors.success,
    fontSize: fontSize.xs,
    fontWeight: '700',
  },
  clientBanner: {
    backgroundColor: colors.surface,
    borderColor: colors.success,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: space.xs,
    marginBottom: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  contextSubtitle: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    lineHeight: 18,
  },
  contextTitle: {
    color: colors.text,
    fontSize: fontSize.md,
    fontWeight: '700',
  },
  guidanceCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.lg,
    marginBottom: space.md,
    padding: space.lg,
  },
  previewAction: {
    alignSelf: 'flex-start',
    marginTop: space.xs,
  },
  previewBody: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    lineHeight: 18,
  },
  previewBox: {
    flex: 1,
    gap: space.xs,
    minWidth: 220,
  },
  previewTitle: {
    color: colors.text,
    fontSize: fontSize.sm,
    fontWeight: '700',
  },
  templateBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.sm,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
  },
  templateBadgeText: {
    color: colors.primaryHover,
    fontSize: fontSize.xs,
    fontWeight: '700',
  },
  templateBanner: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryBorder,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: space.xs,
    marginBottom: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
});
