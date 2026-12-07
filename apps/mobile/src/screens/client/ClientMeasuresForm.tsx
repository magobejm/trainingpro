import React, { useEffect, useState } from 'react';
import { Modal, Pressable, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import '../../i18n';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';
import { useUnitPreferences } from '../../store/client-preferences.store';
import { kgToDisplayWeight, weightUnitLabel, type WeightUnit } from '../../utils/units';
import { readMeasurementForm, type MeasurementKey } from './client-measures.helpers';
import { useRecordMeasurementMutation } from './use-client-progress';
import { readLatestWeightKg } from '../../health';

const FIELDS: MeasurementKey[] = ['weightKg', 'waistCm', 'hipCm', 'heightCm'];
const EMPTY: Record<MeasurementKey, string> = { heightCm: '', hipCm: '', waistCm: '', weightKg: '' };
const LABELS: Record<MeasurementKey, string> = {
  heightCm: 'client.measures.fields.height',
  hipCm: 'client.measures.fields.hip',
  waistCm: 'client.measures.fields.waist',
  weightKg: 'client.measures.fields.weight',
};

type Props = { onClose: () => void };

export function ClientMeasuresForm(props: Props): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const { weightUnit } = useUnitPreferences();
  const save = useRecordMeasurementMutation();
  const [values, setValues] = useState(EMPTY);
  const [error, setError] = useState('');
  useEffect(() => {
    void readLatestWeightKg().then((weight) => {
      const display = kgToDisplayWeight(weight, weightUnit, 1);
      if (display == null) return;
      setValues((current) => (current.weightKg ? current : { ...current, weightKg: String(display) }));
    });
  }, [weightUnit]);
  return (
    <Modal animationType={'fade'} onRequestClose={props.onClose} transparent visible>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>{t('client.measures.form.title')}</Text>
          {FIELDS.map((field) => (
            <MeasureField
              key={field}
              label={field === 'weightKg' ? `${t(LABELS[field])} (${weightUnitLabel(weightUnit)})` : t(LABELS[field])}
              onChange={(text) => setValues((prev) => ({ ...prev, [field]: text }))}
              value={values[field]}
            />
          ))}
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Pressable
            onPress={() => void submit(values, weightUnit, save.mutateAsync, setError, t, props.onClose)}
            style={styles.save}
          >
            <Text style={styles.saveText}>
              {save.isPending ? t('client.measures.form.saving') : t('client.measures.form.save')}
            </Text>
          </Pressable>
          <Pressable onPress={props.onClose}>
            <Text style={styles.cancel}>{t('client.measures.form.cancel')}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function MeasureField(props: { label: string; onChange: (text: string) => void; value: string }): React.JSX.Element {
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{props.label}</Text>
      <TextInput
        keyboardType={'decimal-pad'}
        onChangeText={props.onChange}
        placeholderTextColor={theme.textMuted}
        style={styles.input}
        value={props.value}
      />
    </View>
  );
}

async function submit(
  values: Record<MeasurementKey, string>,
  weightUnit: WeightUnit,
  mutate: ReturnType<typeof useRecordMeasurementMutation>['mutateAsync'],
  setError: (message: string) => void,
  t: (key: string) => string,
  onClose: () => void,
): Promise<void> {
  const parsed = readMeasurementForm(values, weightUnit);
  if ('error' in parsed) {
    setError(t(parsed.error === 'empty' ? 'client.measures.form.empty' : 'client.measures.form.invalid'));
    return;
  }
  try {
    await mutate(parsed.body);
    onClose();
  } catch {
    setError(t('client.measures.form.error'));
  }
}

const createStyles = (t: MobileTheme) => ({
  backdrop: {
    alignItems: 'center' as const,
    backgroundColor: t.overlay,
    flex: 1,
    justifyContent: 'center' as const,
    padding: 20,
  },
  cancel: { color: t.textMuted, fontWeight: '700' as const, textAlign: 'center' as const },
  card: { backgroundColor: t.bgCard, borderRadius: t.radiusLg, gap: 12, padding: 16, width: '100%' as const },
  error: { color: t.error, fontSize: 13 },
  field: { gap: 4 },
  input: {
    backgroundColor: t.bgSoft,
    borderColor: t.borderStrong,
    borderRadius: t.radiusSm,
    borderWidth: 1,
    color: t.textStrong,
    padding: 10,
  },
  label: { color: t.textMuted, fontSize: 12, fontWeight: '700' as const },
  save: { alignItems: 'center' as const, backgroundColor: t.accent, borderRadius: t.radiusFull, paddingVertical: 12 },
  saveText: { color: t.textOnNavy, fontWeight: '700' as const },
  title: { color: t.textStrong, fontSize: 18, fontWeight: '700' as const },
});
