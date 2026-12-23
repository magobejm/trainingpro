import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, colors, fontSize, radius, space } from '@trainerpro/ui';
import { ageTone, type TriageCard, type TriageCardAction } from './coach-triage-card';

const ACTION_KEY: Record<TriageCardAction, string> = {
  assignCalendar: 'coach.triage.assignCalendar',
  assignPlan: 'coach.triage.assignPlan',
  assignRoutine: 'coach.triage.assignRoutine',
  calendar: 'coach.triage.openCalendar',
  close: 'coach.triage.close',
  complete: 'followups.complete',
  profile: 'coach.triage.openProfile',
  renewRoutine: 'coach.triage.renewRoutine',
  reply: 'coach.triage.reply',
  reviewAdherence: 'coach.triage.reviewAdherence',
  reviewMood: 'coach.triage.reviewMood',
  reviewReport: 'coach.triage.reviewReport',
  reviewWearable: 'coach.triage.reviewWearable',
  session: 'coach.triage.openSession',
};

export function CoachTriageCard(props: {
  card: TriageCard;
  confirming?: boolean;
  disabled?: boolean;
  onAction: () => void;
  onCancelClose?: () => void;
  onConfirmClose?: () => void;
  onOpen: () => void;
  onSnooze?: () => void;
}): React.JSX.Element {
  const { t } = useTranslation();
  const tone = props.card.ageDays == null ? 'muted' : ageTone(props.card.ageDays);
  return (
    <View style={styles.card}>
      <Pressable accessibilityRole="button" onPress={props.onOpen} style={styles.body}>
        <View style={styles.top}>
          <Text style={styles.name}>{props.card.name}</Text>
          {props.card.age ? <Text style={[styles.age, styles[tone]]}>{props.card.age}</Text> : null}
        </View>
        <Text style={styles.what}>{props.card.what}</Text>
        {props.card.detail ? <Text style={styles.detail}>{props.card.detail}</Text> : null}
      </Pressable>
      {props.confirming ? (
        <View style={styles.confirm}>
          <Button
            disabled={props.disabled}
            fullWidth
            label={t('coach.triage.confirmReview')}
            onPress={() => props.onConfirmClose?.()}
            size="sm"
          />
          <Button
            fullWidth
            label={t('common.cancel')}
            onPress={() => props.onCancelClose?.()}
            size="sm"
            variant="secondary"
          />
        </View>
      ) : (
        <Button
          accessibilityLabel={`${t(ACTION_KEY[props.card.action])}: ${props.card.name}`}
          disabled={props.disabled}
          fullWidth
          label={t(ACTION_KEY[props.card.action])}
          onPress={props.onAction}
          size="sm"
          variant={props.card.action === 'close' ? 'secondary' : 'primary'}
        />
      )}
      {props.onSnooze && !props.confirming ? (
        <Button
          accessibilityLabel={`${t('coach.triage.snooze')}: ${props.card.name}`}
          disabled={props.disabled}
          fullWidth
          label={t('coach.triage.snooze')}
          onPress={props.onSnooze}
          size="sm"
          variant="secondary"
        />
      ) : null}
    </View>
  );
}

const styles = {
  age: { flexShrink: 0, fontSize: fontSize.xs, fontWeight: '700' },
  body: { gap: 2 },
  card: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  confirm: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  detail: { color: colors.text, fontSize: fontSize.sm },
  late: { color: colors.danger },
  muted: { color: colors.textMuted },
  name: { color: colors.text, flex: 1, fontSize: fontSize.sm, fontWeight: '600' },
  top: { alignItems: 'flex-start', flexDirection: 'row', gap: space.sm, justifyContent: 'space-between' },
  warn: { color: colors.warning },
  what: { color: colors.textMuted, fontSize: fontSize.xs },
} as const;
