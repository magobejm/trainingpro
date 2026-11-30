import React from 'react';
import type { BaseSyntheticEvent } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import type { BlockType, DraftSet } from '../../RoutinePlanner.types';
import {
  fromSetDisplayValue,
  toSetDisplayValue,
  setVariablesForType,
  type HeartRateBandKind,
  type SetVariableKey,
} from '@trainerpro/shared';
import { advancedTechniqueDisplayLabel } from './advanced-technique.i18n';
import { ACTION_COL_W, SERIES_COL_W, st } from './SeriesTable.styles';
import { SeriesTableBandCell } from './SeriesTableBandCell';
import { SeriesTableClockCell } from './SeriesTableClockCell';
import { SeriesTableNumericCell } from './SeriesTableNumericCell';
import { SelectCell } from './SeriesTable.select';
import { space } from '@trainerpro/ui';
import { VariableHint } from '../VariableHint';
import { GlossaryTermLink } from '../../../../features/help/HelpLinks';

interface ColDef {
  key: keyof DraftSet;
  label: string;
  width: number;
  numericOnly?: boolean;
  numericMode?: 'distance' | 'minutes';
  display?: (value: number) => number;
  store?: (value: number) => number;
  band?: HeartRateBandKind;
  isSelect?: boolean;
  selectOptions?: string[];
}

const BAND_KIND: Partial<Record<SetVariableKey, HeartRateBandKind>> = {
  fcMaxPct: 'percent',
  fcReservePct: 'percent',
  heartRate: 'heartRate',
};

const BAND_MAX: Partial<Record<SetVariableKey, keyof DraftSet>> = {
  fcMaxPct: 'fcMaxPctMax',
  fcReservePct: 'fcReservePctMax',
  heartRate: 'heartRateMax',
};

const ICON_TRASH = '🗑';
const ICON_REMOVE = '✕';
const ICON_COPY = '⟳';
const ICON_LOCK_ON = '🔒';
const ICON_LOCK_OFF = '🔓';

const VARIABLE_WIDTH: Record<SetVariableKey, number> = {
  distanceMeters: 115,
  durationSeconds: 210,
  fcMaxPct: 120,
  fcReservePct: 120,
  heartRate: 120,
  reps: 100,
  restSeconds: 210,
  rir: 70,
  rom: 90,
  rpe: 70,
  weightKg: 90,
};

const VARIABLE_LABEL_KEY: Record<SetVariableKey, string> = {
  distanceMeters: 'coach.routine.seriesTable.col.distanceMeters',
  durationSeconds: 'coach.routine.seriesTable.col.durationSeconds',
  fcMaxPct: 'coach.routine.seriesTable.col.fcMaxPct',
  fcReservePct: 'coach.routine.seriesTable.col.fcReservePct',
  heartRate: 'coach.routine.block.heartRate',
  reps: 'coach.routine.seriesTable.col.reps',
  restSeconds: 'coach.routine.block.rest',
  rir: 'coach.routine.block.rir',
  rom: 'coach.routine.seriesTable.col.rom',
  rpe: 'coach.routine.block.rpe',
  weightKg: 'coach.routine.block.weightKg',
};

function colsForType(t: (k: string) => string, type: BlockType): ColDef[] {
  const romOptions = [
    t('coach.routine.seriesTable.rom.full'),
    t('coach.routine.seriesTable.rom.partial'),
    t('coach.routine.seriesTable.rom.minimal'),
  ];
  return setVariablesForType(type).map((key) => {
    if (key === 'rom') {
      return {
        key: 'rom',
        label: t('coach.routine.seriesTable.col.rom'),
        width: VARIABLE_WIDTH.rom,
        isSelect: true,
        selectOptions: romOptions,
      };
    }
    return {
      key,
      label: t(VARIABLE_LABEL_KEY[key]),
      band: BAND_KIND[key],
      width: VARIABLE_WIDTH[key],
      numericMode: key === 'distanceMeters' ? 'distance' : undefined,
      display: (value) => toSetDisplayValue(type, key, value),
      store: (value) => fromSetDisplayValue(type, key, value),
    };
  });
}

interface SeriesTableProps {
  type: BlockType;
  sets: DraftSet[];
  lockedFields?: string[];
  advancedEnabled?: boolean;
  readOnly?: boolean;
  onUpdateSet: (index: number, patch: Partial<DraftSet>) => void;
  onRemoveSet: (index: number) => void;
  onCopyPrev: (index: number) => void;
  onOpenAdvanced: (index: number) => void;
  onRemoveAdvanced: (index: number) => void;
  onToggleLock: (fieldKey: string) => void;
  t: (k: string) => string;
}

export function SeriesTable({
  type,
  sets,
  lockedFields = [],
  advancedEnabled = false,
  readOnly = false,
  onUpdateSet,
  onRemoveSet,
  onCopyPrev,
  onOpenAdvanced,
  onRemoveAdvanced,
  onToggleLock,
  t,
}: SeriesTableProps) {
  const allCols = colsForType(t, type);
  const orderedCols = allCols;
  const tableWidth = ACTION_COL_W + SERIES_COL_W + orderedCols.reduce((sum, c) => sum + c.width + 8, 0);
  const phDash = t('coach.routine.seriesTable.placeholderDash');

  return (
    <ScrollView horizontal style={{ marginTop: space.sm }}>
      <View style={{ minWidth: tableWidth }}>
        <SeriesHeaderRow
          lockedFields={lockedFields}
          onToggleLock={onToggleLock}
          orderedCols={orderedCols}
          readOnly={readOnly}
          t={t}
        />
        {sets.map((set, idx) => (
          <SeriesDataRow
            key={idx}
            advancedEnabled={advancedEnabled}
            idx={idx}
            lockedFields={lockedFields}
            onCopyPrev={onCopyPrev}
            onOpenAdvanced={onOpenAdvanced}
            onRemoveAdvanced={onRemoveAdvanced}
            onRemoveSet={onRemoveSet}
            onUpdateSet={onUpdateSet}
            orderedCols={orderedCols}
            phDash={phDash}
            readOnly={readOnly}
            set={set}
            t={t}
          />
        ))}
      </View>
    </ScrollView>
  );
}

function SeriesHeaderRow({
  orderedCols,
  lockedFields,
  readOnly,
  onToggleLock,
  t,
}: {
  orderedCols: ColDef[];
  lockedFields: string[];
  readOnly: boolean;
  onToggleLock: (k: string) => void;
  t: (k: string) => string;
}) {
  return (
    <View style={[st.row, st.headerRow]}>
      <View style={{ width: ACTION_COL_W }} />
      <View style={[st.headerCell, { width: SERIES_COL_W }]}>
        <VariableHint id={'set'}>
          <Text style={st.headerText}>{t('coach.routine.seriesTable.seriesCol')}</Text>
        </VariableHint>
      </View>
      {orderedCols.map((col) => {
        const isLocked = lockedFields.includes(col.key as string);
        return (
          <View key={col.key as string} style={[st.headerCell, { width: col.width + 8 }]}>
            <VariableHint id={col.key as SetVariableKey}>
              <GlossaryTermLink term={String(col.key)}>
                <Text style={[st.headerText, isLocked && st.headerTextLocked]} numberOfLines={1}>
                  {col.label}
                </Text>
              </GlossaryTermLink>
            </VariableHint>
            {!readOnly && (
              <TouchableOpacity onPress={() => onToggleLock(col.key as string)} style={st.lockBtn}>
                <Text style={[st.lockIcon, isLocked && st.lockIconActive]}>{isLocked ? ICON_LOCK_ON : ICON_LOCK_OFF}</Text>
              </TouchableOpacity>
            )}
          </View>
        );
      })}
    </View>
  );
}

function SeriesDataRow({
  set,
  idx,
  orderedCols,
  lockedFields,
  readOnly,
  advancedEnabled,
  onRemoveSet,
  onOpenAdvanced,
  onRemoveAdvanced,
  onCopyPrev,
  onUpdateSet,
  phDash,
  t,
}: {
  set: DraftSet;
  idx: number;
  orderedCols: ColDef[];
  lockedFields: string[];
  readOnly: boolean;
  advancedEnabled: boolean;
  onRemoveSet: (i: number) => void;
  onOpenAdvanced: (i: number) => void;
  onRemoveAdvanced: (i: number) => void;
  onCopyPrev: (i: number) => void;
  onUpdateSet: (i: number, p: Partial<DraftSet>) => void;
  phDash: string;
  t: (k: string) => string;
}) {
  return (
    <View style={[st.row, idx % 2 === 0 ? st.rowEven : st.rowOdd]}>
      <SeriesRowActions idx={idx} onCopyPrev={onCopyPrev} onRemoveSet={onRemoveSet} readOnly={readOnly} />
      <SeriesRowNumberCell
        advancedEnabled={advancedEnabled}
        idx={idx}
        onOpenAdvanced={onOpenAdvanced}
        onRemoveAdvanced={onRemoveAdvanced}
        readOnly={readOnly}
        set={set}
        t={t}
      />
      <SeriesRowValueCells
        idx={idx}
        lockedFields={lockedFields}
        onUpdateSet={onUpdateSet}
        orderedCols={orderedCols}
        phDash={phDash}
        readOnly={readOnly}
        set={set}
        t={t}
      />
    </View>
  );
}

function SeriesRowActions({
  idx,
  readOnly,
  onCopyPrev,
  onRemoveSet,
}: {
  idx: number;
  readOnly: boolean;
  onCopyPrev: (i: number) => void;
  onRemoveSet: (i: number) => void;
}) {
  return (
    <View style={[st.actionCell, { width: ACTION_COL_W }]}>
      {!readOnly && idx > 0 ? (
        <TouchableOpacity onPress={() => onCopyPrev(idx)} style={st.actionBtn}>
          <Text style={st.copyIcon}>{ICON_COPY}</Text>
        </TouchableOpacity>
      ) : null}
      {!readOnly && (
        <TouchableOpacity onPress={() => onRemoveSet(idx)} style={st.actionBtn}>
          <Text style={st.actionIconRemove}>{ICON_TRASH}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

function SeriesRowNumberCell({
  set,
  idx,
  readOnly,
  advancedEnabled,
  onOpenAdvanced,
  onRemoveAdvanced,
  t,
}: {
  set: DraftSet;
  idx: number;
  readOnly: boolean;
  advancedEnabled: boolean;
  onOpenAdvanced: (i: number) => void;
  onRemoveAdvanced: (i: number) => void;
  t: (k: string) => string;
}) {
  const showAdvancedLabel = Boolean(set.advancedTechnique);
  const isSeriesClickable = (advancedEnabled && !readOnly) || (readOnly && showAdvancedLabel);

  return (
    <View style={[st.seriesCell, { width: SERIES_COL_W }]}>
      {isSeriesClickable ? (
        <TouchableOpacity style={st.seriesCellClickable} onPress={() => onOpenAdvanced(idx)}>
          <View style={[st.seriesNumberBtn, set.advancedTechnique ? st.seriesNumberBtnActive : null]}>
            <Text style={[st.seriesNumberBtnText, set.advancedTechnique ? st.seriesNumberBtnTextActive : null]}>
              {idx + 1}
            </Text>
          </View>
          {showAdvancedLabel ? (
            <View style={st.advancedLabelRow}>
              <Text style={st.advancedLabel} numberOfLines={1}>
                {advancedTechniqueDisplayLabel(set.advancedTechnique!, t)}
              </Text>
              {advancedEnabled && !readOnly ? (
                <TouchableOpacity
                  onPress={(e) => {
                    (e as BaseSyntheticEvent).stopPropagation?.();
                    onRemoveAdvanced(idx);
                  }}
                  hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                >
                  <Text style={st.advancedRemoveIcon}>{ICON_REMOVE}</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}
        </TouchableOpacity>
      ) : (
        <>
          <Text style={st.seriesNumber}>{idx + 1}</Text>
          {showAdvancedLabel ? (
            <View style={st.advancedLabelRow}>
              <Text style={st.advancedLabel} numberOfLines={1}>
                {advancedTechniqueDisplayLabel(set.advancedTechnique!, t)}
              </Text>
            </View>
          ) : null}
        </>
      )}
    </View>
  );
}

function bandValue(set: DraftSet, key: keyof DraftSet): number | undefined {
  const maxKey = BAND_MAX[key as SetVariableKey];
  return maxKey ? (set[maxKey] as number | undefined) : undefined;
}

function bandPatch(key: keyof DraftSet, band: { max: number | null; min: number | null }): Partial<DraftSet> {
  const maxKey = BAND_MAX[key as SetVariableKey];
  return {
    [key]: band.min ?? undefined,
    ...(maxKey ? { [maxKey]: band.max ?? undefined } : {}),
  };
}

function SeriesRowValueCells({
  set,
  idx,
  orderedCols,
  lockedFields,
  readOnly,
  onUpdateSet,
  phDash,
  t,
}: {
  set: DraftSet;
  idx: number;
  orderedCols: ColDef[];
  lockedFields: string[];
  readOnly: boolean;
  onUpdateSet: (i: number, p: Partial<DraftSet>) => void;
  phDash: string;
  t: (k: string) => string;
}) {
  return (
    <>
      {orderedCols.map((col) => {
        const isLocked = lockedFields.includes(col.key as string);
        return (
          <View key={col.key as string} style={[st.dataCell, { width: col.width + 8 }, isLocked && st.dataCellLocked]}>
            {isLocked ? null : col.isSelect ? (
              <SelectCell
                options={col.selectOptions ?? []}
                readOnly={readOnly}
                selectPlaceholder={t('coach.routine.seriesTable.selectPlaceholder')}
                value={(set[col.key] as string) ?? ''}
                onChange={(v) => onUpdateSet(idx, { [col.key]: v } as Partial<DraftSet>)}
              />
            ) : col.band ? (
              <SeriesTableBandCell
                kind={col.band}
                max={bandValue(set, col.key)}
                min={set[col.key] as number | undefined}
                onChange={(band) => onUpdateSet(idx, bandPatch(col.key, band))}
                placeholder={phDash}
                readOnly={readOnly}
              />
            ) : col.key === 'durationSeconds' || col.key === 'restSeconds' ? (
              <SeriesTableClockCell
                onChange={(v) => onUpdateSet(idx, { [col.key]: v } as Partial<DraftSet>)}
                placeholder={phDash}
                readOnly={readOnly}
                value={set[col.key] as number | undefined}
              />
            ) : (
              <SeriesTableNumericCell
                fieldKey={col.key}
                numericMode={col.numericMode}
                onChange={(v) => onUpdateSet(idx, { [col.key]: v == null ? v : (col.store?.(v) ?? v) } as Partial<DraftSet>)}
                placeholder={phDash}
                readOnly={readOnly}
                value={
                  set[col.key] == null ? undefined : (col.display?.(set[col.key] as number) ?? (set[col.key] as number))
                }
              />
            )}
          </View>
        );
      })}
    </>
  );
}
