import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { readPlanSetup, type ClientObjective, type ClientView, type CoachNutritionPlan } from '@trainerpro/shared';
import { useCoachAuth, useCoachQuery, useCoachWrite } from '../../data/hooks/useCoachData';
import { createApiClient } from '../../data/api-client';
import { useCoachDraft } from '../../data/hooks/useCoachDraft';
import type { Triage } from '../../features/coach/coach-triage-model';
import { CoachNavRow, CoachSectionLabel } from '../../features/coach/CoachRows';
import { CoachButton, CoachField, CoachPage, CoachSelect, CoachStatus } from '../../features/coach/CoachUi';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import { type CoachCalendarEvent } from '../../features/coach/CoachCalendarScreen';
import { localCoachDate } from '../../features/coach/coach-calendar';
import { useCoachCopy, type CoachCopyKey } from './coach-copy';
import {
  clientFitnessLevelValues,
  clientFormPayload,
  clientSexValues,
  clientToForm,
  emptyClientForm,
  type CoachClientForm,
} from './coach-client-model';
import { pickProfileSession, profileChatWhen, profileRoutineLabel } from './coach-client-profile';
import { useClientAvatarUpload } from './coach-client-upload';
type Props = {
  clientId: string;
  onOpen: (feature: string, clientId?: string) => void;
  onChat: (id: string) => void;
  onSession: (sessionId: string) => void;
  onArchived: () => void;
};
export function ClientProfileScreen(props: Props): React.JSX.Element {
  const c = useCoachCopy();
  const query = useCoachQuery<ClientView>('/clients/' + props.clientId);
  const [editing, setEditing] = useState(false);
  if (!query.data)
    return (
      <CoachPage title={c('profile')}>
        <CoachStatus query={query} />
      </CoachPage>
    );
  if (editing)
    return (
      <CoachClientEditor
        key={props.clientId}
        client={query.data}
        onDone={() => {
          void query.refetch().finally(() => setEditing(false));
        }}
      />
    );
  return (
    <CoachPage title={[query.data.firstName, query.data.lastName].join(' ')}>
      <CoachStatus query={query} />
      <ClientProfileBody {...props} client={query.data} onEdit={() => setEditing(true)} />
    </CoachPage>
  );
}
function ClientProfileBody(props: Props & { client: ClientView; onEdit: () => void }) {
  const c = useCoachCopy();
  const styles = useThemedStyles(createStyles);
  const write = useCoachWrite<{ temporaryPassword: string }>();
  const avatar = useClientAvatarUpload(props.clientId);
  const [confirmation, setConfirmation] = useState<'archive' | 'reset' | null>(null);
  const [password, setPassword] = useState('');
  const run = async () => {
    try {
      const result = await write.mutateAsync({
        path: '/clients/' + props.clientId + (confirmation === 'reset' ? '/reset-password' : ''),
        method: confirmation === 'reset' ? 'POST' : 'DELETE',
      });
      if (confirmation === 'reset') setPassword(result.temporaryPassword);
      else props.onArchived();
      setConfirmation(null);
    } catch {
      /* mutation reports error */
    }
  };
  return (
    <View style={styles.body}>
      {props.client.avatarUrl ? <Image source={{ uri: props.client.avatarUrl }} style={styles.avatar} /> : null}
      <Text style={styles.text}>{props.client.email}</Text>
      <Text style={styles.text}>{props.client.objective}</Text>
      <ClientProfileDetails client={props.client} />
      <ClientProfileActions
        client={props.client}
        clientId={props.clientId}
        onChat={() => props.onChat(props.clientId)}
        onEdit={props.onEdit}
        onOpen={props.onOpen}
        onSession={props.onSession}
        photoBusy={avatar.isPending}
        onPhoto={() => avatar.mutate()}
      />
      <CoachButton label={c('reset')} onPress={() => setConfirmation('reset')} variant="secondary" />
      <CoachButton danger label={c('archive')} onPress={() => setConfirmation('archive')} />
      {confirmation ? (
        <View style={styles.confirm}>
          <Text style={styles.text}>{c(confirmation === 'archive' ? 'archiveAsk' : 'resetAsk')}</Text>
          <CoachButton
            danger={confirmation === 'archive'}
            label={c(confirmation === 'archive' ? 'archiveConfirm' : 'resetConfirm')}
            loading={write.isPending}
            onPress={() => void run()}
          />
          <CoachButton label={c('cancel')} onPress={() => setConfirmation(null)} />
        </View>
      ) : null}
      {password ? (
        <View style={styles.confirm}>
          <Text style={styles.text}>{c('password')}</Text>
          <Text selectable style={styles.password}>
            {password}
          </Text>
          <CoachButton label={c('dismiss')} onPress={() => setPassword('')} />
        </View>
      ) : null}
    </View>
  );
}
function ClientProfileActions(props: {
  client: ClientView;
  clientId: string;
  onChat: () => void;
  onEdit: () => void;
  onOpen: (feature: string, clientId?: string) => void;
  onSession: (sessionId: string) => void;
  onPhoto: () => void;
  photoBusy: boolean;
}): React.JSX.Element {
  const c = useCoachCopy();
  const { t } = useTranslation();
  const today = localCoachDate();
  const from = localCoachDate(new Date(Date.now() - 399 * 86_400_000));
  const triage = useCoachQuery<Triage>('/coach/triage');
  const plans = useCoachQuery<{ items: CoachNutritionPlan[] }>('/nutrition/clients/' + props.clientId + '/plans');
  const calendar = useCoachQuery<{ data: CoachCalendarEvent[] }>(
    '/calendar?' + new URLSearchParams({ clientId: props.clientId, dateFrom: today, dateTo: today }),
  );
  const sessions = useCoachQuery<Array<{ sessionDate: string; sessionId: string }>>(
    '/progress/sessions?' +
      new URLSearchParams({
        clientId: props.clientId,
        from,
        limit: '1',
        to: today,
      }),
  );
  const plan = plans.data?.items[0];
  const kcal = readPlanSetup(plan?.setupData)?.targetCalories;
  const incident = triage.data?.incidents.find((row) => row.clientId === props.clientId);
  const unread = triage.data?.chat.find((row) => row.clientId === props.clientId);
  const routine = profileRoutineLabel(props.client.trainingPlan?.name);
  const nutrition = nutritionLine(plan, kcal, c);
  const session = pickProfileSession({
    clientId: props.clientId,
    lastSessions: sessions.data ?? [],
    today,
    todayEvents: calendar.data?.data ?? [],
  });
  const rows = [
    ['progress', undefined],
    ['sessions', undefined],
    ['wellness', undefined],
    ['tests', undefined],
    ['measures', undefined],
    ['photos', undefined],
    ['clientRoutine', routine ? c('routineNow', { name: routine }) : c('noRoutine')],
    ['routineHistory', undefined],
    ['timeline', undefined],
    ['nutrition', nutrition],
    ['notes', undefined],
    ['incidents', incident ? c('incidentNow', { severity: severityLabel(t, incident.severity) }) : c('noIncident')],
  ] as const;
  return (
    <>
      <CoachSectionLabel>{c('today')}</CoachSectionLabel>
      <CoachNavRow
        onPress={props.onChat}
        subtitle={unread ? c('unreadSince', { date: profileChatWhen(unread.since) }) : c('noMessage')}
        title={c('chat')}
      />
      <CoachNavRow
        onPress={() => props.onOpen('clientRoutine', props.clientId)}
        subtitle={routine ?? c('noRoutine')}
        title={c('routines')}
      />
      <CoachNavRow
        onPress={() => {
          if (session.kind !== 'none' && session.sessionId) props.onSession(session.sessionId);
          else props.onOpen('sessions', props.clientId);
        }}
        subtitle={profileSessionSubtitle(session, c)}
        title={session.kind === 'last' ? c('sessionLast') : c('sessionToday')}
      />
      {rows.map(([feature, subtitle]) => (
        <CoachNavRow
          key={feature}
          onPress={() => props.onOpen(feature === 'clientRoutine' ? 'clientRoutine' : feature, props.clientId)}
          subtitle={subtitle}
          title={c(feature === 'clientRoutine' ? 'routines' : feature)}
        />
      ))}
      <CoachNavRow title={c('edit')} onPress={props.onEdit} />
      <CoachNavRow title={props.photoBusy ? c('avatar') : c('avatar')} onPress={props.onPhoto} />
    </>
  );
}

function profileSessionSubtitle(session: ReturnType<typeof pickProfileSession>, c: ReturnType<typeof useCoachCopy>): string {
  if (session.kind === 'none') return c('noSession');
  const when = session.date;
  return session.title ? `${session.title} · ${when}` : when;
}

function nutritionLine(
  plan: { name: string } | undefined,
  kcal: number | undefined,
  c: ReturnType<typeof useCoachCopy>,
): string {
  if (!plan) return c('noNutrition');
  if (kcal == null || plan.name.includes(String(kcal))) return plan.name;
  return c('nutritionKcal', { kcal, name: plan.name });
}

function severityLabel(t: (key: string, options: { defaultValue: string }) => string, severity: string): string {
  return t('coachWorkspace.severity.' + severity, { defaultValue: severity });
}

function ClientProfileDetails({ client }: { client: ClientView }) {
  const c = useCoachCopy();
  const styles = useThemedStyles(createStyles);
  const record = client as unknown as Record<string, unknown>;
  const rows: [CoachCopyKey, string][] = [];
  for (const key of ['phone', 'sex', 'fitnessLevel', 'injuries', 'allergies', 'considerations', 'notes'] as const) {
    const raw = record[key];
    const value = raw == null ? '' : String(raw).trim();
    if (!value) continue;
    const known = key === 'sex' ? clientSexValues : clientFitnessLevelValues;
    const isOption = key === 'sex' || key === 'fitnessLevel';
    rows.push([
      key,
      isOption && (known as readonly string[]).includes(value) ? c((key + '_' + value) as CoachCopyKey) : value,
    ]);
  }
  return (
    <>
      {rows.map(([key, value]) => (
        <Text key={key} style={styles.text}>
          {c(key) + ': ' + value}
        </Text>
      ))}
    </>
  );
}
export function CoachClientCreateScreen(props: { onCreated: (id: string) => void }): React.JSX.Element {
  return <CoachClientEditor onCreated={props.onCreated} />;
}
type Created = {
  client: { id: string };
  credentials: { temporaryPassword: string | null; userCreated: boolean };
};
function CoachClientEditor(props: { client?: ClientView; onDone?: () => void; onCreated?: (id: string) => void }) {
  const c = useCoachCopy();
  const styles = useThemedStyles(createStyles);
  const write = useCoachWrite<Created>();
  const objectives = useCoachQuery<{ items: ClientObjective[] }>('/clients/catalog/objectives');
  const [error, setError] = useState('');
  const [created, setCreated] = useState<Created | null>(null);
  const auth = useCoachAuth();
  const [latestVersion, setLatestVersion] = useState(props.client?.updatedAt);
  const [serverChanged, setServerChanged] = useState(false);
  const draft = useCoachDraft<CoachClientForm>(
    'client:' + (props.client?.id ?? 'create'),
    props.client ? clientToForm(props.client as unknown as Record<string, unknown>) : emptyClientForm,
    latestVersion,
  );
  const set = (key: keyof CoachClientForm, value: string) => draft.setValue((current) => ({ ...current, [key]: value }));
  const submit = async () => {
    try {
      setError('');
      const body = clientFormPayload(draft.value, Boolean(props.client));
      if (props.client) {
        const latest = await createApiClient(auth).get<ClientView>('/clients/' + props.client.id);
        if (latest.updatedAt !== latestVersion) {
          setLatestVersion(latest.updatedAt);
          setServerChanged(true);
          return;
        }
      }
      const result = await write.mutateAsync({
        path: '/clients' + (props.client ? '/' + props.client.id : ''),
        method: props.client ? 'PATCH' : 'POST',
        body,
      });
      await draft.clear();
      if (props.client) props.onDone?.();
      else setCreated(result);
    } catch {
      setError(c('invalid'));
    }
  };
  return (
    <CoachPage title={c(props.client ? 'edit' : 'newClient')}>
      {created ? (
        <View style={styles.body}>
          <Text style={styles.text}>{c('created')}</Text>
          <Text style={styles.text}>{created.credentials.temporaryPassword ? c('credentials') : c('noPassword')}</Text>
          {created.credentials.temporaryPassword ? (
            <Text selectable style={styles.password}>
              {created.credentials.temporaryPassword}
            </Text>
          ) : null}
          <CoachButton label={c('profile')} onPress={() => props.onCreated?.(created.client.id)} />
        </View>
      ) : (
        <View style={styles.body}>
          {draft.conflict || serverChanged ? (
            <View style={styles.confirm}>
              <Text style={styles.error}>{c('conflict')}</Text>
              <CoachButton
                label={c('discard')}
                onPress={() => {
                  setServerChanged(false);
                  void draft.clear();
                  props.onDone?.();
                }}
              />
            </View>
          ) : null}
          <ClientFormFields value={draft.value} set={set} objectives={objectives.data?.items ?? []} />
          {error ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          ) : null}
          <CoachButton
            label={c('save')}
            disabled={!draft.ready || draft.conflict || serverChanged}
            loading={write.isPending}
            onPress={() => void submit()}
          />
          {props.onDone ? <CoachButton label={c('cancel')} onPress={props.onDone} /> : null}
        </View>
      )}
    </CoachPage>
  );
}
function ClientFormFields(props: {
  value: CoachClientForm;
  set: (key: keyof CoachClientForm, value: string) => void;
  objectives: ClientObjective[];
}) {
  const c = useCoachCopy();
  return (
    <>
      {(Object.keys(emptyClientForm) as (keyof CoachClientForm)[]).map((key) =>
        key === 'objectiveId' ? (
          <CoachSelect
            key={key}
            label={c(key)}
            value={props.value[key]}
            onChange={(value) => props.set(key, value)}
            options={[
              { value: '', label: c('noObjective') },
              ...props.objectives.map((item) => ({
                value: item.id,
                label: item.label,
              })),
            ]}
          />
        ) : key === 'sex' || key === 'fitnessLevel' ? (
          <CoachSelect
            key={key}
            label={c(key)}
            value={props.value[key]}
            onChange={(value) => props.set(key, value)}
            options={(key === 'sex' ? clientSexValues : clientFitnessLevelValues).map((value) => ({
              value,
              label: value ? c((key + '_' + value) as CoachCopyKey) : c('noValue'),
            }))}
          />
        ) : (
          <CoachField
            key={key}
            label={c(key as CoachCopyKey)}
            value={props.value[key]}
            onChange={(value) => props.set(key, value)}
            numeric={['heightCm', 'weightKg', 'waistCm', 'hipCm', 'fcMax', 'fcRest'].includes(key)}
            multiline={['injuries', 'allergies', 'considerations', 'notes'].includes(key)}
          />
        ),
      )}
    </>
  );
}
function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    body: { gap: 12 },
    text: { color: t.text, fontSize: 15 },
    error: { color: t.error, fontSize: 14 },
    confirm: {
      padding: 16,
      gap: 12,
      backgroundColor: t.accentSoft,
      borderRadius: t.radiusMd,
    },
    password: { color: t.textStrong, fontSize: 20, fontWeight: '700' },
    avatar: { width: 80, height: 80, borderRadius: t.radiusFull },
  });
}
