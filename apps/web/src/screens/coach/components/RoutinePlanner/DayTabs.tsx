import React from 'react';
import { FolderTabs } from '../../../../components/FolderTabs';

interface DayTabsProps {
  days: {
    id: string;
    title: string;
    blockCount?: number;
  }[];
  activeIdx: number;
  onSelect: (i: number) => void;
  onAdd: () => void;
  onMoveBlockToDay?: (fromDayIdx: number, blockIdx: number, toDayIdx: number) => void;
  readOnly: boolean;
  t: (k: string, options?: Record<string, unknown>) => string;
  addLabelKey?: string;
}

export function DayTabs({
  days,
  activeIdx,
  onSelect,
  onAdd,
  onMoveBlockToDay,
  readOnly,
  t,
  addLabelKey = 'coach.routine.addDay',
}: DayTabsProps) {
  return (
    <FolderTabs
      activeId={days[activeIdx]?.id ?? ''}
      addLabel={t(addLabelKey)}
      ariaLabel={t('coach.routine.dayTabs.aria')}
      onAdd={readOnly ? undefined : onAdd}
      onForeignDrop={(toIdx, raw) => {
        const source = parseDropSource(raw);
        if (readOnly || !source || !onMoveBlockToDay || source.dayIdx === toIdx) return;
        onMoveBlockToDay(source.dayIdx, source.blockIdx, toIdx);
      }}
      onSelect={(_id, index) => onSelect(index)}
      tabs={days.map((day, index) => ({
        id: day.id,
        label: day.title.trim() || `${t('coach.routine.dayPrefix')} ${index + 1}`,
        number: String(index + 1).padStart(2, '0'),
        sub: day.blockCount === undefined ? undefined : t('coach.routine.dayTabs.count', { count: day.blockCount }),
      }))}
      testID="day-tabs"
    />
  );
}

function parseDropSource(raw: string): null | { blockIdx: number; dayIdx: number } {
  try {
    const value = JSON.parse(raw) as { blockIdx?: unknown; dayIdx?: unknown };
    if (typeof value.blockIdx !== 'number' || typeof value.dayIdx !== 'number') return null;
    return { blockIdx: value.blockIdx, dayIdx: value.dayIdx };
  } catch {
    return null;
  }
}
