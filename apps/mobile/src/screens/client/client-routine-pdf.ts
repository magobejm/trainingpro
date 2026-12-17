import {
  formatClock,
  formatHeartRateBand,
  setVariablesForType,
  toSetDisplayValue,
  type SetVariableKey,
} from '@trainerpro/shared';
import type { ClientRoutineWarmup, SessionItem } from '@trainerpro/shared';
import type { ClientRoutineDay, ClientRoutineExercise, ClientRoutineSet } from '../../data/hooks/useClientRoutineQuery';
import { escapeCoachHtml } from '../../features/coach/coach-document';

export type RoutinePdfTranslate = (key: string, options?: Record<string, unknown>) => string;

const UNITS: Partial<Record<SetVariableKey, string>> = {
  distanceMeters: 'km',
  fcMaxPct: '%',
  fcReservePct: '%',
  heartRate: 'bpm',
  weightKg: 'kg',
};

export function clientRoutinePdfHtml(day: ClientRoutineDay, t: RoutinePdfTranslate, generatedOn: string): string {
  const generated = escapeCoachHtml(t('mobile.client.routinePdf.generatedOn', { date: generatedOn }));
  const notes = day.notes ? `<p>${escapeCoachHtml(day.notes)}</p>` : '';
  const warmups = (day.warmups ?? []).map((warmup) => warmupSection(warmup, t)).join('');
  const exercises = exerciseSections(day.exercises, t);
  return documentHtml(day.title, `<p>${generated}</p>${notes}${warmups}${exercises}`);
}

export function sessionToRoutineDay(input: {
  dayTitle: string;
  exercises: SessionItem[];
  id?: string;
  notes?: null | string;
  warmups?: ClientRoutineWarmup[];
}): ClientRoutineDay {
  return {
    dayIndex: 1,
    exercises: input.exercises.map(toRoutineExercise),
    id: input.id ?? 'session',
    notes: input.notes ?? null,
    title: input.dayTitle,
    warmups: input.warmups,
  };
}

function toRoutineExercise(item: SessionItem): ClientRoutineExercise {
  const strength = item.type === 'strength' ? item : null;
  const setsPlanned = 'setsPlanned' in item ? item.setsPlanned : 'roundsPlanned' in item ? item.roundsPlanned : null;
  return {
    coachInstructions: item.coachInstructions,
    displayName: item.displayName,
    groupId: item.groupId,
    groupType: item.groupType,
    id: item.id,
    lockedFields: item.lockedFields,
    mediaUrl: null,
    notes: item.notes,
    repsMax: strength?.repsMax ?? null,
    repsMin: strength?.repsMin ?? null,
    restSeconds: 'restSeconds' in item ? item.restSeconds : null,
    sets: item.plannedSets,
    setsPlanned,
    sortOrder: item.sortOrder,
    targetRir: strength?.targetRir ?? null,
    targetRpe: item.targetRpe,
    type: item.type,
    youtubeUrl: item.youtubeUrl,
  };
}

function warmupSection(
  warmup: { description: null | string; exercises: ClientRoutineExercise[]; name: string },
  t: RoutinePdfTranslate,
): string {
  const description = warmup.description ? `<p>${escapeCoachHtml(warmup.description)}</p>` : '';
  const heading = `${escapeCoachHtml(t('mobile.client.routinePdf.warmup'))}: ${escapeCoachHtml(warmup.name)}`;
  const exercises = exerciseSections(warmup.exercises, t);
  return `<section><h2>${heading}</h2>${description}${exercises}</section>`;
}

function exerciseSections(exercises: ClientRoutineExercise[], t: RoutinePdfTranslate): string {
  const sorted = [...exercises].sort((a, b) => a.sortOrder - b.sortOrder);
  let html = '';
  let openGroup: string | null = null;
  for (const exercise of sorted) {
    if (exercise.groupId && exercise.groupType && exercise.groupId !== openGroup) {
      const key =
        exercise.groupType === 'SUPERSET' ? 'mobile.client.routinePdf.superset' : 'mobile.client.routinePdf.circuit';
      html += `<h3>${escapeCoachHtml(t(key))}</h3>`;
      openGroup = exercise.groupId;
    }
    if (!exercise.groupId) openGroup = null;
    html += exerciseSection(exercise, t);
  }
  return html;
}

function exerciseSection(exercise: ClientRoutineExercise, t: RoutinePdfTranslate): string {
  const paragraphs = [exercise.notes, exercise.coachInstructions, repRange(exercise, t), totalTime(exercise, t)].filter(
    (line): line is string => Boolean(line),
  );
  const intro = paragraphs.map((line) => `<p>${escapeCoachHtml(line)}</p>`).join('');
  const table = setTable(exercise, t);
  return `<section><h3>${escapeCoachHtml(exercise.displayName)}</h3>${intro}${table}</section>`;
}

function repRange(exercise: ClientRoutineExercise, t: RoutinePdfTranslate): string | null {
  if (exercise.repsMin == null && exercise.repsMax == null) return null;
  const range = [exercise.repsMin, exercise.repsMax].filter((value) => value != null).join('-');
  return `${t('mobile.client.routinePdf.repsRange')}: ${range}`;
}

function totalTime(exercise: ClientRoutineExercise, t: RoutinePdfTranslate): string | null {
  if (exercise.type === 'cardio' || exercise.type === 'sport') return null;
  const seconds = exercise.sets.reduce((sum, set) => sum + (set.durationSeconds ?? 0), 0);
  if (seconds <= 0) return null;
  return `${t('mobile.client.routinePdf.totalTime')}: ${formatClock(seconds)}`;
}

function setTable(exercise: ClientRoutineExercise, t: RoutinePdfTranslate): string {
  const columns = visibleColumns(exercise);
  if (exercise.sets.length === 0) return `<p>${escapeCoachHtml(t('mobile.client.routinePdf.noSets'))}</p>`;
  const head = [t('mobile.client.routinePdf.set'), ...columns.map((column) => columnLabel(column, t))];
  const rows = [...exercise.sets]
    .sort((a, b) => a.setIndex - b.setIndex)
    .map((set) => [String(set.setIndex + 1), ...columns.map((column) => cellValue(exercise, set, column, t))]);
  return `<table><thead><tr>${head.map((cell) => `<th>${escapeCoachHtml(cell)}</th>`).join('')}</tr></thead><tbody>${rows
    .map((row) => `<tr>${row.map((cell) => `<td>${escapeCoachHtml(cell)}</td>`).join('')}</tr>`)
    .join('')}</tbody></table>`;
}

function visibleColumns(exercise: ClientRoutineExercise): Array<SetVariableKey | 'advancedTechnique' | 'note'> {
  const locked = new Set(exercise.lockedFields ?? []);
  const allowed = setVariablesForType(exercise.type).filter((key) => !locked.has(key));
  const columns: Array<SetVariableKey | 'advancedTechnique' | 'note'> = allowed.filter((key) =>
    exercise.sets.some((set) => present(setValue(exercise, set, key))),
  );
  if (exercise.sets.some((set) => present(set.advancedTechnique))) columns.push('advancedTechnique');
  if (exercise.sets.some((set) => present(set.note))) columns.push('note');
  return columns;
}

function columnLabel(column: SetVariableKey | 'advancedTechnique' | 'note', t: RoutinePdfTranslate): string {
  const unit = column in UNITS ? UNITS[column as SetVariableKey] : undefined;
  const label = t(`mobile.client.routinePdf.${column}`);
  return unit ? `${label} (${unit})` : label;
}

function cellValue(
  exercise: ClientRoutineExercise,
  set: ClientRoutineSet,
  column: SetVariableKey | 'advancedTechnique' | 'note',
  t: RoutinePdfTranslate,
): string {
  if (column === 'advancedTechnique') {
    if (!set.advancedTechnique) return '—';
    const key = `coach.routine.advancedTechnique.${set.advancedTechnique}`;
    const label = t(key);
    return label === key ? set.advancedTechnique : label;
  }
  if (column === 'note') return set.note ?? '—';
  const value = setValue(exercise, set, column);
  return value == null || value === '' ? '—' : String(value);
}

function setValue(exercise: ClientRoutineExercise, set: ClientRoutineSet, key: SetVariableKey): number | string | null {
  if (key === 'fcMaxPct' || key === 'fcReservePct' || key === 'heartRate') {
    const max = key === 'fcMaxPct' ? set.fcMaxPctMax : key === 'fcReservePct' ? set.fcReservePctMax : set.heartRateMax;
    return formatHeartRateBand(set[key], max) || null;
  }
  if ((key === 'durationSeconds' || key === 'restSeconds') && typeof set[key] === 'number') return formatClock(set[key]);
  const raw = set[key];
  if (typeof raw === 'number') return toSetDisplayValue(exercise.type, key, raw);
  return raw ?? null;
}

function documentHtml(title: string, body: string): string {
  return (
    '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' +
    escapeCoachHtml(title) +
    '</title><style>body{font:15px system-ui,sans-serif;color:#172554;padding:32px;line-height:1.5}h1{color:#1d4ed8}section{break-inside:avoid;margin:24px 0}h2,h3{border-bottom:1px solid #bfdbfe;padding-bottom:8px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #bfdbfe;padding:6px;text-align:left}p{margin:6px 0}@page{margin:18mm}</style></head><body><h1>' +
    escapeCoachHtml(title) +
    '</h1>' +
    body +
    '</body></html>'
  );
}

function present(value: unknown): boolean {
  return value !== undefined && value !== null && value !== '';
}
