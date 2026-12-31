import { describe, expect, it } from 'vitest';
import type { AdherenceResult } from '../../../data/hooks/useAdherenceQuery';
import { adherenceCutoffLabel, adherenceLines, formatAdherencePercent } from './adherence-presentation';

const t = (key: string, options?: Record<string, string | number>): string => {
  if (key === 'training.adherence.cutoff') return `Hasta ${options?.cutoff} · hoy excluido`;
  if (key === 'training.adherence.formula') return `Corte: ${options?.cutoff}`;
  if (key === 'training.adherence.title') return 'Adherencia calculada';
  if (key === 'training.adherence.empty') return 'Sin entrenamientos';
  if (key === 'training.adherence.unplanned') return `Sin agenda: ${options?.count}`;
  return key;
};

const result: AdherenceResult = {
  assigned: true,
  from: '2026-09-24',
  to: '2026-12-23',
  cutoffDate: '2026-12-22',
  percent: 19.2,
  plannedCount: 26,
  counts: { done: 5, incomplete: 0, skipped: 0, pending: 21, in_progress: 0 },
  unplannedSessionsCount: 0,
  neat: { done: 1, expected: 54, percent: 1.85 },
};

describe('adherence presentation', () => {
  it('formats the cutoff as a locale date instead of ISO', () => {
    const label = adherenceCutoffLabel(result.cutoffDate, t, 'es');
    expect(label).not.toContain('2026-12-22');
    expect(label.toLowerCase()).toContain('dic');
    expect(label).toContain('2026');
  });

  it('formats adherence and NEAT percents with a Spanish decimal comma', () => {
    expect(formatAdherencePercent(19.2, 'es-ES')).toBe('19,2');
    expect(formatAdherencePercent(1.85, 'es-ES')).toBe('1,9');
    expect(formatAdherencePercent(16, 'es-ES')).toBe('16');
  });

  it('keeps PDF adherence lines free of ISO cutoff and dotted percents', () => {
    const lines = adherenceLines(result, t, 'es');
    expect(lines.join(' ')).not.toContain('2026-12-22');
    expect(lines[0]).toContain('19,2%');
    expect(lines[0]).not.toContain('19.2%');
  });
});
