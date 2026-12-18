import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import '../../i18n';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';
import { commitProfileNote } from './client-profile-edit';

type Props = {
  onClose: () => void;
  onSave: (value: string | null) => Promise<unknown>;
  title: string;
  value: string | null;
  visible: boolean;
};

export function ClientProfileNoteSheet(props: Props): React.JSX.Element {
  const { t } = useTranslation();
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const [draft, setDraft] = useState(props.value ?? '');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!props.visible) return;
    setDraft(props.value ?? '');
    setMessage('');
  }, [props.value, props.visible]);
  return (
    <Modal animationType={'fade'} onRequestClose={props.onClose} transparent visible={props.visible}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
        style={styles.backdrop}
      >
        <View style={styles.card}>
          <Text style={styles.title}>{props.title}</Text>
          <TextInput
            editable={!saving}
            maxLength={2000}
            multiline
            onChangeText={setDraft}
            placeholder={t('mobile.client.profile.noteEmpty')}
            placeholderTextColor={theme.textMuted}
            style={styles.input}
            textAlignVertical={'top'}
            value={draft}
          />
          {message ? <Text style={styles.error}>{message}</Text> : null}
          <View style={styles.actions}>
            <Pressable disabled={saving} onPress={props.onClose} style={styles.close}>
              <Text style={styles.closeText}>{t('mobile.client.profile.noteClose')}</Text>
            </Pressable>
            <Pressable
              disabled={saving}
              onPress={() => void persistNote(props, draft, setMessage, setSaving, t)}
              style={styles.save}
            >
              <Text style={styles.saveText}>
                {t(saving ? 'mobile.client.profile.saving' : 'mobile.client.profile.save')}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

async function persistNote(
  props: Props,
  draft: string,
  setMessage: (message: string) => void,
  setSaving: (saving: boolean) => void,
  t: (key: string) => string,
): Promise<void> {
  const parsed = commitProfileNote(props.value, draft);
  if ('error' in parsed) {
    setMessage(t('mobile.client.profile.invalid'));
    return;
  }
  if ('skip' in parsed) {
    props.onClose();
    return;
  }
  setSaving(true);
  try {
    await props.onSave(parsed.value);
    props.onClose();
  } catch {
    setMessage(t('mobile.client.profile.saveError'));
  } finally {
    setSaving(false);
  }
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    actions: { flexDirection: 'row', gap: 8 },
    backdrop: { alignItems: 'center', backgroundColor: t.overlay, flex: 1, justifyContent: 'center', padding: 20 },
    card: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusLg,
      borderWidth: 1,
      gap: 12,
      maxWidth: 480,
      padding: 16,
      width: '100%',
    },
    close: {
      alignItems: 'center',
      borderColor: t.borderStrong,
      borderRadius: t.radiusFull,
      borderWidth: 1,
      flex: 1,
      paddingVertical: 12,
    },
    closeText: { color: t.textStrong, fontWeight: '700' },
    error: { color: t.error, fontSize: 13 },
    input: {
      backgroundColor: t.bgSoft,
      borderColor: t.border,
      borderRadius: t.radiusMd,
      borderWidth: 1,
      color: t.textStrong,
      fontSize: 15,
      lineHeight: 22,
      minHeight: 120,
      padding: 12,
    },
    save: {
      alignItems: 'center',
      backgroundColor: t.accent,
      borderRadius: t.radiusFull,
      flex: 1,
      paddingVertical: 12,
    },
    saveText: { color: t.textOnNavy, fontWeight: '700' },
    title: { color: t.textStrong, fontSize: 18, fontWeight: '700' },
  });
}
