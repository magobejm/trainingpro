import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import '../../i18n';
import { getCurrentLocale } from '../../i18n/locale';
import type { DayData, PlanDayView } from './client-calendar.helpers';
import { MOOD_EMOJI } from './client-calendar.helpers';
import { CalendarWorkoutList } from './ClientCalendarWorkouts';
import { getCalendarFixedColors } from './calendar-fixed-colors';
import { CalendarCallPanel } from './ClientCalendarCallPanel';
import { useSaveClientDayNoteMutation } from '../../data/hooks/useClientCalendar';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';

type DayDetailModalProps = {
  data: DayData | undefined;
  dateStr: string;
  onClose: () => void;
  onOpenPlanDay?: (planDayId: string, view: PlanDayView) => void;
  onOpenSession: (sessionId: string) => void;
  onOpenTest?: (scheduleId: string) => void;
  exerciseCountFor: (planDayId: string | null, dateStr?: string) => number | null;
};

const MODAL_ANIM = 'fade' as const;

export function DayDetailModal({
  data,
  dateStr,
  exerciseCountFor,
  onClose,
  onOpenPlanDay,
  onOpenSession,
  onOpenTest,
}: DayDetailModalProps): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const date = new Date(`${dateStr}T12:00:00`);
  const dateLabel = date.toLocaleDateString(getCurrentLocale(), { day: 'numeric', month: 'long', weekday: 'long' });
  const moodEmoji = data?.mood !== null && data?.mood !== undefined ? (MOOD_EMOJI[data.mood] ?? null) : null;
  const hasWorkout = (data?.workouts.length ?? 0) > 0;

  return (
    <Modal animationType={MODAL_ANIM} onRequestClose={onClose} transparent>
      <Pressable onPress={onClose} style={styles.backdrop} />
      <View style={styles.card}>
        <ScrollView>
          <Text style={styles.dateLabel}>{dateLabel}</Text>
          <View style={styles.titleRow}>
            <Text style={styles.badge}>
              {hasWorkout ? t('client.calendar.chip.workout') : t('client.calendar.chip.rest')}
            </Text>
          </View>
          {data?.physicalTest ? (
            <Pressable onPress={() => onOpenTest?.(data.physicalTest!.scheduleId)} style={styles.summaryCard}>
              <Text style={styles.summaryTitle}>{data.physicalTest.name}</Text>
              <Text style={styles.summaryHint}>{t('client.calendar.chip.test')}</Text>
            </Pressable>
          ) : null}
          <CalendarWorkoutList
            data={data}
            dateStr={dateStr}
            exerciseCountFor={exerciseCountFor}
            onOpenPlanDay={(planDayId, view) => onOpenPlanDay?.(planDayId, view)}
            onOpenSession={onOpenSession}
          />
          {moodEmoji ? <Text style={styles.mood}>{moodEmoji}</Text> : null}
          <CoachNotes notes={data?.coachNotes ?? []} />
          <ClientNoteEditor dateStr={dateStr} initial={data?.clientNote ?? ''} />
          <CalendarCallPanel call={data?.call ?? null} dateStr={dateStr} scheduledCall={data?.scheduledCall ?? null} />
        </ScrollView>
        <Pressable onPress={onClose} style={styles.btnPrimary}>
          <Text style={styles.btnPrimaryText}>{t('client.calendar.detail.close')}</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

function CoachNotes(props: { notes: string[] }): React.JSX.Element | null {
  const { t } = useTranslation();
  const { isDark } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const fixed = getCalendarFixedColors(isDark);
  if (props.notes.length === 0) return null;
  return (
    <View style={[styles.block, { backgroundColor: fixed.coachNote }]}>
      <Text style={styles.blockTitle}>{t('client.calendar.detail.coachNotes')}</Text>
      {props.notes.map((note) => (
        <Text key={note} style={styles.blockText}>
          {note}
        </Text>
      ))}
    </View>
  );
}

export function ClientNoteEditor(props: { dateStr: string; initial: string }): React.JSX.Element {
  const { t } = useTranslation();
  const { isDark, theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const fixed = getCalendarFixedColors(isDark);
  const [draft, setDraft] = useState({ date: props.dateStr, dirty: false, saved: false, text: props.initial });
  if (draft.date !== props.dateStr) {
    setDraft({ date: props.dateStr, dirty: false, saved: false, text: props.initial });
  } else if (!draft.dirty && draft.text !== props.initial) {
    setDraft({ ...draft, text: props.initial });
  }
  const content = draft.date === props.dateStr ? draft.text : props.initial;
  const saved = draft.date === props.dateStr && draft.saved;
  const save = useSaveClientDayNoteMutation();
  return (
    <View style={[styles.block, { backgroundColor: fixed.clientNote }]}>
      <Text style={styles.blockTitle}>{t('client.calendar.detail.myNotes')}</Text>
      <TextInput
        multiline
        onChangeText={(text) => setDraft({ date: props.dateStr, dirty: true, saved: false, text })}
        placeholder={t('client.calendar.detail.myNotesPlaceholder')}
        placeholderTextColor={theme.textMuted}
        style={styles.noteInput}
        value={content}
      />
      <Pressable
        onPress={() =>
          save.mutate(
            { content, date: props.dateStr },
            { onSuccess: () => setDraft({ date: props.dateStr, dirty: true, saved: true, text: content }) },
          )
        }
        style={[styles.blockButton, { backgroundColor: fixed.onCardOverlay }]}
      >
        <Text style={styles.blockButtonText}>{t('client.calendar.detail.saveNote')}</Text>
      </Pressable>
      {saved ? <Text style={styles.blockText}>{t('client.calendar.detail.noteSaved')}</Text> : null}
    </View>
  );
}

const createStyles = (t: MobileTheme) => ({
  backdrop: { backgroundColor: t.overlay, bottom: 0, left: 0, position: 'absolute' as const, right: 0, top: 0 },
  badge: {
    backgroundColor: t.accentSoft,
    borderRadius: t.radiusFull,
    color: t.accentText,
    fontSize: 11,
    fontWeight: '700' as const,
    overflow: 'hidden' as const,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  block: { borderRadius: 12, marginTop: 10, padding: 12 },
  blockButton: { borderRadius: 10, marginTop: 8, paddingVertical: 8 },
  blockButtonText: { color: t.textOnNavy, fontSize: 13, fontWeight: '700' as const, textAlign: 'center' as const },
  blockText: { color: t.textOnNavy, fontSize: 13, marginTop: 4 },
  blockTitle: { color: t.textOnNavy, fontSize: 13, fontWeight: '700' as const, marginBottom: 4 },
  btnPrimary: {
    alignItems: 'center' as const,
    backgroundColor: t.accent,
    borderRadius: t.radiusSm,
    marginTop: 12,
    paddingVertical: 12,
  },
  btnPrimaryText: { color: t.textOnNavy, fontWeight: '700' as const },
  card: {
    backgroundColor: t.bgCard,
    borderColor: t.border,
    borderRadius: t.radius2xl,
    borderWidth: 1,
    bottom: 40,
    elevation: 8,
    left: 20,
    padding: 20,
    position: 'absolute' as const,
    right: 20,
    top: 60,
  },
  dateLabel: {
    color: t.accentText,
    fontSize: 12,
    fontWeight: '700' as const,
    marginBottom: 4,
    textTransform: 'uppercase' as const,
  },
  mood: { fontSize: 24, marginTop: 4 },
  noteInput: {
    backgroundColor: t.bgSoft,
    borderColor: t.border,
    borderRadius: 8,
    borderWidth: 1,
    color: t.textStrong,
    fontSize: 13,
    minHeight: 60,
    padding: 10,
  },
  summaryCard: {
    backgroundColor: t.bgSoft,
    borderColor: t.border,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 8,
    padding: 12,
  },
  summaryHint: { color: t.textMuted, fontSize: 12, marginTop: 2 },
  summaryTitle: { color: t.textStrong, fontSize: 14, fontWeight: '700' as const },
  titleRow: { alignItems: 'center' as const, flexDirection: 'row' as const, gap: 8 },
});
