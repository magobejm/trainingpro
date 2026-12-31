import type { AdherenceResult } from '../../data/hooks/useAdherenceQuery';
import type { RecentSessionSummary } from '../../data/hooks/useRecentSessionsQuery';
import { adherenceLines } from '../../screens/coach/progress/adherence-presentation';
import { metricCoverageLines } from '../../screens/coach/progress/metric-samples';
import type { CoachBranding } from '../../data/hooks/useBranding';
import type { AnalysisMode, DateRange, VariableDef } from '../../screens/coach/progress/progress-screen.types';
import type { HeatmapModel } from '../../screens/coach/progress/heatmap';
import type { PdfDocument, PdfSection } from './pdf-model';
import { formatIsoDateInLocale } from '../../screens/coach/client-profile-format';

type ProgressSnapshot = {
  t: (key: string, options?: Record<string, string | number>) => string;
  branding?: CoachBranding;
  clientName: string;
  range: DateRange;
  mode: AnalysisMode;
  selection: string[];
  points: Record<string, unknown>[];
  variables: VariableDef[];
  kpis: { label: string; value: string }[];
  insights: string[];
  recordInsights?: string[];
  recordsRange: DateRange;
  heatmapRange: DateRange;
  heatmap: HeatmapModel;
  locale?: string;
  adherence?: AdherenceResult;
  sessions?: RecentSessionSummary[];
};

export function progressDocument(input: ProgressSnapshot): PdfDocument {
  const { t } = input;
  const locale = input.locale ?? 'es';
  const day = (value: string) => formatIsoDateInLocale(value, locale);
  const sections: PdfSection[] = [
    {
      paragraphs: [
        `${t('pdf.progress.mode')}: ${t(`coach.progress.filter.mode.${input.mode}`)}`,
        `${t('pdf.progress.period')}: ${day(input.range.from)} - ${day(input.range.to)}`,
        `${t('pdf.progress.selection')}: ${input.selection.join(' / ')}`,
      ],
    },
  ];
  sections.push({
    heading: t('pdf.progress.indicators'),
    table: {
      columns: [t('pdf.progress.indicators'), t('pdf.progress.value')],
      rows: input.kpis.map((kpi) => [t(kpi.label), kpi.value]),
    },
  });
  if (input.adherence)
    sections.push({ heading: t('training.adherence.title'), paragraphs: adherenceLines(input.adherence, t, locale) });
  if (input.sessions)
    sections.push({
      heading: t('training.sessions'),
      table: {
        columns: [t('pdf.progress.date'), t('training.sessions'), t('training.originDate')],
        rows: input.sessions.map((s) => [
          day(s.sessionDate),
          `${s.outcome ? t('training.outcome.' + s.outcome) : '—'}${s.skipReason ? ' · ' + s.skipReason : ''}`,
          s.originDate ? day(s.originDate) : '—',
        ]),
      },
    });
  for (const variable of input.variables) {
    const points = input.points.map((point) => ({
      label: day(String(point[input.mode === 'microcycle' ? 'weekStart' : 'sessionDate'] ?? '')),
      value: typeof point[variable.dataKey] === 'number' ? (point[variable.dataKey] as number) : null,
    }));
    sections.push({
      heading: t(variable.labelKey),
      paragraphs: metricCoverageLines(input.points, variable.dataKey, t),
      chart: { points, unit: variable.unit, color: variable.color },
      table: {
        columns: [t('pdf.progress.date'), `${t(variable.labelKey)}${variable.unit ? ` (${variable.unit})` : ''}`],
        rows: points.map((point) => [point.label, point.value ?? '—']),
      },
    });
  }
  if (input.insights.length)
    sections.push({
      heading: t('coach.progress.insight.title'),
      paragraphs: [`${t('pdf.progress.period')}: ${day(input.range.from)} - ${day(input.range.to)}`, ...input.insights],
    });
  if (input.recordInsights?.length)
    sections.push({
      heading: t('pdf.progress.recordsPeriod'),
      paragraphs: [`${day(input.recordsRange.from)} - ${day(input.recordsRange.to)}`, ...input.recordInsights],
    });
  sections.push({
    heading: t('coach.progress.heatmap.title'),
    paragraphs: [
      `${t('pdf.progress.consistencyPeriod')}: ${day(input.heatmapRange.from)} - ${day(input.heatmapRange.to)}`,
      t('coach.progress.heatmap.summary', {
        best: input.heatmap.bestStreak,
        current: input.heatmap.currentStreak,
        days: t('coach.progress.heatmap.trainedDays', { count: input.heatmap.trainedDays }),
      }),
    ],
    heatmap: input.heatmap.weeks.map((week) => week.map((cell) => ({ ...cell }))),
  });
  return {
    title: t('pdf.progress.title'),
    filename: `progress-${input.range.to}.pdf`,
    clientName: input.clientName,
    branding: input.branding ? { ...input.branding } : undefined,
    generatedAt: new Date(),
    locale: input.locale ?? 'es',
    sections,
    labels: { generated: t('pdf.generated'), draft: t('pdf.draft'), page: t('pdf.page') },
  };
}
