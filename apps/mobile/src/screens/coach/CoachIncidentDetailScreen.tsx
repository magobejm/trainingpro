import React from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import '../../i18n';
import { useIncidentQuery, useRespondIncidentMutation, useReviewIncidentMutation } from '../../data/hooks/useIncidentDetail';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';

type Props = {
  incidentId: string;
};

export function CoachIncidentDetailScreen(props: Props): React.JSX.Element {
  const { t } = useTranslation();
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const query = useIncidentQuery(props.incidentId);
  const review = useReviewIncidentMutation(props.incidentId);
  const respond = useRespondIncidentMutation(props.incidentId);
  const [response, setResponse] = React.useState('');
  if (query.isLoading) {
    return <ActivityIndicator color={theme.accentText} />;
  }
  if (!query.data) {
    return <Text style={styles.error}>{t('coach.notice.loadError')}</Text>;
  }
  const incident = query.data;
  return (
    <View style={styles.page}>
      <Text style={styles.title}>{t('coach.notice.incidentTitle')}</Text>
      <Text style={styles.body}>{incident.description}</Text>
      <Text style={styles.status}>{t(`coach.notice.incidentStatus.${incident.status}`)}</Text>
      {incident.coachResponse ? <Text style={styles.body}>{incident.coachResponse}</Text> : null}
      {incident.status === 'OPEN' ? (
        <Pressable onPress={() => review.mutate()} style={styles.button}>
          <Text style={styles.buttonLabel}>{t('coach.notice.incidentReview')}</Text>
        </Pressable>
      ) : null}
      <TextInput
        onChangeText={setResponse}
        placeholder={t('coach.notice.incidentPlaceholder')}
        placeholderTextColor={theme.textMuted}
        style={styles.input}
        value={response}
      />
      <Pressable disabled={response.trim().length < 2} onPress={() => respond.mutate(response.trim())} style={styles.button}>
        <Text style={styles.buttonLabel}>{t('coach.notice.incidentSend')}</Text>
      </Pressable>
    </View>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    body: { color: t.text, fontSize: 15 },
    button: {
      alignItems: 'center',
      backgroundColor: t.accent,
      borderRadius: 10,
      minHeight: 40,
      justifyContent: 'center',
    },
    buttonLabel: { color: t.textOnNavy, fontSize: 14, fontWeight: '800' },
    error: { color: t.error, fontSize: 14, padding: 18 },
    input: {
      backgroundColor: t.bgCard,
      borderColor: t.borderStrong,
      borderRadius: 10,
      borderWidth: 1,
      color: t.textStrong,
      minHeight: 72,
      padding: 10,
    },
    page: { backgroundColor: t.bgSoft, flex: 1, gap: 12, padding: 18 },
    status: { color: t.textMuted, fontSize: 13, fontWeight: '700' },
    title: { color: t.textStrong, fontSize: 22, fontWeight: '800' },
  });
}
