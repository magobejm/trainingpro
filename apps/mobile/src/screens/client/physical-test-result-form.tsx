import { physicalTestFields, type PhysicalTestFieldKey } from '@trainerpro/shared';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import '../../i18n';
import { useRecordPhysicalTestResultMutation, type PhysicalTestResultView } from '../../data/hooks/usePhysicalTests';
import { useClientMeQuery } from '../../data/hooks/useClientMeQuery';
import { useUnitPreferences } from '../../store/client-preferences.store';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';
import { weightUnitLabel, type WeightUnit } from '../../utils/units';
import { buildPhysicalTestInput, initialPhysicalTestValues } from './physical-test-result.helpers';

type Props = {
  onSaved: (result: PhysicalTestResultView) => void;
  scheduleId?: string;
  showTitle?: boolean;
  testId: string;
  testName: string;
};

const DECIMAL_PAD = 'decimal-pad' as const;

export function PhysicalTestResultForm(props: Props): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const { weightUnit } = useUnitPreferences();
  const clientQuery = useClientMeQuery();
  const mutation = useRecordPhysicalTestResultMutation();
  const fields = useMemo(() => physicalTestFields(props.testName), [props.testName]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [eyesClosed, setEyesClosed] = useState(false);
  const [gender, setGender] = useState<'F' | 'M'>('M');
  const [level, setLevel] = useState<'Avanzado' | 'Recreacional'>('Recreacional');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const client = clientQuery.data;
    if (!client) return;
    setValues((prev) => ({ ...initialPhysicalTestValues(client, weightUnit), ...filled(prev) }));
    if (client.sex === 'female') setGender('F');
    else if (client.sex === 'male') setGender('M');
  }, [clientQuery.data, weightUnit]);

  const submit = async () => {
    const age = Number(values.age);
    if (!Number.isInteger(age) || age < 5) {
      setError(t('client.physicalTests.form.ageRequired'));
      return;
    }
    const input = buildPhysicalTestInput(fields, values, { age, eyesClosed, gender, level }, weightUnit);
    try {
      const result = await mutation.mutateAsync({ input, scheduleId: props.scheduleId, testId: props.testId });
      props.onSaved(result);
    } catch {
      setError(t('client.physicalTests.form.submitError'));
    }
  };

  return (
    <View style={styles.form}>
      {props.showTitle === false ? null : <Text style={styles.infoTitle}>{t('client.physicalTests.recordTitle')}</Text>}
      {fields.map((field) => (
        <Field
          eyesClosed={eyesClosed}
          field={field}
          gender={gender}
          key={field}
          level={level}
          onEyes={setEyesClosed}
          onGender={setGender}
          onLevel={setLevel}
          onValue={(value) => setValues((prev) => ({ ...prev, [field]: value }))}
          t={t}
          value={values[field] ?? ''}
          weightUnit={weightUnit}
        />
      ))}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable disabled={mutation.isPending} onPress={() => void submit()} style={styles.primary}>
        <Text style={styles.primaryText}>
          {mutation.isPending ? t('client.physicalTests.form.saving') : t('client.physicalTests.form.submit')}
        </Text>
      </Pressable>
    </View>
  );
}

function Field(props: {
  eyesClosed: boolean;
  field: PhysicalTestFieldKey;
  gender: 'F' | 'M';
  level: 'Avanzado' | 'Recreacional';
  onEyes: (value: boolean) => void;
  onGender: (value: 'F' | 'M') => void;
  onLevel: (value: 'Avanzado' | 'Recreacional') => void;
  onValue: (value: string) => void;
  t: TFunction;
  value: string;
  weightUnit: WeightUnit;
}): React.JSX.Element {
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  if (props.field === 'gender') {
    return (
      <Choice
        label={props.t('client.physicalTests.form.gender')}
        onPick={(value) => props.onGender(value as 'F' | 'M')}
        options={[
          { id: 'M', label: props.t('client.physicalTests.form.male') },
          { id: 'F', label: props.t('client.physicalTests.form.female') },
        ]}
        selected={props.gender}
      />
    );
  }
  if (props.field === 'eyesClosed') {
    return (
      <Choice
        label={props.t('client.physicalTests.form.eyesClosed')}
        onPick={(value) => props.onEyes(value === 'closed')}
        options={[
          { id: 'open', label: props.t('client.physicalTests.form.eyesOpen') },
          { id: 'closed', label: props.t('client.physicalTests.form.eyesClosedOption') },
        ]}
        selected={props.eyesClosed ? 'closed' : 'open'}
      />
    );
  }
  if (props.field === 'level') {
    return (
      <Choice
        label={props.t('client.physicalTests.form.level')}
        onPick={(value) => props.onLevel(value as 'Avanzado' | 'Recreacional')}
        options={[
          { id: 'Recreacional', label: props.t('client.physicalTests.form.levelRecreational') },
          { id: 'Avanzado', label: props.t('client.physicalTests.form.levelAdvanced') },
        ]}
        selected={props.level}
      />
    );
  }
  const label =
    props.field === 'weight'
      ? props.t('client.physicalTests.form.weightUnit', { unit: weightUnitLabel(props.weightUnit) })
      : props.t(`client.physicalTests.form.${props.field}`);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        keyboardType={DECIMAL_PAD}
        onChangeText={props.onValue}
        placeholderTextColor={theme.textMuted}
        style={styles.input}
        value={props.value}
      />
    </View>
  );
}

function Choice(props: {
  label: string;
  onPick: (id: string) => void;
  options: Array<{ id: string; label: string }>;
  selected: string;
}): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{props.label}</Text>
      <View style={styles.choices}>
        {props.options.map((option) => (
          <Pressable
            key={option.id}
            onPress={() => props.onPick(option.id)}
            style={[styles.choice, props.selected === option.id && styles.choiceOn]}
          >
            <Text style={[styles.choiceText, props.selected === option.id && styles.choiceTextOn]}>{option.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function filled(values: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(values).filter(([, value]) => value !== ''));
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    choice: { borderColor: t.border, borderRadius: 10, borderWidth: 1, flex: 1, paddingVertical: 10 },
    choiceOn: { backgroundColor: t.accent, borderColor: t.accent },
    choiceText: { color: t.textMuted, fontWeight: '700', textAlign: 'center' },
    choiceTextOn: { color: t.textOnNavy },
    choices: { flexDirection: 'row', gap: 8 },
    error: { color: t.error, fontSize: 13 },
    field: { gap: 6 },
    form: { backgroundColor: t.bgCard, borderColor: t.border, borderRadius: 16, borderWidth: 1, gap: 10, padding: 14 },
    infoTitle: { color: t.accentText, fontSize: 12, fontWeight: '800', textTransform: 'uppercase' },
    input: {
      backgroundColor: t.bgSoft,
      borderColor: t.border,
      borderRadius: 10,
      borderWidth: 1,
      color: t.textStrong,
      fontWeight: '700',
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    label: { color: t.textMuted, fontSize: 12, fontWeight: '700' },
    primary: { alignItems: 'center', backgroundColor: t.accent, borderRadius: 12, paddingVertical: 12 },
    primaryText: { color: t.textOnNavy, fontWeight: '800' },
  });
}
