import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import '../../i18n';
import { useAcceptCallProposalMutation, useCounterCallProposalMutation } from '../../data/hooks/useChat';
import { useCancelCallProposalMutation, useCreateCallProposalMutation } from '../../data/hooks/useClientCalendar';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';
import type { DayCall } from './client-calendar.helpers';
import { getCalendarFixedColors, QUICK_CALL_TIMES } from './calendar-fixed-colors';
import { CallTimeSelect } from './CallTimeSelect';

type PanelProps = {
  call: DayCall | null;
  dateStr: string;
  scheduledCall?: DayCall | null;
};

export function CalendarCallPanel(props: PanelProps): React.JSX.Element {
  if (props.call?.status === 'pending') {
    return (
      <View>
        {props.scheduledCall ? <AcceptedCall time={props.scheduledCall.time} /> : null}
        <PendingCall call={props.call} />
      </View>
    );
  }
  return (
    <View>
      {props.call ? <AcceptedCall time={props.call.time} /> : null}
      <CallRequest dateStr={props.dateStr} />
    </View>
  );
}

function PendingCall(props: { call: DayCall }): React.JSX.Element {
  const { t } = useTranslation();
  const { isDark } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const fixed = getCalendarFixedColors(isDark);
  const canRespond = props.call.lastProposedBy === 'COACH' && Boolean(props.call.proposalId);
  return (
    <View style={[styles.block, { backgroundColor: fixed.callRequest }]}>
      <Text style={styles.blockTitle}>{t('client.calendar.detail.pendingCall')}</Text>
      <Text style={styles.blockText}>
        {t(canRespond ? 'client.calendar.detail.coachProposes' : 'client.calendar.detail.waitingCoach', {
          time: props.call.time,
        })}
      </Text>
      {canRespond && props.call.proposalId ? (
        <PendingActions proposalId={props.call.proposalId} time={props.call.time} />
      ) : null}
    </View>
  );
}

function PendingActions(props: { proposalId: string; time: string }): React.JSX.Element {
  const { t } = useTranslation();
  const [countering, setCountering] = useState(false);
  const [time, setTime] = useState(props.time);
  const accept = useAcceptCallProposalMutation();
  const cancel = useCancelCallProposalMutation();
  const counter = useCounterCallProposalMutation();
  return (
    <View>
      <ActionButton label={t('client.calendar.detail.acceptCall')} onPress={() => accept.mutate(props.proposalId)} />
      <ActionButton label={t('client.calendar.detail.rejectCall')} onPress={() => cancel.mutate(props.proposalId)} />
      {countering ? null : (
        <ActionButton label={t('client.calendar.detail.changeCallTime')} onPress={() => setCountering(true)} />
      )}
      {countering ? (
        <View>
          <CallTimeSelect onChange={setTime} value={time} />
          <ActionButton
            label={t('client.chat.call.sendCounter')}
            onPress={() => counter.mutate({ proposalId: props.proposalId, time }, { onSuccess: () => setCountering(false) })}
          />
        </View>
      ) : null}
    </View>
  );
}

function AcceptedCall(props: { time: string }): React.JSX.Element {
  const { t } = useTranslation();
  const { isDark } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const fixed = getCalendarFixedColors(isDark);
  return (
    <View style={[styles.block, { backgroundColor: fixed.call }]}>
      <Text style={styles.blockTitle}>{t('client.calendar.detail.callScheduled')}</Text>
      <Text style={styles.blockText}>{t('client.calendar.detail.callWith', { time: props.time })}</Text>
    </View>
  );
}

function CallRequest(props: { dateStr: string }): React.JSX.Element {
  const { t } = useTranslation();
  const { isDark } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const fixed = getCalendarFixedColors(isDark);
  const [time, setTime] = useState('17:15');
  const [sent, setSent] = useState(false);
  const propose = useCreateCallProposalMutation();
  return (
    <View style={[styles.block, { backgroundColor: fixed.callRequest }]}>
      <Text style={styles.blockTitle}>{t('client.calendar.detail.scheduleCall')}</Text>
      <View style={styles.chips}>
        {QUICK_CALL_TIMES.map((option) => (
          <Pressable
            key={option}
            onPress={() => setTime(option)}
            style={[styles.chip, { backgroundColor: fixed.onCardOverlay }]}
          >
            <Text style={styles.chipText}>{option}</Text>
          </Pressable>
        ))}
      </View>
      <CallTimeSelect onChange={setTime} value={time} />
      <ActionButton
        label={t('client.calendar.detail.sendToCoach')}
        onPress={() => propose.mutate({ date: props.dateStr, time }, { onSuccess: () => setSent(true) })}
      />
      {sent ? <Text style={styles.blockText}>{t('client.calendar.detail.callSent', { time })}</Text> : null}
    </View>
  );
}

function ActionButton(props: { label: string; onPress: () => void }): React.JSX.Element {
  const { isDark } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const fixed = getCalendarFixedColors(isDark);
  return (
    <Pressable onPress={props.onPress} style={[styles.blockButton, { backgroundColor: fixed.onCardOverlay }]}>
      <Text style={styles.blockButtonText}>{props.label}</Text>
    </Pressable>
  );
}

const createStyles = (t: MobileTheme) => ({
  block: { borderRadius: 12, marginTop: 10, padding: 12 },
  blockButton: { borderRadius: 10, marginTop: 8, paddingVertical: 8 },
  blockButtonText: { color: t.textOnNavy, fontSize: 13, fontWeight: '700' as const, textAlign: 'center' as const },
  blockText: { color: t.textOnNavy, fontSize: 13, marginTop: 4 },
  blockTitle: { color: t.textOnNavy, fontSize: 13, fontWeight: '700' as const, marginBottom: 4 },
  chip: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  chips: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 6 },
  chipText: { color: t.textOnNavy, fontSize: 12 },
});
