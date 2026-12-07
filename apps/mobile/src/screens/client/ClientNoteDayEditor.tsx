import React, { useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import '../../i18n';
import { useClientCalendarEventsQuery, useSaveClientDayNoteMutation } from '../../data/hooks/useClientCalendar';
import { OverlayBackHeader } from '../../shell/client/client-shell.primitives';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';
import { dayLabel, shiftDate } from './client-notes.helpers';

type Props = {
  date: string;
  knownContent: string | null;
  onClose: () => void;
  onShift: (date: string) => void;
};

export function ClientNoteDayEditor(props: Props): React.JSX.Element {
  const { t } = useTranslation();
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const calendar = useClientCalendarEventsQuery(props.date, props.date);
  const remote = calendar.data?.data.find((event) => event.type === 'client_note')?.content ?? null;
  if (props.knownContent === null && calendar.isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={theme.accentText} />
      </View>
    );
  }
  if (props.knownContent === null && calendar.isError) {
    return (
      <View style={styles.screen}>
        <OverlayBackHeader onClose={props.onClose} title={t('client.diary.title')} />
        <Text style={styles.error}>{t('client.diary.loadError')}</Text>
      </View>
    );
  }
  return (
    <NoteDraft
      content={props.knownContent ?? remote ?? ''}
      date={props.date}
      key={props.date}
      onClose={props.onClose}
      onShift={props.onShift}
    />
  );
}

function NoteDraft(props: {
  content: string;
  date: string;
  onClose: () => void;
  onShift: (date: string) => void;
}): React.JSX.Element {
  const { i18n, t } = useTranslation();
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const save = useSaveClientDayNoteMutation();
  const [draft, setDraft] = useState(props.content);
  const [saved, setSaved] = useState(false);
  const label = dayLabel(props.date, i18n.language);
  return (
    <View style={styles.screen}>
      <OverlayBackHeader onClose={props.onClose} title={label} />
      <View style={styles.nav}>
        <Pressable onPress={() => props.onShift(shiftDate(props.date, -1))} style={styles.navButton}>
          <Text style={styles.navText}>{t('client.diary.previousDay')}</Text>
        </Pressable>
        <Pressable onPress={() => props.onShift(shiftDate(props.date, 1))} style={styles.navButton}>
          <Text style={styles.navText}>{t('client.diary.nextDay')}</Text>
        </Pressable>
      </View>
      <TextInput
        multiline
        onChangeText={(value) => {
          setDraft(value);
          setSaved(false);
        }}
        placeholder={t('client.diary.placeholder')}
        placeholderTextColor={theme.textMuted}
        style={styles.input}
        textAlignVertical={'top'}
        value={draft}
      />
      <Pressable
        onPress={() => save.mutate({ content: draft, date: props.date }, { onSuccess: () => setSaved(true) })}
        style={styles.save}
      >
        <Text style={styles.saveText}>{t('client.diary.save')}</Text>
      </Pressable>
      {saved ? <Text style={styles.saved}>{t('client.diary.saved')}</Text> : null}
    </View>
  );
}

const createStyles = (t: MobileTheme) => ({
  error: { color: t.textMuted, marginHorizontal: 16, marginTop: 24, textAlign: 'center' as const },
  input: {
    backgroundColor: t.bgCard,
    borderColor: t.border,
    borderRadius: 12,
    borderWidth: 1,
    color: t.textStrong,
    flex: 1,
    fontSize: 16,
    marginHorizontal: 16,
    padding: 14,
  },
  loading: { alignItems: 'center' as const, backgroundColor: t.bg, flex: 1, justifyContent: 'center' as const },
  nav: { flexDirection: 'row' as const, gap: 8, marginBottom: 12, marginHorizontal: 16 },
  navButton: {
    backgroundColor: t.bgCard,
    borderColor: t.border,
    borderRadius: 12,
    borderWidth: 1,
    flex: 1,
    paddingVertical: 10,
  },
  navText: { color: t.accentText, fontWeight: '700' as const, textAlign: 'center' as const },
  save: {
    backgroundColor: t.accent,
    borderRadius: 12,
    marginHorizontal: 16,
    marginTop: 12,
    paddingVertical: 14,
  },
  saveText: { color: t.textOnNavy, fontWeight: '700' as const, textAlign: 'center' as const },
  saved: { color: t.success, fontWeight: '600' as const, marginVertical: 10, textAlign: 'center' as const },
  screen: { backgroundColor: t.bg, flex: 1, paddingBottom: 24 },
});
