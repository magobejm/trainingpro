import type { ClientRoutineDay, ClientRoutineExercise } from '../../data/hooks/useClientRoutineQuery';

export type ExerciseType = ClientRoutineExercise['type'];

export type TypeCount = {
  type: ExerciseType;
  count: number;
};

export type DayTypeStats = {
  total: number;
  dominantType: ExerciseType | null;
  byType: TypeCount[];
};

export type TypeBadgeTone = { bg: string; label: string; text: string };

const TYPE_BADGE_LIGHT: Record<ExerciseType, TypeBadgeTone> = {
  cardio: { bg: '#dbeafe', label: 'Cardio', text: '#1d4ed8' },
  isometric: { bg: '#ffedd5', label: 'Isométrico', text: '#9a3412' },
  mobility: { bg: '#d1fae5', label: 'Movilidad', text: '#047857' },
  plio: { bg: '#fef3c7', label: 'Pliométrico', text: '#92400e' },
  sport: { bg: '#ede9fe', label: 'Deporte', text: '#6d28d9' },
  strength: { bg: '#fce7f3', label: 'Fuerza', text: '#be185d' },
};

const TYPE_BADGE_DARK: Record<ExerciseType, TypeBadgeTone> = {
  cardio: { bg: '#172f50', label: 'Cardio', text: '#93c5fd' },
  isometric: { bg: '#431407', label: 'Isométrico', text: '#fdba74' },
  mobility: { bg: '#11372a', label: 'Movilidad', text: '#6ee7b7' },
  plio: { bg: '#422006', label: 'Pliométrico', text: '#fde047' },
  sport: { bg: '#2e1065', label: 'Deporte', text: '#c4b5fd' },
  strength: { bg: '#500724', label: 'Fuerza', text: '#f9a8d4' },
};

export const TYPE_BADGE: Record<ExerciseType, TypeBadgeTone> = TYPE_BADGE_LIGHT;

export function getTypeBadge(type: ExerciseType, isDark = false): TypeBadgeTone {
  return isDark ? TYPE_BADGE_DARK[type] : TYPE_BADGE_LIGHT[type];
}

const TYPE_ORDER: ExerciseType[] = ['strength', 'cardio', 'plio', 'mobility', 'isometric', 'sport'];

export function computeDayTypeStats(day: ClientRoutineDay): DayTypeStats {
  const counter = new Map<ExerciseType, number>();
  for (const ex of day.exercises) {
    counter.set(ex.type, (counter.get(ex.type) ?? 0) + 1);
  }
  const byType: TypeCount[] = TYPE_ORDER.filter((t) => counter.has(t)).map((t) => ({
    type: t,
    count: counter.get(t) ?? 0,
  }));
  let dominantType: ExerciseType | null = null;
  let dominantCount = 0;
  for (const tc of byType) {
    if (tc.count > dominantCount) {
      dominantType = tc.type;
      dominantCount = tc.count;
    }
  }
  return { total: day.exercises.length, dominantType, byType };
}

export function aggregateMicrocycleTypes(days: ClientRoutineDay[]): TypeCount[] {
  const counter = new Map<ExerciseType, number>();
  for (const day of days) {
    for (const ex of day.exercises) {
      counter.set(ex.type, (counter.get(ex.type) ?? 0) + 1);
    }
  }
  return TYPE_ORDER.filter((t) => counter.has(t)).map((t) => ({ type: t, count: counter.get(t) ?? 0 }));
}

export type WeekSlot = {
  weekdayIndex: number;
  day: ClientRoutineDay | null;
};

export function buildWeekSlots(days: ClientRoutineDay[], cycleLength: number): WeekSlot[] {
  const totalSlots = Math.max(7, Math.min(cycleLength, 14));
  const slots: WeekSlot[] = [];
  for (let i = 0; i < totalSlots; i++) {
    const matchedDay = days.find((d) => d.dayIndex - 1 === i) ?? null;
    slots.push({ weekdayIndex: i, day: matchedDay });
  }
  return slots;
}
