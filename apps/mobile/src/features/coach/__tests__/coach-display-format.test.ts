import { coachWorkspaceLocale } from '../../../i18n/coach-workspace.locale';
import { adherenceText } from '../coach-outcome-presentation';
import {
  coachDateFilterLabels,
  formatCoachMeasureValue,
  formatCoachRoutineOption,
  formatCoachWeekLabel,
  formatTriageFollowupDetail,
  formatTriageReportWeek,
  formatTriageSeverity,
} from '../coach-display-format';
import { formatBarsChartValue } from '../../../../../../packages/ui/src/components/Charts/bars-chart-format';

const t = (key: string, options?: Record<string, string | number>) => {
  const es = coachWorkspaceLocale('es');
  if (key.startsWith('coachWorkspace.')) return es[key] ?? key;
  if (key === 'training.adherence.formula') return `Corte: ${options?.cutoff}`;
  if (key === 'training.adherence.title') return 'Adherencia calculada';
  if (key === 'training.adherence.neat') return `NEAT: ${options?.percent}%`;
  return key + JSON.stringify(options ?? {});
};

describe('coach mobile display format', () => {
  it('translates overdue severity instead of showing HIGH or MEDIUM', () => {
    expect(formatTriageSeverity('HIGH', t)).toBe('Alta');
    expect(formatTriageSeverity('MEDIUM', t)).toBe('Media');
    expect(formatTriageSeverity('HIGH', t)).not.toBe('HIGH');
  });

  it('formats report weeks and follow-up dates in Spanish', () => {
    expect(formatTriageReportWeek('2026-11-16')).not.toBe('2026-11-16');
    expect(formatTriageReportWeek('2026-11-16').toLowerCase()).toContain('nov');
    expect(formatTriageFollowupDetail('2026-12-22', 'Llamar')).not.toContain('2026-12-22');
    expect(formatTriageFollowupDetail('2026-12-22', 'Llamar').toLowerCase()).toContain('dic');
  });

  it('formats adherence cutoff and percents for the coach progress screen', () => {
    const lines = adherenceText(
      {
        cutoffDate: '2026-12-22',
        percent: 16.7,
        plannedCount: 12,
        counts: { done: 2, incomplete: 0, skipped: 0, pending: 10, in_progress: 0 },
        unplannedSessionsCount: 0,
        neat: { done: 1, expected: 54, percent: 1.85 },
      },
      t,
    );
    expect(lines.join(' ')).not.toContain('2026-12-22');
    expect(lines[0]).toContain('16,7%');
    expect(lines.join(' ')).toContain('1,9%');
    expect(lines.join(' ')).not.toContain('16.7%');
  });

  it('shows measure values with a Spanish decimal comma', () => {
    expect(formatCoachMeasureValue(68.5)).toBe('68,5');
    expect(formatCoachMeasureValue(null)).toBe('—');
  });

  it('humanizes routine filter names and week chart labels', () => {
    expect(formatCoachRoutineOption('rutina_1')).toBe('Rutina 1');
    expect(formatCoachWeekLabel('2026-09-21')).not.toBe('09-21');
    expect(formatCoachWeekLabel('2026-09-21')).not.toMatch(/^\d{2}-\d{2}$/);
  });

  it('labels date filters without asking for AAAA-MM-DD', () => {
    const labels = coachDateFilterLabels('es');
    expect(labels.from).toBe('Desde');
    expect(labels.to).toBe('Hasta');
    expect(labels.from).not.toContain('AAAA-MM-DD');
  });

  it('formats bar chart decimals with a comma', () => {
    expect(formatBarsChartValue(239.5)).toBe('239,5');
    expect(formatBarsChartValue(12)).toBe('12');
  });
});
