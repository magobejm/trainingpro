import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { ClientRoutineNeat } from '../../data/hooks/useClientRoutineQuery';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import { shouldShowClientNeatSection } from './client-neat.utils';
import { useClientNeatLogs } from '../../data/hooks/useClientNeatLogs';
import { localDateKey } from './daily-checkin.utils';
import { stepsTarget } from '../../health/health-metrics';
import { useStepGoals } from '../../health/use-step-goals';

const INFO_ICON = 'ⓘ';
const CLOSE_ICON = '✕';

type ClientNeatSectionProps = {
  neats: ClientRoutineNeat[] | undefined;
};

export function ClientNeatSection({ neats }: ClientNeatSectionProps): React.JSX.Element | null {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const logs = useClientNeatLogs(localDateKey());
  const steps = useStepGoals(neats, logs.logs, logs.toggle);
  const [conceptOpen, setConceptOpen] = useState(false);
  const [selected, setSelected] = useState<ClientRoutineNeat | null>(null);

  if (!shouldShowClientNeatSection(neats)) {
    return null;
  }

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Pressable onPress={() => setConceptOpen(true)} style={styles.titleRow}>
          <Text style={styles.title}>{t('mobile.client.neat.title')}</Text>
          <Text style={styles.infoIcon}>{INFO_ICON}</Text>
        </Pressable>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{t('mobile.client.neat.badge')}</Text>
        </View>
      </View>
      <View style={styles.grid}>
        {neats?.map((neat) => (
          <View key={neat.id} style={styles.card}>
            <Pressable
              accessibilityRole={'checkbox'}
              accessibilityState={{ checked: logs.logs.some((log) => log.neatId === neat.id && log.done) }}
              onPress={() => logs.toggle(neat.id, !logs.logs.some((log) => log.neatId === neat.id && log.done))}
            >
              <Text style={styles.cardTitle}>{logs.logs.some((log) => log.neatId === neat.id && log.done) ? '✓' : '○'}</Text>
            </Pressable>
            <Pressable onPress={() => setSelected(neat)} style={styles.titleRow}>
              <Text style={styles.cardTitle}>{neatTitle(neat.title, steps, t)}</Text>
            </Pressable>
          </View>
        ))}
      </View>
      <NeatConceptModal onClose={() => setConceptOpen(false)} visible={conceptOpen} />
      <NeatActivityModal neat={selected} onClose={() => setSelected(null)} />
    </View>
  );
}

function neatTitle(
  title: string,
  steps: number | null,
  t: (key: string, values?: Record<string, unknown>) => string,
): string {
  if (stepsTarget(title) == null || steps == null) return title;
  return t('mobile.client.neat.stepsCount', { count: steps, title });
}

function NeatConceptModal(props: { onClose: () => void; visible: boolean }): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  return (
    <Modal animationType={'fade'} onRequestClose={props.onClose} transparent visible={props.visible}>
      <Pressable onPress={props.onClose} style={styles.overlay}>
        <Pressable onPress={(event) => event.stopPropagation()} style={styles.modalCard}>
          <Pressable onPress={props.onClose} style={styles.closeEmerald}>
            <Text style={styles.closeEmeraldText}>{CLOSE_ICON}</Text>
          </Pressable>
          <View style={styles.conceptHeader}>
            <View style={styles.conceptInfoBadge}>
              <Text style={styles.modalInfoIcon}>{INFO_ICON}</Text>
            </View>
            <View style={styles.modalTitleTexts}>
              <Text style={styles.modalTitle}>{t('mobile.client.neat.title')}</Text>
              <Text style={styles.modalSubtitle}>{t('mobile.client.neat.conceptKey')}</Text>
            </View>
          </View>
          <View style={styles.conceptDescBox}>
            <Text style={styles.fieldLabel}>{t('mobile.client.neat.descriptionLabel')}</Text>
            <Text style={styles.conceptSummary}>{t('mobile.client.neat.conceptSummary')}</Text>
          </View>
          <Text style={styles.conceptBody}>{t('mobile.client.neat.conceptBody')}</Text>
          <Pressable onPress={props.onClose} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>{t('mobile.client.neat.understood')}</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function NeatActivityModal(props: { neat: ClientRoutineNeat | null; onClose: () => void }): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const description = props.neat?.description?.trim() || t('mobile.client.neat.activityEmpty');
  return (
    <Modal animationType={'fade'} onRequestClose={props.onClose} transparent visible={props.neat != null}>
      <Pressable onPress={props.onClose} style={styles.overlay}>
        <Pressable onPress={(event) => event.stopPropagation()} style={styles.modalCard}>
          <Pressable onPress={props.onClose} style={styles.closeGray}>
            <Text style={styles.closeGrayText}>{CLOSE_ICON}</Text>
          </Pressable>
          <View style={styles.detailBadge}>
            <Text style={styles.detailBadgeText}>{t('mobile.client.neat.detailBadge')}</Text>
          </View>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>{t('mobile.client.neat.titleLabel')}</Text>
            <View style={styles.titleBox}>
              <Text style={styles.titleBoxText}>{props.neat?.title ?? t('mobile.client.neat.title')}</Text>
            </View>
          </View>
          <View style={styles.fieldGrow}>
            <Text style={styles.fieldLabel}>{t('mobile.client.neat.descriptionLabel')}</Text>
            <ScrollView style={styles.descScroll}>
              <View style={styles.descBox}>
                <Text style={styles.descBoxText}>{description}</Text>
              </View>
            </ScrollView>
          </View>
          <Pressable onPress={props.onClose} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>{t('mobile.client.neat.close')}</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const createSectionStyles = (t: MobileTheme) => ({
  section: { gap: 12, marginTop: 16 },
  header: {
    alignItems: 'center' as const,
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: 4,
  },
  titleRow: { alignItems: 'center' as const, flexDirection: 'row' as const, gap: 6 },
  title: {
    color: t.emerald,
    fontSize: 16,
    fontWeight: '800' as const,
    letterSpacing: 0.8,
    textTransform: 'uppercase' as const,
  },
  infoIcon: { color: t.emerald, fontSize: 15 },
  badge: {
    backgroundColor: t.emeraldSoft,
    borderColor: t.emerald,
    borderRadius: t.radiusFull,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: { color: t.success, fontSize: 11, fontWeight: '700' as const },
  grid: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 12 },
  card: {
    alignItems: 'center' as const,
    aspectRatio: 1,
    backgroundColor: t.bgCard,
    borderColor: t.emeraldSoft,
    borderRadius: t.radiusLg,
    borderWidth: 2,
    flexBasis: '30%' as const,
    flexGrow: 0,
    flexShrink: 0,
    justifyContent: 'center' as const,
    maxWidth: '32%' as const,
    minHeight: 95,
    paddingHorizontal: 10,
    paddingVertical: 12,
  },
  cardTitle: {
    color: t.textStrong,
    fontSize: 12,
    fontWeight: '700' as const,
    lineHeight: 16,
    textAlign: 'center' as const,
  },
});

const createModalStyles = (t: MobileTheme) => ({
  overlay: {
    alignItems: 'center' as const,
    backgroundColor: t.overlay,
    flex: 1,
    justifyContent: 'center' as const,
    padding: 24,
  },
  modalCard: {
    backgroundColor: t.bgCard,
    borderColor: t.emeraldSoft,
    borderRadius: 32,
    borderWidth: 1,
    gap: 16,
    padding: 24,
    width: '100%' as const,
  },
  closeEmerald: {
    alignItems: 'center' as const,
    backgroundColor: t.emeraldSoft,
    borderRadius: t.radiusFull,
    height: 32,
    justifyContent: 'center' as const,
    position: 'absolute' as const,
    right: 16,
    top: 16,
    width: 32,
    zIndex: 1,
  },
  closeEmeraldText: { color: t.emerald, fontSize: 14 },
  closeGray: {
    alignItems: 'center' as const,
    backgroundColor: t.bgSoft,
    borderRadius: t.radiusFull,
    height: 32,
    justifyContent: 'center' as const,
    position: 'absolute' as const,
    right: 16,
    top: 16,
    width: 32,
    zIndex: 1,
  },
  closeGrayText: { color: t.textMuted, fontSize: 14 },
  conceptHeader: { alignItems: 'center' as const, flexDirection: 'row' as const, gap: 10, paddingRight: 36 },
  conceptInfoBadge: {
    alignItems: 'center' as const,
    backgroundColor: t.emeraldSoft,
    borderRadius: t.radiusMd,
    height: 40,
    justifyContent: 'center' as const,
    width: 40,
  },
  modalInfoIcon: { color: t.emerald, fontSize: 18, fontWeight: '700' as const },
  modalTitleTexts: { flex: 1, gap: 2 },
  modalTitle: { color: t.emerald, fontSize: 20, fontWeight: '800' as const },
  modalSubtitle: { color: t.success, fontSize: 11, fontWeight: '600' as const },
  conceptDescBox: {
    backgroundColor: t.emeraldSoft,
    borderColor: t.emerald,
    borderRadius: t.radiusLg,
    borderWidth: 1,
    gap: 4,
    padding: 16,
  },
});

const createDetailStyles = (t: MobileTheme) => ({
  fieldLabel: {
    color: t.success,
    fontSize: 11,
    fontWeight: '800' as const,
    letterSpacing: 0.6,
    textTransform: 'uppercase' as const,
  },
  conceptSummary: { color: t.textStrong, fontSize: 14, fontWeight: '600' as const, lineHeight: 20 },
  conceptBody: { color: t.textMuted, fontSize: 12, lineHeight: 18 },
  primaryBtn: { alignItems: 'center' as const, backgroundColor: t.emeraldBg, borderRadius: t.radiusLg, paddingVertical: 14 },
  primaryBtnText: { color: t.textOnNavy, fontSize: 14, fontWeight: '700' as const },
  detailBadge: {
    alignSelf: 'flex-start' as const,
    backgroundColor: t.emeraldSoft,
    borderColor: t.emerald,
    borderRadius: t.radiusFull,
    borderWidth: 1,
    marginRight: 36,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  detailBadgeText: {
    color: t.success,
    fontSize: 11,
    fontWeight: '800' as const,
    letterSpacing: 0.6,
    textTransform: 'uppercase' as const,
  },
  field: { gap: 6 },
  fieldGrow: { gap: 6, maxHeight: 280 },
  titleBox: {
    backgroundColor: t.emeraldSoft,
    borderColor: t.emerald,
    borderRadius: t.radiusLg,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  titleBoxText: { color: t.textStrong, fontSize: 16, fontWeight: '800' as const },
  descScroll: { maxHeight: 240 },
  descBox: {
    backgroundColor: t.bgSoft,
    borderColor: t.border,
    borderRadius: t.radiusLg,
    borderWidth: 1,
    padding: 16,
  },
  descBoxText: { color: t.text, fontSize: 14, fontWeight: '500' as const, lineHeight: 22 },
});

const createStyles = (t: MobileTheme) => ({
  ...createSectionStyles(t),
  ...createModalStyles(t),
  ...createDetailStyles(t),
});
