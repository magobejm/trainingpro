import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { TFunction } from 'i18next';
import { Button, Card, TextField, colors, fontSize, radius, space } from '@trainerpro/ui';
import type { IncidentView } from '../../data/hooks/useIncidents';

const VARIANT_SECONDARY = 'secondary' as const;
const SIZE_SM = 'sm' as const;

export type IncidentCardActions = {
  onCreateDraft: (id: string, draft: string) => void;
  onReply: (id: string, response: string) => void;
  onReview: (id: string) => void;
  onTag: (id: string, tag: string) => void;
  pending: { draft?: string; reply?: string; review?: string; tag?: string };
};

type CardProps = {
  actions: IncidentCardActions;
  clientName: string;
  defaultOpen: boolean;
  format: (value: string) => string;
  incident: IncidentView;
  t: TFunction;
};

export function IncidentCard(props: CardProps): React.JSX.Element {
  const { incident, t } = props;
  const [open, setOpen] = useState(props.defaultOpen);
  const [reply, setReply] = useState(incident.coachResponse ?? '');
  const [tag, setTag] = useState(incident.tag ?? '');
  const [draft, setDraft] = useState(incident.adjustmentDraft ?? '');
  return (
    <Card densityRow style={styles.card}>
      <Text style={styles.incidentTitle}>{props.clientName}</Text>
      <Text style={styles.meta}>{incidentMeta(incident, props.format, t)}</Text>
      <Text style={styles.description}>{incident.description}</Text>
      <Text style={styles.meta}>{incident.tag ?? t('coach.incidents.noTag')}</Text>
      {incident.coachResponse ? (
        <Text style={styles.meta}>{`${t('coach.incidents.responseLabel')}: ${incident.coachResponse}`}</Text>
      ) : (
        <Text style={styles.meta}>{t('coach.incidents.noResponse')}</Text>
      )}
      <SavedNote label={t('coach.incidents.draftLabel')} value={incident.adjustmentDraft} />
      <Button
        label={t(open ? 'coach.incidents.closeActions' : 'coach.incidents.manage')}
        onPress={() => setOpen((current) => !current)}
        size={SIZE_SM}
        variant={VARIANT_SECONDARY}
      />
      {open ? (
        <IncidentEditor
          actions={props.actions}
          draft={draft}
          incidentId={incident.id}
          reply={reply}
          setDraft={setDraft}
          setReply={setReply}
          setTag={setTag}
          t={t}
          tag={tag}
        />
      ) : null}
    </Card>
  );
}

function incidentMeta(incident: IncidentView, format: (value: string) => string, t: TFunction): string {
  const parts = [
    t(`coach.clientFeedback.severity.${incident.severity}`),
    t(`coach.clientFeedback.status.${incident.status}`),
  ];
  if (incident.category) parts.push(t(`coach.clientFeedback.category.${incident.category}`));
  parts.push(format(incident.createdAt));
  return parts.join(' · ');
}

function SavedNote(props: { label: string; value: null | string }): React.JSX.Element | null {
  if (!props.value) return null;
  return <Text style={styles.meta}>{`${props.label}: ${props.value}`}</Text>;
}

function IncidentEditor(props: {
  actions: IncidentCardActions;
  draft: string;
  incidentId: string;
  reply: string;
  setDraft: (value: string) => void;
  setReply: (value: string) => void;
  setTag: (value: string) => void;
  t: TFunction;
  tag: string;
}): React.JSX.Element {
  const { actions, incidentId, t } = props;
  return (
    <View style={styles.inputs}>
      <TextField onChangeText={props.setReply} placeholder={t('coach.incidents.replyPlaceholder')} value={props.reply} />
      <TextField onChangeText={props.setTag} placeholder={t('coach.incidents.tagPlaceholder')} value={props.tag} />
      <TextField onChangeText={props.setDraft} placeholder={t('coach.incidents.draftPlaceholder')} value={props.draft} />
      <View style={styles.row}>
        <ActionButton
          label={t('coach.incidents.review')}
          loading={actions.pending.review === incidentId}
          onPress={() => actions.onReview(incidentId)}
        />
        <ActionButton
          label={t('coach.incidents.reply')}
          loading={actions.pending.reply === incidentId}
          onPress={() => actions.onReply(incidentId, props.reply)}
        />
        <ActionButton
          label={t('coach.incidents.tag')}
          loading={actions.pending.tag === incidentId}
          onPress={() => actions.onTag(incidentId, props.tag)}
        />
        <ActionButton
          label={t('coach.incidents.adjust')}
          loading={actions.pending.draft === incidentId}
          onPress={() => actions.onCreateDraft(incidentId, props.draft)}
        />
      </View>
    </View>
  );
}

function ActionButton(props: { label: string; loading: boolean; onPress: () => void }) {
  return (
    <Button label={props.label} loading={props.loading} onPress={props.onPress} size={SIZE_SM} variant={VARIANT_SECONDARY} />
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    gap: space.sm,
    padding: space.md,
  },
  description: {
    color: colors.text,
    fontSize: fontSize.sm,
  },
  incidentTitle: {
    color: colors.text,
    fontSize: fontSize.sm,
    fontWeight: '800',
  },
  inputs: {
    gap: space.sm,
  },
  meta: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
  },
});
