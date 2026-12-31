import type { AdherenceResult } from '../../../data/hooks/useAdherenceQuery';
import { formatIsoDateInLocale, formatMetricDecimal } from '../client-profile-format';

type Translate = (key: string, options?: Record<string, string | number>) => string;

export function formatAdherencePercent(percent: number, locale: string): string {
  return formatMetricDecimal(Math.round(percent * 10) / 10, locale);
}

export function adherenceCutoffLabel(cutoffDate: string, t: Translate, locale: string): string {
  return t('training.adherence.cutoff', { cutoff: formatIsoDateInLocale(cutoffDate, locale) });
}

export function adherenceLines(result: AdherenceResult, t: Translate, locale = 'es'): string[] {
  const cutoff = formatIsoDateInLocale(result.cutoffDate, locale);
  return [
    result.percent == null
      ? t('training.adherence.empty')
      : `${t('training.adherence.title')}: ${formatAdherencePercent(result.percent, locale)}%`,
    t('training.adherence.formula', { done: result.counts.done, planned: result.plannedCount, cutoff }),
    ...Object.entries(result.counts).map(([outcome, count]) => `${t('training.outcome.' + outcome)}: ${count}`),
    t('training.adherence.unplanned', { count: result.unplannedSessionsCount }),
  ];
}
