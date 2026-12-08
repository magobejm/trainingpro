import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Modal, colors, fontSize, radius, space } from '@trainerpro/ui';

type Translate = (key: string, options?: Record<string, unknown>) => string;

export function WeekConfirmModal(props: {
  errorMessage: string | null;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  summary: string[];
  t: Translate;
  visible: boolean;
}): React.JSX.Element | null {
  if (!props.visible) return null;
  const { summary, t } = props;
  return (
    <Modal
      closeLabel={t('common.cancel')}
      footer={
        <>
          <Button disabled={props.loading} label={t('common.cancel')} onPress={props.onCancel} variant="secondary" />
          <Button
            disabled={summary.length === 0}
            label={t('coach.clientRoutine.edit.confirmApply')}
            loading={props.loading}
            onPress={props.onConfirm}
            variant="primary"
          />
        </>
      }
      onClose={props.onCancel}
      size="md"
      title={t('coach.clientRoutine.edit.confirmTitle')}
      visible={props.visible}
    >
      <View style={styles.body}>
        <Text style={styles.subtitle}>{t('coach.clientRoutine.edit.confirmSubtitle')}</Text>
        {summary.length > 0 ? (
          <View style={styles.list}>
            {summary.map((line, index) => (
              <View key={`${index}-${line}`} style={styles.row}>
                <Text style={styles.bullet}>{'•'}</Text>
                <Text style={styles.line}>{line}</Text>
              </View>
            ))}
          </View>
        ) : null}
        {props.errorMessage ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{props.errorMessage}</Text>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.md },
  bullet: { color: colors.primary, fontSize: fontSize.sm, fontWeight: '700' },
  errorBox: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    padding: space.sm,
  },
  errorText: { color: colors.danger, fontSize: fontSize.xs },
  line: { color: colors.text, flex: 1, fontSize: fontSize.sm, lineHeight: 20 },
  list: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: space.xs,
    padding: space.md,
  },
  row: { alignItems: 'flex-start', flexDirection: 'row', gap: space.sm },
  subtitle: { color: colors.textMuted, fontSize: fontSize.sm, lineHeight: 20 },
});
