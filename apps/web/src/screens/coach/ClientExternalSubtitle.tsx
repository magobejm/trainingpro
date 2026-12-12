import React from 'react';
import { useTranslation } from 'react-i18next';
import { Text, type TextStyle } from 'react-native';
import { formatIsoDateInLocale, formatWearableSource } from './client-profile-format';
import { describeWearableDay } from './wearable-day';
import { useClientWearables } from './use-client-wearables';

type Translate = (key: string, options?: Record<string, number | string>) => string;

export function ClientExternalSubtitle(props: { clientId: string; style: TextStyle; t: Translate }): React.JSX.Element {
  const { i18n } = useTranslation();
  const query = useClientWearables(props.clientId);
  const latest = query.data?.metrics[0];
  if (!latest) return <Text style={props.style}>{props.t('coach.clientProfile.details.external.empty')}</Text>;
  const day = describeWearableDay(latest);
  const locale = i18n.language || 'es';
  const summary = props.t('coach.wearables.latest', {
    date: formatIsoDateInLocale(day.date, locale),
    source: formatWearableSource(day.source, props.t),
  });
  const text = day.steps == null ? summary : `${summary} · ${props.t('coach.wearables.steps', { count: day.steps })}`;
  return <Text style={props.style}>{text}</Text>;
}
