import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, colors, fontSize, space } from '@trainerpro/ui';
import { FolderTabs } from '../../../../components/FolderTabs';
import type { BlockPick } from '../../RoutinePlanner.helpers';
import type { DraftBlock, DraftDay } from '../../RoutinePlanner.types';

export type CopyControls = {
  count: number;
  mode: boolean;
  onCancel: () => void;
  onPaste: () => void;
  onToggleMode: () => void;
  onTogglePick: (dayId: string, blockId: string) => void;
  picks: BlockPick[];
};

export function groupMarker(day: DraftDay, block: DraftBlock): string | undefined {
  if (!block.groupId) return undefined;
  const groups = day.groups ?? [];
  const index = groups.findIndex((group) => group.id === block.groupId);
  if (index < 0) return undefined;
  return `${groups[index]?.groupType === 'SUPERSET' ? 'S' : 'C'}${index + 1}`;
}

export function BlockTabs(props: {
  activeId: string;
  checkedIds: string[] | null;
  day: DraftDay;
  dayIdx: number;
  onReorder?: (from: number, to: number) => void;
  onSelect: (blockId: string) => void;
}): React.JSX.Element {
  const { t } = useTranslation();
  return (
    <FolderTabs
      activeId={props.activeId}
      ariaLabel={t('coach.routine.blockTabs.aria')}
      compact
      dragPayload={props.onReorder ? (blockIdx) => JSON.stringify({ blockIdx, dayIdx: props.dayIdx }) : undefined}
      onReorder={props.onReorder}
      onSelect={(id) => props.onSelect(id)}
      tabs={props.day.blocks.map((block, index) => ({
        checked: props.checkedIds ? props.checkedIds.includes(block.id) : null,
        id: block.id,
        label: block.displayName || t('coach.routine.blockTabs.unnamed'),
        marker: groupMarker(props.day, block),
        number: String(index + 1),
      }))}
      testID="block-tabs"
    />
  );
}

export function CopyBar(props: { copy: CopyControls }): React.JSX.Element {
  const { t } = useTranslation();
  const { copy } = props;
  return (
    <View style={{ gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.sm }}>
      <View style={{ alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <Button
          label={copy.mode ? t('coach.routine.copy.cancel') : t('coach.routine.copy.start')}
          onPress={copy.onToggleMode}
          size="sm"
          variant="secondary"
        />
        <Button
          disabled={copy.count === 0}
          label={t('coach.routine.copy.paste', { count: copy.count })}
          onPress={copy.onPaste}
          size="sm"
        />
      </View>
      {copy.mode ? (
        <View style={{ backgroundColor: colors.primarySoft, borderRadius: 8, padding: space.sm }}>
          <Text style={{ color: colors.primary, fontSize: fontSize.xs }}>
            {t('coach.routine.copy.hint', { count: copy.count })}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
