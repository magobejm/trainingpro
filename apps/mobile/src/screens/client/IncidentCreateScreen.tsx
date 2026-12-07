import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { FilterChips } from '@trainerpro/ui';
import '../../i18n';
import type { FeedbackCategory } from '../../data/hooks/useClientNotes';
import { useCreateIncidentMutation } from '../../data/hooks/useIncidents';
import { FeedbackCategoryPicker } from './FeedbackCategoryPicker';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';

type Severity = 'CRITICAL' | 'HIGH' | 'LOW' | 'MEDIUM';

export function IncidentCreateScreen(): React.JSX.Element {
  const vm = useIncidentCreateViewModel(undefined);
  return <IncidentCreateView {...vm} />;
}

export function IncidentCreatePanel({ onCreated }: { onCreated?: () => void }): React.JSX.Element {
  const vm = useIncidentCreateViewModel(onCreated);
  return <IncidentCreateView {...vm} />;
}

function useIncidentCreateViewModel(onCreated: (() => void) | undefined) {
  const { t } = useTranslation();
  const fields = useIncidentFields();
  const mutation = useCreateIncidentMutation();
  const severityOptions = useMemo(() => mapSeverityOptions(t), [t]);
  const onSubmit = () => {
    if (!fields.scope) return;
    mutation.mutate(
      {
        category: fields.scope,
        description: fields.description,
        sessionId: fields.sessionId || null,
        sessionItemId: fields.sessionItemId || null,
        severity: fields.severity,
      },
      { onSuccess: onCreated },
    );
  };
  return {
    ...fields,
    isSuccess: mutation.isSuccess,
    onSubmit,
    severityOptions,
    t,
  };
}

function useIncidentFields() {
  const [description, setDescription] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [sessionItemId, setSessionItemId] = useState('');
  const [severity, setSeverity] = useState<Severity>('MEDIUM');
  const [scope, setScope] = useState<FeedbackCategory | null>(null);
  return {
    description,
    sessionId,
    sessionItemId,
    scope,
    setDescription,
    setScope,
    setSessionId,
    setSessionItemId,
    setSeverity,
    severity,
  };
}

type ViewModel = ReturnType<typeof useIncidentCreateViewModel>;

function IncidentCreateView(props: ViewModel) {
  const styles = useThemedStyles(createStyles);
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={styles.title}>{props.t('client.incident.title')}</Text>
      <Text style={styles.subtitle}>{props.t('client.incident.subtitle')}</Text>
      <View style={styles.card}>
        <FeedbackCategoryPicker onChange={props.setScope} value={props.scope} />
      </View>
      <SeverityCard {...props} />
      <DescriptionCard {...props} />
      <SessionLinkCard {...props} />
      <Pressable
        disabled={props.scope === null}
        onPress={props.onSubmit}
        style={[styles.button, props.scope === null ? styles.buttonDisabled : null]}
      >
        <Text style={styles.buttonLabel}>{props.t('client.incident.submit')}</Text>
      </Pressable>
      {props.isSuccess ? <Text style={styles.success}>{props.t('client.incident.success')}</Text> : null}
    </ScrollView>
  );
}

function SeverityCard(props: ViewModel) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.card}>
      <Text style={styles.label}>{props.t('client.incident.severity')}</Text>
      <FilterChips activeId={props.severity} items={props.severityOptions} onSelect={toSelect(props)} />
    </View>
  );
}

function DescriptionCard(props: ViewModel) {
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.card}>
      <Text style={styles.label}>{props.t('client.incident.description')}</Text>
      <TextInput
        multiline
        onChangeText={props.setDescription}
        placeholder={props.t('client.incident.descriptionPlaceholder')}
        placeholderTextColor={theme.textMuted}
        style={styles.textArea}
        value={props.description}
      />
    </View>
  );
}

function SessionLinkCard(props: ViewModel) {
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.card}>
      <Text style={styles.label}>{props.t('client.incident.sessionId')}</Text>
      <TextInput
        onChangeText={props.setSessionId}
        placeholder={props.t('client.incident.sessionIdPlaceholder')}
        placeholderTextColor={theme.textMuted}
        style={styles.input}
        value={props.sessionId}
      />
      <Text style={styles.label}>{props.t('client.incident.sessionItemId')}</Text>
      <TextInput
        onChangeText={props.setSessionItemId}
        placeholder={props.t('client.incident.sessionItemIdPlaceholder')}
        placeholderTextColor={theme.textMuted}
        style={styles.input}
        value={props.sessionItemId}
      />
    </View>
  );
}

function toSelect(props: ViewModel) {
  return (id: string) => {
    props.setSeverity(id as Severity);
  };
}

function mapSeverityOptions(t: (key: string) => string) {
  return [
    { id: 'LOW', label: t('client.incident.severity.low') },
    { id: 'MEDIUM', label: t('client.incident.severity.medium') },
    { id: 'HIGH', label: t('client.incident.severity.high') },
    { id: 'CRITICAL', label: t('client.incident.severity.critical') },
  ];
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    buttonDisabled: { opacity: 0.45 },
    button: {
      alignItems: 'center',
      backgroundColor: t.accent,
      borderRadius: 12,
      justifyContent: 'center',
      minHeight: 44,
      paddingHorizontal: 20,
      width: '100%',
    },
    buttonLabel: {
      color: t.textOnNavy,
      fontSize: 14,
      fontWeight: '800',
    },
    card: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusMd,
      borderWidth: 1,
      gap: 10,
      padding: 14,
      width: '100%',
    },
    input: {
      backgroundColor: t.bgSoft,
      borderColor: t.border,
      borderRadius: t.radiusSm,
      borderWidth: 1,
      color: t.textStrong,
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    label: {
      color: t.textStrong,
      fontSize: 14,
      fontWeight: '700',
    },
    page: {
      alignItems: 'center',
      backgroundColor: t.bgSoft,
      gap: 12,
      minHeight: '100%',
      padding: 16,
    },
    subtitle: {
      color: t.textMuted,
      fontSize: 13,
      width: '100%',
    },
    success: {
      color: t.accentText,
      fontSize: 13,
      fontWeight: '700',
      width: '100%',
    },
    textArea: {
      backgroundColor: t.bgSoft,
      borderColor: t.border,
      borderRadius: t.radiusSm,
      borderWidth: 1,
      color: t.textStrong,
      minHeight: 90,
      paddingHorizontal: 12,
      paddingVertical: 10,
      textAlignVertical: 'top',
    },
    title: {
      color: t.textStrong,
      fontSize: 24,
      fontWeight: '800',
      width: '100%',
    },
  });
}
