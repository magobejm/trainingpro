import React from 'react';
import { Image, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from '@trainerpro/ui';
import type { ClientView } from '../../../data/hooks/useClientsQuery';
import { styles } from '../ClientProfileScreen.styles';
import { formatMetricDecimal } from '../client-profile-format';
import { RecordBadge } from './RecordBadge';
import { recentRecordRange, useClientRecordsQuery } from '../../../data/hooks/useClientRecordsQuery';

type Props = {
  client: ClientView;
  onEdit: () => void;
  t: (key: string, options?: Record<string, unknown>) => string;
  weightDraftKg: string;
};

export function ClientProfileSummary(props: Props): React.JSX.Element {
  const { i18n } = useTranslation();
  const meta = resolveMeta(props, i18n.language || 'es');
  return (
    <View style={styles.summaryRow}>
      <IdentityBlock meta={meta} {...props} />
      <ActionsBlock onEdit={props.onEdit} t={props.t} />
    </View>
  );
}

function resolveMeta(props: Props, locale: string) {
  const rawObjective = props.client.objective?.trim();
  return {
    ageLabel: resolveAgeLabel(props.client.birthDate, props.t),
    fitnessLevel: resolveFitnessLevel(props.client.fitnessLevel, props.t),
    fullName: `${props.client.firstName} ${props.client.lastName}`.trim(),
    hasObjective: Boolean(rawObjective),
    heightLabel: resolveHeightLabel(props.client.heightCm, props.t),
    objective: rawObjective
      ? props.t('coach.clientProfile.header.objective', { value: rawObjective })
      : props.t('coach.clientProfile.header.noObjective'),
    weightLabel: resolveWeightLabel(props.client.weightKg, props.weightDraftKg, locale, props.t),
  };
}

function IdentityBlock(props: Props & { meta: ReturnType<typeof resolveMeta> }): React.JSX.Element {
  return (
    <View style={styles.identityColumn}>
      <Avatar avatarUrl={props.client.avatarUrl} t={props.t} />
      <View style={styles.identityText}>
        <Text style={styles.name}>{props.meta.fullName}</Text>
        <RecentRecordBadge clientId={props.client.id} t={props.t} />
        <HeaderMetrics
          ageLabel={props.meta.ageLabel}
          heightLabel={props.meta.heightLabel}
          weightLabel={props.meta.weightLabel}
        />
        <HeaderTags
          fitnessLevel={props.meta.fitnessLevel}
          hasObjective={props.meta.hasObjective}
          objective={props.meta.objective}
        />
      </View>
    </View>
  );
}

function RecentRecordBadge(props: { clientId: string; t: (key: string) => string }): React.JSX.Element | null {
  const range = recentRecordRange(7);
  const record = useClientRecordsQuery(props.clientId, range.from, range.to).data?.records[0];
  if (!record) return null;
  return <RecordBadge record={record} t={props.t} />;
}

function ActionsBlock(props: { onEdit: () => void; t: (key: string) => string }): React.JSX.Element {
  return (
    <View style={styles.actionsColumn}>
      <Button label={props.t('coach.clientProfile.actions.edit')} onPress={props.onEdit} size="sm" />
    </View>
  );
}

function Avatar(props: { avatarUrl: null | string; t: (key: string) => string }): React.JSX.Element {
  if (!props.avatarUrl) {
    return (
      <View style={styles.avatarFallback}>
        <Text style={styles.avatarFallbackLabel}>{props.t('coach.clientProfile.avatar.fallback')}</Text>
      </View>
    );
  }
  return <Image source={{ uri: props.avatarUrl }} style={styles.avatarImage} />;
}

function HeaderMetrics(props: {
  ageLabel: string | null;
  heightLabel: string | null;
  weightLabel: string | null;
}): React.JSX.Element | null {
  const parts = [props.ageLabel, props.weightLabel, props.heightLabel].filter((item): item is string => Boolean(item));
  if (parts.length === 0) return null;
  return <Text style={styles.headerMetricsText}>{parts.join(' · ')}</Text>;
}

function HeaderTags(props: { fitnessLevel: string | null; hasObjective: boolean; objective: string }): React.JSX.Element {
  return (
    <View style={styles.headerTagsRow}>
      <View style={props.hasObjective ? styles.headerTag : styles.headerTagMuted}>
        <Text style={props.hasObjective ? styles.headerTagText : styles.headerTagTextMuted}>{props.objective}</Text>
      </View>
      {props.fitnessLevel ? (
        <View style={styles.headerTagSecondary}>
          <Text style={styles.headerTagTextSecondary}>{props.fitnessLevel}</Text>
        </View>
      ) : null}
    </View>
  );
}

function resolveAgeLabel(
  birthDate: null | string,
  t: (key: string, options?: Record<string, unknown>) => string,
): string | null {
  const age = toAge(birthDate);
  if (age === null) return null;
  return t('coach.clientProfile.stats.ageValue', { value: age });
}

function toAge(birthDate: null | string): null | number {
  if (!birthDate) {
    return null;
  }
  const date = new Date(birthDate);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  const now = new Date();
  let age = now.getFullYear() - date.getFullYear();
  const monthDelta = now.getMonth() - date.getMonth();
  if (monthDelta < 0 || (monthDelta === 0 && now.getDate() < date.getDate())) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}

function resolveHeightLabel(
  heightCm: null | number,
  t: (key: string, options?: Record<string, unknown>) => string,
): string | null {
  if (heightCm === null) return null;
  return t('coach.clientProfile.stats.heightValue', { value: heightCm });
}

function resolveWeightLabel(
  persistedWeightKg: null | number | undefined,
  draftWeightKg: string,
  locale: string,
  t: (key: string, options?: Record<string, unknown>) => string,
): string | null {
  const draft = draftWeightKg.trim();
  if (draft.length > 0) {
    return t('coach.clientProfile.stats.weightValue', { value: formatMetricDecimal(draft, locale) });
  }
  if (typeof persistedWeightKg === 'number' && Number.isFinite(persistedWeightKg)) {
    return t('coach.clientProfile.stats.weightValue', { value: formatMetricDecimal(persistedWeightKg, locale) });
  }
  return null;
}

function resolveFitnessLevel(value: null | string | undefined, t: (key: string) => string): string | null {
  if (!value) return null;
  const map: Record<string, string> = {
    advanced: 'coach.clientProfile.fitness.advanced',
    beginner: 'coach.clientProfile.fitness.beginner',
    elite: 'coach.clientProfile.fitness.elite',
    intermediate: 'coach.clientProfile.fitness.intermediate',
  };
  const key = map[value];
  return key ? t(key) : null;
}
