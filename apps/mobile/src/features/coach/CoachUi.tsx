import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';

export function CoachPage({ title, children, onBack }: { title: string; children: React.ReactNode; onBack?: () => void }) {
  const styles = useCoachUi();
  return (
    <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps={'handled'} contentContainerStyle={styles.content}>
        <View style={styles.row}>
          {onBack ? <CoachButton label={'‹'} onPress={onBack} /> : null}
          <Text accessibilityRole={'header'} style={styles.title}>
            {title}
          </Text>
        </View>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
export function CoachButton({
  label,
  onPress,
  disabled,
  loading,
  danger,
  variant = 'primary',
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  danger?: boolean;
  variant?: 'primary' | 'secondary';
}) {
  const { theme } = useMobileTheme();
  const styles = useCoachUi();
  const secondary = variant === 'secondary' && !danger;
  return (
    <Pressable
      accessibilityRole={'button'}
      accessibilityState={{ disabled: disabled || loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={[
        styles.button,
        secondary && styles.secondaryButton,
        danger && styles.danger,
        (disabled || loading) && styles.disabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={danger ? theme.error : secondary ? theme.textStrong : theme.textOnNavy} />
      ) : (
        <Text style={[styles.buttonText, secondary && styles.secondaryButtonText, danger && styles.dangerText]}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}
export function CoachField({
  label,
  value,
  onChange,
  numeric,
  multiline,
  secure,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  numeric?: boolean;
  multiline?: boolean;
  secure?: boolean;
}) {
  const { theme } = useMobileTheme();
  const styles = useCoachUi();
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={theme.textMuted}
        value={value}
        onChangeText={onChange}
        keyboardType={numeric ? 'decimal-pad' : 'default'}
        multiline={multiline}
        secureTextEntry={secure}
        style={[styles.input, multiline && styles.multiline]}
      />
    </View>
  );
}
export function CoachDateField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const { theme } = useMobileTheme();
  const styles = useCoachUi();
  if (Platform.OS === 'web') {
    return (
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        {React.createElement('input', {
          'aria-label': label,
          onChange: (event: { target: { value: string } }) => onChange(event.target.value),
          style: {
            backgroundColor: theme.bgCard,
            borderColor: theme.border,
            borderRadius: 10,
            borderStyle: 'solid',
            borderWidth: 1,
            color: theme.textStrong,
            fontSize: 16,
            minHeight: 44,
            paddingLeft: 12,
            paddingRight: 12,
          },
          type: 'date',
          value,
        })}
      </View>
    );
  }
  return <CoachField label={label} onChange={onChange} value={value} />;
}
export function CoachSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  const [open, setOpen] = useState(false);
  const { t } = useTranslation();
  const styles = useCoachUi();
  if (options.length > 6)
    return (
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        <CoachButton
          label={(options.find((option) => option.value === value)?.label ?? t('coachWorkspace.choose')) + ' ▾'}
          onPress={() => setOpen(true)}
        />
        <CoachChoiceDialog
          visible={open}
          label={label}
          options={options}
          onClose={() => setOpen(false)}
          onSelect={(next) => {
            onChange(next);
            setOpen(false);
          }}
        />
      </View>
    );
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        {options.map((option) => (
          <Pressable
            accessibilityRole={'radio'}
            accessibilityState={{ checked: option.value === value }}
            onPress={() => onChange(option.value)}
            key={option.value}
            style={[styles.chip, option.value === value && styles.chipSelected]}
          >
            <Text style={[styles.chipText, option.value === value && styles.chipTextSelected]}>{option.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
function CoachChoiceDialog({
  visible,
  label,
  options,
  onClose,
  onSelect,
}: {
  visible: boolean;
  label: string;
  options: { value: string; label: string }[];
  onClose: () => void;
  onSelect: (value: string) => void;
}) {
  const { t } = useTranslation();
  const styles = useCoachUi();
  const [search, setSearch] = useState('');
  return (
    <Modal visible={visible} transparent animationType={'fade'} onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <View style={styles.modalSheet}>
          <Text style={styles.label}>{label}</Text>
          <CoachField label={t('coachWorkspace.search')} value={search} onChange={setSearch} />
          <FlatList
            data={options.filter((option) => option.label.toLocaleLowerCase().includes(search.toLocaleLowerCase()))}
            keyExtractor={(option) => option.value}
            keyboardShouldPersistTaps={'handled'}
            renderItem={({ item }) => (
              <CoachButton
                label={item.label}
                onPress={() => {
                  onSelect(item.value);
                  setSearch('');
                }}
              />
            )}
          />
          <CoachButton label={t('coachWorkspace.cancel')} onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}
type QueryState = { isLoading: boolean; isError: boolean; error?: unknown; data?: unknown; refetch: () => unknown };
export function CoachStatus({ query, empty }: { query: QueryState; empty?: boolean }) {
  const { t } = useTranslation();
  const { theme } = useMobileTheme();
  const styles = useCoachUi();
  if (query.isLoading)
    return <ActivityIndicator accessibilityLabel={t('coachWorkspace.loading')} color={theme.accentText} />;
  if (query.isError)
    return (
      <View style={styles.card}>
        <Text style={styles.error}>{t('coachWorkspace.loadError')}</Text>
        <CoachButton label={t('coachWorkspace.retry')} onPress={() => void query.refetch()} />
      </View>
    );
  return empty ? <Text style={styles.muted}>{t('coachWorkspace.empty')}</Text> : null;
}
export function CoachConflict({ conflict, onDiscard }: { conflict: boolean; onDiscard: () => void }) {
  const { t } = useTranslation();
  const styles = useCoachUi();
  return conflict ? (
    <View style={styles.card}>
      <Text style={styles.error}>{t('coachWorkspace.conflict')}</Text>
      <CoachButton label={t('coachWorkspace.reload')} onPress={onDiscard} />
    </View>
  ) : null;
}
export function confirmCoachDelete(label: string, action: () => void, t: (key: string) => string) {
  if (Platform.OS === 'web') {
    const browser = globalThis as { confirm?: (message: string) => boolean };
    if (browser.confirm?.(label)) action();
  } else
    Alert.alert(t('coachWorkspace.confirmDelete'), label, [
      { text: t('coachWorkspace.cancel'), style: 'cancel' },
      { text: t('coachWorkspace.delete'), style: 'destructive', onPress: action },
    ]);
}

function createCoachUiStyles(t: MobileTheme) {
  return StyleSheet.create({
    modalBackdrop: { flex: 1, backgroundColor: t.overlay, padding: 20, justifyContent: 'center' },
    modalSheet: { backgroundColor: t.bgSoft, borderRadius: t.radiusLg, padding: 16, maxHeight: '80%', gap: 12 },
    page: { flex: 1, minHeight: 0, backgroundColor: t.bgSoft },
    content: { padding: 16, gap: 16, paddingBottom: 32 },
    title: { color: t.textStrong, fontSize: 24, fontWeight: '800', flexShrink: 1 },
    card: {
      backgroundColor: t.bgCard,
      borderRadius: t.radiusLg,
      padding: 16,
      gap: 12,
      borderWidth: 1,
      borderColor: t.border,
    },
    row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
    field: { gap: 6 },
    label: { color: t.text, fontWeight: '600', fontSize: 14 },
    input: {
      minHeight: 44,
      padding: 12,
      color: t.textStrong,
      backgroundColor: t.bgCard,
      borderRadius: t.radiusSm,
      borderWidth: 1,
      borderColor: t.borderStrong,
      fontSize: 16,
    },
    multiline: { minHeight: 92, textAlignVertical: 'top' },
    button: {
      minHeight: 44,
      borderRadius: t.radiusSm,
      backgroundColor: t.accent,
      paddingVertical: 12,
      paddingHorizontal: 16,
      alignItems: 'center',
      justifyContent: 'center',
    },
    buttonText: { color: t.textOnNavy, fontWeight: '700', fontSize: 14 },
    secondaryButton: { backgroundColor: t.bgCard, borderWidth: 1, borderColor: t.borderStrong },
    secondaryButtonText: { color: t.textStrong },
    danger: { backgroundColor: t.bgCard, borderColor: t.error, borderWidth: 1 },
    dangerText: { color: t.error },
    disabled: { opacity: 0.45 },
    chip: {
      minHeight: 44,
      borderRadius: t.radiusFull,
      backgroundColor: t.accentSoft,
      paddingHorizontal: 14,
      justifyContent: 'center',
    },
    chipSelected: { backgroundColor: t.accent },
    chipText: { color: t.text },
    chipTextSelected: { color: t.textOnNavy },
    muted: { color: t.textMuted, fontSize: 14 },
    error: { color: t.error, fontSize: 14 },
    text: { color: t.text, fontSize: 16 },
  });
}

export function useCoachUi() {
  return useThemedStyles(createCoachUiStyles);
}
