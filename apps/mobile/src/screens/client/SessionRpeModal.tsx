import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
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
import { completeRpeValue, sanitizeRpeInput } from './effort-input.utils';
import {
  cleanSessionComment,
  clampSessionRpe,
  SESSION_COMMENT_MAX_CHARS,
  DEFAULT_SESSION_RPE,
  formatSessionRpe,
  SESSION_RPE_STEP,
  sessionRpeBand,
} from './session-rpe.utils';

type Props = {
  isSubmitting: boolean;
  visible: boolean;
  onClose: () => void;
  onSubmit: (input: { comment: string | null; sessionRpe: number | null }) => void;
};

export function SessionRpeModal(props: Props): React.JSX.Element {
  const { t } = useTranslation();
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const [draft, setDraft] = useState(formatSessionRpe(DEFAULT_SESSION_RPE));
  const [comment, setComment] = useState('');
  const sessionRpe = completeRpeValue(draft);

  useEffect(() => {
    if (props.visible) {
      setDraft(formatSessionRpe(DEFAULT_SESSION_RPE));
      setComment('');
    }
  }, [props.visible]);

  return (
    <Modal animationType={'fade'} onRequestClose={props.onClose} transparent visible={props.visible}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
        style={styles.backdrop}
      >
        <View style={styles.sheet}>
          <Pressable onPress={props.onClose} style={styles.closeBtn}>
            <Text style={styles.closeText}>{'✕'}</Text>
          </Pressable>
          <View style={styles.header}>
            <View style={styles.iconWrap}>
              <Text style={styles.icon}>{'⏱️'}</Text>
            </View>
            <View style={styles.headerText}>
              <Text style={styles.title}>{t('mobile.client.rpe.title')}</Text>
              <Text style={styles.subtitle}>{t('mobile.client.rpe.subtitle')}</Text>
            </View>
          </View>
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps={'handled'}
            showsVerticalScrollIndicator={false}
            style={styles.scrollView}
          >
            <SessionRpeCard draft={draft} onChange={setDraft} />
            <Text style={styles.commentLabel}>{t('mobile.client.rpe.commentLabel')}</Text>
            <TextInput
              accessibilityLabel={t('mobile.client.rpe.commentLabel')}
              maxLength={SESSION_COMMENT_MAX_CHARS}
              multiline
              onChangeText={setComment}
              placeholder={t('mobile.client.rpe.commentPlaceholder')}
              placeholderTextColor={theme.textMuted}
              style={styles.commentInput}
              textAlignVertical={'top'}
              value={comment}
            />
          </ScrollView>
          <Pressable
            disabled={props.isSubmitting || sessionRpe == null}
            onPress={() => {
              if (sessionRpe == null) return;
              props.onSubmit({ comment: cleanSessionComment(comment), sessionRpe });
            }}
            style={[styles.saveBtn, props.isSubmitting || sessionRpe == null ? styles.saveBtnDisabled : null]}
          >
            <Text style={styles.saveText}>{t('mobile.client.rpe.save')}</Text>
          </Pressable>
          <Pressable
            disabled={props.isSubmitting}
            onPress={() => props.onSubmit({ comment: cleanSessionComment(comment), sessionRpe: null })}
            style={styles.skipBtn}
          >
            <Text style={styles.skipText}>{t('mobile.client.rpe.skip')}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function SessionRpeCard(props: { draft: string; onChange: (value: string) => void }): React.JSX.Element {
  const { t } = useTranslation();
  const { isDark, theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const current = completeRpeValue(props.draft) ?? DEFAULT_SESSION_RPE;
  const band = sessionRpeBand(current, isDark);
  const label = t(`mobile.client.rpe.band.${band.key}.label`);
  const hint = t(`mobile.client.rpe.band.${band.key}.hint`);
  const step = (delta: number) => {
    const base = completeRpeValue(props.draft) ?? completeRpeValue(props.draft.replace(/[.,]$/, '')) ?? DEFAULT_SESSION_RPE;
    props.onChange(formatSessionRpe(clampSessionRpe(base + delta)));
  };

  return (
    <View style={styles.card}>
      <Text style={styles.question}>{t('mobile.client.rpe.question')}</Text>
      <Text style={styles.help}>{t('mobile.client.rpe.help')}</Text>
      <View style={styles.valueRow}>
        <Pressable onPress={() => step(-SESSION_RPE_STEP)} style={styles.stepBtn}>
          <Text style={styles.stepText}>{'-0.5'}</Text>
        </Pressable>
        <View style={styles.valueWrap}>
          <TextInput
            accessibilityLabel={t('mobile.client.rpe.question')}
            keyboardType={'decimal-pad'}
            onChangeText={(value) => props.onChange(sanitizeRpeInput(value))}
            placeholderTextColor={theme.textMuted}
            selectTextOnFocus
            style={styles.value}
            value={props.draft}
          />
          <Text style={styles.valueMax}>{'/ 10'}</Text>
        </View>
        <Pressable onPress={() => step(SESSION_RPE_STEP)} style={styles.stepBtn}>
          <Text style={styles.stepText}>{'+0.5'}</Text>
        </Pressable>
      </View>
      <View style={[styles.band, { backgroundColor: band.bg, borderColor: band.border }]}>
        <Text style={[styles.bandText, { color: band.text }]}>
          {`${label} • `}
          <Text style={styles.bandHint}>{hint}</Text>
        </Text>
      </View>
    </View>
  );
}

function createModalStyles(t: MobileTheme) {
  return {
    backdrop: {
      alignItems: 'center' as const,
      backgroundColor: t.overlay,
      flex: 1,
      justifyContent: 'center' as const,
      padding: 12,
    },
    closeBtn: {
      alignItems: 'center' as const,
      backgroundColor: t.accentSoft,
      borderRadius: t.radiusFull,
      height: 32,
      justifyContent: 'center' as const,
      position: 'absolute' as const,
      right: 16,
      top: 16,
      width: 32,
      zIndex: 2,
    },
    closeText: { color: t.accentText, fontSize: 14, fontWeight: '700' as const },
    commentInput: {
      backgroundColor: t.bgSoft,
      borderColor: t.border,
      borderRadius: t.radiusLg,
      borderWidth: 1,
      color: t.textStrong,
      fontSize: 14,
      minHeight: 84,
      padding: 10,
    },
    commentLabel: { color: t.textStrong, fontSize: 13, fontWeight: '800' as const, marginBottom: 6, marginTop: 14 },
    header: { alignItems: 'center' as const, flexDirection: 'row' as const, gap: 10, marginBottom: 16, paddingRight: 32 },
    headerText: { flex: 1 },
    icon: { fontSize: 18 },
    iconWrap: {
      alignItems: 'center' as const,
      backgroundColor: t.indigoSoft,
      borderRadius: t.radiusLg,
      height: 36,
      justifyContent: 'center' as const,
      width: 36,
    },
    saveBtn: {
      alignItems: 'center' as const,
      backgroundColor: t.accent,
      borderRadius: t.radiusLg,
      marginTop: 8,
      paddingVertical: 14,
    },
    saveBtnDisabled: { opacity: 0.45 },
    saveText: { color: t.textOnNavy, fontSize: 14, fontWeight: '800' as const },
    scroll: { paddingBottom: 8 },
    scrollView: { flexGrow: 0, flexShrink: 1 },
    sheet: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: 32,
      borderWidth: 1,
      flexShrink: 1,
      maxHeight: '90%' as const,
      maxWidth: 480,
      padding: 16,
      width: '100%' as const,
    },
    skipBtn: { alignItems: 'center' as const, paddingVertical: 12 },
    skipText: { color: t.accentText, fontSize: 13, fontWeight: '800' as const },
    subtitle: { color: t.indigo, fontSize: 12, fontWeight: '600' as const },
    title: { color: t.textStrong, fontSize: 17, fontWeight: '800' as const },
  };
}

function createCardStyles(t: MobileTheme) {
  return {
    band: { borderRadius: 12, borderWidth: 1, marginBottom: 12, paddingHorizontal: 10, paddingVertical: 10 },
    bandHint: { fontWeight: '500' as const, opacity: 0.9 },
    bandText: { fontSize: 12, fontWeight: '800' as const, textAlign: 'center' as const },
    card: {
      backgroundColor: t.bgSoft,
      borderColor: t.border,
      borderRadius: t.radiusLg,
      borderWidth: 1,
      padding: 12,
    },
    help: { color: t.accentText, fontSize: 12, fontWeight: '600' as const, marginBottom: 16 },
    question: { color: t.textStrong, fontSize: 14, fontWeight: '800' as const, marginBottom: 4 },
    stepBtn: {
      alignItems: 'center' as const,
      backgroundColor: t.indigoSoft,
      borderRadius: 12,
      height: 48,
      justifyContent: 'center' as const,
      width: 48,
    },
    stepText: { color: t.text, fontSize: 12, fontWeight: '800' as const },
    value: {
      backgroundColor: t.bgCard,
      color: t.textStrong,
      fontSize: 32,
      fontWeight: '900' as const,
      height: 52,
      padding: 0,
      textAlign: 'center' as const,
      width: 80,
    },
    valueMax: { color: t.indigo, fontSize: 14, fontWeight: '800' as const },
    valueRow: {
      alignItems: 'center' as const,
      backgroundColor: t.bgCard,
      borderColor: t.indigoSoft,
      borderRadius: t.radiusLg,
      borderWidth: 1,
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      marginBottom: 12,
      padding: 8,
    },
    valueWrap: { alignItems: 'center' as const },
  };
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    ...createModalStyles(t),
    ...createCardStyles(t),
  });
}
