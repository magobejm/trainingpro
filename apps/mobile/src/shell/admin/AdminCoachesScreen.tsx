import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { buildCreateCoachPayload, coachName } from '@trainerpro/shared';
import { CoachButton, CoachField, CoachPage, CoachStatus, confirmCoachDelete } from '../../features/coach/CoachUi';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import { useCoachActionMutation, useCreateCoachMutation, type CoachAction } from '../../data/hooks/useCoachMutations';
import { useCoachesQuery, type CoachView } from '../../data/hooks/useCoachesQuery';
import { useCoachMetricsQuery } from '../../data/hooks/useOrgSubscription';

export function AdminCoachesScreen(): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const [archived, setArchived] = React.useState(false);
  const query = useCoachesQuery(archived);
  const action = useCoachActionMutation();
  const run = (coach: CoachView, next: CoachAction): void => {
    const go = (): void => action.mutate({ action: next, coachMembershipId: coach.coachMembershipId });
    if (next === 'archive') {
      confirmCoachDelete(coachName(coach), go, (key) => t(key));
    } else {
      go();
    }
  };
  return (
    <CoachPage title={t('mobile.admin.coaches.title')}>
      <CreateCoachCard />
      <View style={styles.row}>
        <CoachButton disabled={!archived} label={t('mobile.admin.coaches.active')} onPress={() => setArchived(false)} />
        <CoachButton disabled={archived} label={t('mobile.admin.coaches.archived')} onPress={() => setArchived(true)} />
      </View>
      <CoachStatus empty={query.data?.length === 0} query={query} />
      {action.isError ? <Text style={styles.error}>{t('mobile.admin.coaches.error')}</Text> : null}
      {query.data?.map((coach) => (
        <CoachCard coach={coach} key={coach.coachMembershipId} onAction={run} />
      ))}
      <CoachMetrics />
    </CoachPage>
  );
}

function CreateCoachCard(): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const [draft, setDraft] = React.useState(EMPTY_COACH_DRAFT);
  const payload = buildCreateCoachPayload(draft);
  const create = useCreateCoachMutation();
  const [copied, setCopied] = React.useState(false);
  const password = create.data?.credentials.temporaryPassword ?? null;
  const submit = (): void => {
    if (!payload) return;
    setCopied(false);
    create.mutate(payload, { onSuccess: () => setDraft(EMPTY_COACH_DRAFT) });
  };
  const copy = (): void => {
    const nav = globalThis as { navigator?: { clipboard?: { writeText: (text: string) => Promise<void> } } };
    if (password && nav.navigator?.clipboard) {
      void nav.navigator.clipboard.writeText(password).then(() => setCopied(true));
    }
  };
  return (
    <View style={styles.card}>
      <CreateCoachFields draft={draft} onChange={setDraft} />
      <CoachButton
        disabled={!payload}
        label={t('mobile.admin.coaches.create')}
        loading={create.isPending}
        onPress={submit}
      />
      {create.isError ? <Text style={styles.error}>{t('mobile.admin.coaches.error')}</Text> : null}
      {create.isSuccess ? <Text style={styles.label}>{t('mobile.admin.coaches.created')}</Text> : null}
      {password ? (
        <View style={styles.password}>
          <Text selectable style={styles.label}>
            {t('mobile.admin.coaches.tempPassword', { password })}
          </Text>
          <CoachButton label={t('mobile.admin.coaches.copyPassword')} onPress={copy} />
          {copied ? <Text style={styles.muted}>{t('mobile.admin.coaches.copied')}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

const EMPTY_COACH_DRAFT = { email: '', firstName: '', lastName: '' };

type CoachDraftProps = {
  draft: typeof EMPTY_COACH_DRAFT;
  onChange: (draft: typeof EMPTY_COACH_DRAFT) => void;
};

function CreateCoachFields(props: CoachDraftProps): React.JSX.Element {
  const { t } = useTranslation();
  const set = (key: keyof typeof EMPTY_COACH_DRAFT) => (value: string) => props.onChange({ ...props.draft, [key]: value });
  return (
    <>
      <CoachField label={t('mobile.admin.coaches.firstName')} onChange={set('firstName')} value={props.draft.firstName} />
      <CoachField label={t('mobile.admin.coaches.lastName')} onChange={set('lastName')} value={props.draft.lastName} />
      <CoachField label={t('mobile.admin.coaches.email')} onChange={set('email')} value={props.draft.email} />
    </>
  );
}

type CoachCardProps = { coach: CoachView; onAction: (coach: CoachView, action: CoachAction) => void };

function CoachCard(props: CoachCardProps): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const { coach } = props;
  const archived = coach.archivedAt !== null;
  const status = coach.isActive ? t('mobile.admin.coaches.statusActive') : t('mobile.admin.coaches.statusInactive');
  return (
    <View style={styles.card}>
      <Text style={styles.label}>{coachName(coach)}</Text>
      <Text style={styles.muted}>{coach.email}</Text>
      {archived ? null : <Text style={styles.muted}>{status}</Text>}
      <View style={styles.row}>
        {archived ? (
          <CoachButton label={t('mobile.admin.coaches.restore')} onPress={() => props.onAction(coach, 'restore')} />
        ) : (
          <>
            <CoachButton
              label={coach.isActive ? t('mobile.admin.coaches.deactivate') : t('mobile.admin.coaches.activate')}
              onPress={() => props.onAction(coach, coach.isActive ? 'deactivate' : 'activate')}
            />
            <CoachButton danger label={t('mobile.admin.coaches.archive')} onPress={() => props.onAction(coach, 'archive')} />
          </>
        )}
      </View>
    </View>
  );
}

function CoachMetrics(): React.JSX.Element | null {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const query = useCoachMetricsQuery();
  const coaches = (query.data?.coaches ?? []).filter((coach) => coach.activeClients !== null);
  if (coaches.length === 0) {
    return null;
  }
  return (
    <View style={styles.card}>
      <Text style={styles.label}>{t('mobile.admin.metrics.title')}</Text>
      <View style={styles.metricRow}>
        <Text style={[styles.metricHead, styles.metricEmail]}>{t('mobile.admin.metrics.coach')}</Text>
        <Text style={styles.metricHead}>{t('mobile.admin.metrics.active')}</Text>
        <Text style={styles.metricHead}>{t('mobile.admin.metrics.adherence')}</Text>
      </View>
      {coaches.map((coach) => (
        <View key={coach.coachEmail} style={styles.metricRow}>
          <View style={styles.metricEmail}>
            <Text style={styles.metricCell}>{coach.coachName ?? coach.coachEmail}</Text>
            {coach.coachName ? <Text style={styles.muted}>{coach.coachEmail}</Text> : null}
          </View>
          <Text style={styles.metricCell}>{coach.activeClients}</Text>
          <Text style={styles.metricCell}>
            {t('mobile.admin.metrics.adherenceValue', { percent: Math.round(coach.adherencePercent ?? 0) })}
          </Text>
        </View>
      ))}
    </View>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    card: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusLg,
      borderWidth: 1,
      gap: 12,
      padding: 16,
    },
    error: { color: t.error, fontSize: 14 },
    label: { color: t.text, fontSize: 14, fontWeight: '600' },
    muted: { color: t.textMuted, fontSize: 14 },
    metricCell: { color: t.textMuted, flex: 1, fontSize: 14 },
    metricEmail: { flex: 2 },
    metricHead: { color: t.textMuted, flex: 1, fontSize: 11, fontWeight: '700' },
    metricRow: { flexDirection: 'row', gap: 8 },
    password: {
      backgroundColor: t.bgSoft,
      borderColor: t.border,
      borderRadius: t.radiusSm,
      borderWidth: 1,
      gap: 8,
      padding: 12,
    },
    row: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  });
}
