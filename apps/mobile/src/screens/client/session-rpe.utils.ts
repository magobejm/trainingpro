export const SHORT_WORKOUT_SECONDS = 20 * 60;
export const DEFAULT_SESSION_RPE = 7.5;
export const SESSION_RPE_STEP = 0.5;
export const SESSION_RPE_MIN = 1;
export const SESSION_RPE_MAX = 10;

export const SESSION_RPE_STEPS: number[] = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10];

export type SessionRpeBandKey = 'easy' | 'extremelyHard' | 'hard' | 'max' | 'moderate' | 'veryEasy' | 'veryHard';

export type SessionRpeBand = {
  bg: string;
  border: string;
  key: SessionRpeBandKey;
  text: string;
};

export function clampSessionRpe(value: number): number {
  const snapped = Math.round(value / SESSION_RPE_STEP) * SESSION_RPE_STEP;
  const clamped = Math.min(SESSION_RPE_MAX, Math.max(SESSION_RPE_MIN, snapped));
  return Number(clamped.toFixed(1));
}

export function formatSessionRpe(value: number): string {
  const rpe = clampSessionRpe(value);
  return Number.isInteger(rpe) ? String(rpe) : rpe.toFixed(1);
}

export function sessionRpeBand(value: number, isDark = false): SessionRpeBand {
  const rpe = clampSessionRpe(value);
  if (isDark) {
    if (rpe <= 2) return { key: 'veryEasy', bg: '#0c2e24', border: '#065f46', text: '#6ee7b7' };
    if (rpe <= 3.5) return { key: 'easy', bg: '#102b19', border: '#166534', text: '#86efac' };
    if (rpe <= 5.5) return { key: 'moderate', bg: '#142645', border: '#1d4ed8', text: '#93c5fd' };
    if (rpe <= 7) return { key: 'hard', bg: '#38250a', border: '#92400e', text: '#fde68a' };
    if (rpe <= 8.5) return { key: 'veryHard', bg: '#3b1c0c', border: '#9a3412', text: '#fdba74' };
    if (rpe <= 9.5) return { key: 'extremelyHard', bg: '#3d1522', border: '#9f1239', text: '#fda4af' };
    return { key: 'max', bg: '#3d151b', border: '#991b1b', text: '#fca5a5' };
  }
  if (rpe <= 2) return { key: 'veryEasy', bg: '#ecfdf5', border: '#a7f3d0', text: '#047857' };
  if (rpe <= 3.5) return { key: 'easy', bg: '#f0fdf4', border: '#bbf7d0', text: '#15803d' };
  if (rpe <= 5.5) return { key: 'moderate', bg: '#eff6ff', border: '#bfdbfe', text: '#1d4ed8' };
  if (rpe <= 7) return { key: 'hard', bg: '#fffbeb', border: '#fde68a', text: '#b45309' };
  if (rpe <= 8.5) return { key: 'veryHard', bg: '#fff7ed', border: '#fed7aa', text: '#c2410c' };
  if (rpe <= 9.5) return { key: 'extremelyHard', bg: '#fff1f2', border: '#fecdd3', text: '#be123c' };
  return { key: 'max', bg: '#fef2f2', border: '#fecaca', text: '#b91c1c' };
}

export type FinishSessionPayload = {
  comment: string | null;
  isIncomplete: false;
  postFatigue: null;
  postMood: null;
  postPain: null;
  sessionRpe: number | null;
};

export const SESSION_COMMENT_MAX_CHARS = 2000;

export function cleanSessionComment(value: string | null | undefined): string | null {
  const text = (value ?? '').trim().slice(0, SESSION_COMMENT_MAX_CHARS);
  return text.length > 0 ? text : null;
}

/** El RPE y el comentario son opcionales: omitirlos termina la sesión igualmente. */
export function finishSessionWithRpePayload(value: number | null, comment?: string | null): FinishSessionPayload {
  return {
    comment: cleanSessionComment(comment),
    isIncomplete: false,
    postFatigue: null,
    postMood: null,
    postPain: null,
    sessionRpe: value == null ? null : clampSessionRpe(value),
  };
}

export function finishSessionBody(
  sessionRpe: number | null,
  performedDurationSeconds: number | null,
  finishedAt?: string | null,
  comment?: string | null,
): FinishSessionPayload & { finishedAt?: string; performedDurationSeconds: number | null } {
  return {
    ...finishSessionWithRpePayload(sessionRpe, comment),
    ...(finishedAt ? { finishedAt } : {}),
    performedDurationSeconds,
  };
}
export function formatSessionRpeChatNotice(value: number, label: string): string {
  return `RPE de la sesión registrado: ${formatSessionRpe(value)}/10 (${label}).`;
}

export function isShortWorkout(durationSeconds: number | null): boolean {
  if (durationSeconds == null) return false;
  return durationSeconds < SHORT_WORKOUT_SECONDS;
}

/** Capture once before opening the final RPE sheet; this value travels in the persisted finish operation. */
export function freezeWorkoutDuration(
  session: { startedAt: string | null; performedDurationSeconds?: number | null },
  now = Date.now(),
): number | null {
  if (session.performedDurationSeconds != null) return session.performedDurationSeconds;
  if (!session.startedAt) return null;
  const start = Date.parse(session.startedAt);
  if (!Number.isFinite(start)) return null;
  return Math.min(604800, Math.max(0, Math.floor((now - start) / 1000)));
}
