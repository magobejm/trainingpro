import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import type { TFunction } from 'i18next';
import { BarsChart } from '@trainerpro/ui';
import { progressRecordsResponseSchema, type ProgressRecordsResponse } from '@trainerpro/shared';
import { createApiClient, type ActiveRole } from '../../data/api-client';
import { useAuthStore } from '../../store/auth.store';
import { useUnitPreferences } from '../../store/client-preferences.store';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import { kgToDisplayWeight, weightUnitLabel, type WeightUnit } from '../../utils/units';
import { formatSummaryWeight } from './workout-summary';
import { flattenExercises } from './records-view';

type ExerciseType = 'strength' | 'cardio' | 'plio' | 'mobility' | 'isometric' | 'sport';
type Performed = Record<ExerciseType, Array<{ id: string; name: string }>>;
const MAX_BARS = 6;

function formatBarLabel(date: string): string {
  return `${date.slice(8, 10)}/${date.slice(5, 7)}`;
}

type ExercisePoint = { e1rm: number | null; sessionDate: string };

export function ClientRecordsPanel(props: { t: TFunction }): React.JSX.Element {
  const { weightUnit } = useUnitPreferences();
  const range = useMemo(() => yearRange(), []);
  const records = useProgressGet<ProgressRecordsResponse>('/progress/records', range, progressRecordsResponseSchema);
  const performed = useProgressGet<Performed>('/progress/performed-exercises', range);
  const options = useMemo(() => flattenExercises(performed.data), [performed.data]);
  const [selected, setSelected] = useState<string | null>(null);
  const exercise = options.find((option) => option.id === selected) ?? options[0] ?? null;
  const points = useExercisePoints(exercise, range);
  return (
    <View style={{ gap: 12, width: '100%' }}>
      <RecordList records={records.data?.records ?? []} t={props.t} weightUnit={weightUnit} />
      <ExercisePicker onSelect={setSelected} options={options} selectedId={exercise?.id ?? null} />
      <BarsChart
        bars={points.slice(-MAX_BARS).map((point) => ({
          id: point.sessionDate,
          label: formatBarLabel(point.sessionDate),
          value: kgToDisplayWeight(point.e1rm, weightUnit, 1) ?? 0,
        }))}
        emptyLabel={props.t('client.progress.empty')}
        title={props.t('client.progress.e1rmChart')}
      />
    </View>
  );
}

function latestPerExercise(records: ProgressRecordsResponse['records']): ProgressRecordsResponse['records'] {
  const latest = new Map<string, ProgressRecordsResponse['records'][number]>();
  for (const record of records) {
    const current = latest.get(record.exerciseId);
    const newer =
      !current ||
      record.sessionDate > current.sessionDate ||
      (record.sessionDate === current.sessionDate && record.e1rm > current.e1rm);
    if (newer) latest.set(record.exerciseId, record);
  }
  return [...latest.values()].sort((left, right) => right.sessionDate.localeCompare(left.sessionDate));
}

function RecordList(props: {
  records: ProgressRecordsResponse['records'];
  t: TFunction;
  weightUnit: WeightUnit;
}): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  const records = latestPerExercise(props.records);
  const unit = weightUnitLabel(props.weightUnit);
  if (records.length === 0) return <Text style={styles.empty}>{props.t('client.progress.recordsEmpty')}</Text>;
  return (
    <View style={styles.list}>
      {records.map((record) => (
        <View key={record.exerciseId} style={styles.recordCard}>
          <View style={styles.recordCopy}>
            <Text numberOfLines={2} style={styles.recordName}>
              {record.exerciseName}
            </Text>
            <Text style={styles.recordDate}>{record.sessionDate}</Text>
          </View>
          <Text style={styles.recordValue}>
            {props.t('client.progress.recordValue', {
              e1rm: formatSummaryWeight(record.e1rm, props.weightUnit),
              unit,
            })}
          </Text>
        </View>
      ))}
    </View>
  );
}

function ExercisePicker(props: {
  onSelect: (id: string) => void;
  options: Array<{ id: string; name: string; type: ExerciseType }>;
  selectedId: string | null;
}): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.picker}>
      {props.options.map((option) => {
        const selected = option.id === props.selectedId;
        return (
          <Pressable
            accessibilityRole={'button'}
            key={`${option.type}:${option.id}`}
            onPress={() => props.onSelect(option.id)}
            style={[styles.chip, selected && styles.chipOn]}
          >
            <Text style={[styles.chipText, selected && styles.chipTextOn]}>{option.name}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function useExercisePoints(
  exercise: { id: string; type: ExerciseType } | null,
  range: { from: string; to: string },
): ExercisePoint[] {
  const query = useProgressGet<ExercisePoint[]>(
    exercise ? `/progress/exercise?exerciseId=${exercise.id}&exerciseType=${exercise.type}` : null,
    range,
  );
  return (query.data ?? []).filter((point) => point.e1rm != null);
}

function useProgressGet<T>(
  path: string | null,
  range: { from: string; to: string },
  schema?: { safeParse: (value: unknown) => { data?: T; success: boolean } },
) {
  const accessToken = useAuthStore((state) => state.accessToken);
  const activeRole = useAuthStore((state) => state.activeRole);
  return useQuery({
    enabled: Boolean(path && accessToken && activeRole),
    queryFn: () => fetchProgress<T>(accessToken ?? '', activeRole ?? 'client', path ?? '', range, schema),
    queryKey: ['progress', path, range.from, range.to, activeRole],
  });
}

function fetchProgress<T>(
  accessToken: string,
  activeRole: ActiveRole,
  path: string,
  range: { from: string; to: string },
  schema?: { safeParse: (value: unknown) => { data?: T; success: boolean } },
): Promise<T> {
  const separator = path.includes('?') ? '&' : '?';
  const client = createApiClient({ accessToken, activeRole });
  const url = `${path}${separator}from=${range.from}&to=${range.to}`;
  return schema ? (client.getParsed(url, schema as never) as Promise<T>) : client.get<T>(url);
}

function yearRange(): { from: string; to: string } {
  const to = new Date();
  const from = new Date(to);
  from.setDate(from.getDate() - 365);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

const createStyles = (t: MobileTheme) => ({
  chip: { backgroundColor: t.bgCard, borderRadius: t.radiusFull, paddingHorizontal: 12, paddingVertical: 8 },
  chipOn: { backgroundColor: t.accentSoft },
  chipText: { color: t.textStrong, fontWeight: '700' as const },
  chipTextOn: { color: t.accentText },
  empty: { color: t.textMuted },
  list: { gap: 8 },
  picker: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 8 },
  recordCard: {
    alignItems: 'center' as const,
    backgroundColor: t.bgCard,
    borderColor: t.border,
    borderRadius: t.radiusMd,
    borderWidth: 1,
    flexDirection: 'row' as const,
    gap: 12,
    padding: 12,
  },
  recordCopy: { flex: 1, gap: 2, minWidth: 0 },
  recordDate: { color: t.textMuted, fontSize: 12 },
  recordName: { color: t.textStrong, fontSize: 15, fontWeight: '700' as const },
  recordValue: { color: t.accentText, fontSize: 18, fontWeight: '800' as const },
});
