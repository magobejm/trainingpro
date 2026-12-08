import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Badge, Button, Modal, colors, fontSize, radius, space } from '@trainerpro/ui';
import { LoadingState } from '../../../../components/AsyncStatus';
import { useUnifiedExercisesQuery, type UnifiedExerciseItem } from '../../../../data/hooks/useUnifiedLibraryQuery';
import type { DraftBlock } from '../../RoutinePlanner.types';
import { UnifiedExerciseDetailModal } from '../../UnifiedExerciseDetailModal';
import { resolvePlaceholder } from '../LibraryMediaViewer';
import { matchUnifiedExercise, toBaseCategory } from './BlockDetailModal.logic';

const COVER_RESIZE_MODE = 'cover' as const;

type Props = { block: DraftBlock; visible: boolean; onClose: () => void };

function useBlockDetailLookup(
  block: DraftBlock,
  visible: boolean,
): { isLoading: boolean; item: UnifiedExerciseItem | null } {
  const baseCategory = toBaseCategory(block.type);
  const hasId = Boolean(block.libraryId);
  const byId = useUnifiedExercisesQuery({ baseCategory, id: block.libraryId }, { enabled: visible && hasId });
  const idMatch = hasId ? matchUnifiedExercise(byId.data ?? [], block) : null;
  const shouldSearchName = visible && Boolean(block.displayName.trim()) && (!hasId || (!byId.isLoading && !idMatch));
  const byName = useUnifiedExercisesQuery({ baseCategory, search: block.displayName }, { enabled: shouldSearchName });
  if (!visible) return { isLoading: false, item: null };
  if (idMatch) return { isLoading: false, item: idMatch };
  const nameMatch = matchUnifiedExercise(byName.data ?? [], block);
  if (nameMatch) return { isLoading: false, item: nameMatch };
  const loading = (hasId && byId.isLoading) || (shouldSearchName && byName.isLoading);
  return { isLoading: loading, item: null };
}

function BlockFallbackModal({ block, onClose }: { block: DraftBlock; onClose: () => void }) {
  const { t } = useTranslation();
  const placeholder = resolvePlaceholder(block.type);
  const notes = block.notes?.trim();
  return (
    <Modal
      closeLabel={t('common.close')}
      footer={<Button label={t('common.close')} onPress={onClose} variant="secondary" />}
      onClose={onClose}
      size="md"
      title={block.displayName}
      visible
    >
      <View style={styles.body}>
        <View style={styles.mediaBox}>
          <Image resizeMode={COVER_RESIZE_MODE} source={{ uri: placeholder }} style={styles.image} />
        </View>
        <View style={styles.row}>
          <Badge label={t(`coach.routine.blockType.${block.type}`)} tone="neutral" />
        </View>
        <Text style={styles.hint}>{t('coach.routine.block.detailNotLinked')}</Text>
        {notes ? (
          <View style={styles.notesBox}>
            <Text style={styles.notesLabel}>{t('coach.routine.block.trainerNote')}</Text>
            <Text style={styles.notesText}>{notes}</Text>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

export function BlockDetailModal({ block, visible, onClose }: Props) {
  const { t } = useTranslation();
  const { isLoading, item } = useBlockDetailLookup(block, visible);
  if (!visible) return null;
  if (item) return <UnifiedExerciseDetailModal item={item} onClose={onClose} visible />;
  if (isLoading) {
    return (
      <Modal closeLabel={t('common.close')} onClose={onClose} size="sm" title={block.displayName} visible>
        <LoadingState label={t('common.loading')} />
      </Modal>
    );
  }
  return <BlockFallbackModal block={block} onClose={onClose} />;
}

const styles = StyleSheet.create({
  body: { gap: space.md },
  hint: { color: colors.textMuted, fontSize: fontSize.sm, lineHeight: 20 },
  image: { height: '100%', width: '100%' },
  mediaBox: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    height: 180,
    overflow: 'hidden',
    width: '100%',
  },
  notesBox: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: space.xs,
    padding: space.md,
  },
  notesLabel: { color: colors.textMuted, fontSize: fontSize.xs, fontWeight: '700' },
  notesText: { color: colors.text, fontSize: fontSize.sm, lineHeight: 20 },
  row: { alignItems: 'flex-start', flexDirection: 'row' },
});
