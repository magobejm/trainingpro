import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { PrimaryButton } from '../../theme/primitives';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import type { UnitPreferences } from '../../utils/units';
import { getSetColumns, readTargetValue, type SetFieldKey, type SetRowState } from './active-exercise.helpers';
import { loggedDraft } from './active-exercise.save';
import { CurrentSetFields } from './ActiveExerciseSetPanel';
import type { RunRound, RunStep } from './circuit-rounds';
import { RomScaleModal } from './RomScaleModal';

type Props = {
  busy: boolean;
  final: boolean;
  letters: boolean;
  onSave: (drafts: Record<string, SetRowState>) => Promise<boolean>;
  rounds: RunRound[];
  units: UnitPreferences;
};

export function CircuitRoundReview(props: Props): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const [drafts, setDrafts] = useState<Record<string, SetRowState>>({});
  const [romKey, setRomKey] = useState<null | string>(null);
  const draftOf = (step: RunStep): SetRowState => drafts[step.key] ?? loggedDraft(step.item, step.setIndex, props.units);
  const change = (step: RunStep, key: SetFieldKey, value: string) =>
    setDrafts((current) => ({ ...current, [step.key]: { ...draftOf(step), ...current[step.key], [key]: value } }));
  const title = props.final
    ? t('mobile.client.circuit.finalReview')
    : t('mobile.client.circuit.roundDone', { round: props.rounds[0]?.round ?? 1 });
  return (
    <Modal animationType={'slide'} onRequestClose={() => undefined} transparent visible>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.hint}>{t('mobile.client.circuit.reviewHint')}</Text>
          <ScrollView contentContainerStyle={styles.list} keyboardShouldPersistTaps={'handled'}>
            {props.rounds.map((round) => (
              <View key={round.round} style={styles.roundBlock}>
                {props.final && props.rounds.length > 1 ? (
                  <Text style={styles.roundTitle}>{t('mobile.client.circuit.roundLabel', { round: round.round })}</Text>
                ) : null}
                {round.steps.map((step) => (
                  <StepEditor
                    draft={draftOf(step)}
                    key={step.key}
                    letters={props.letters}
                    onChange={(key, value) => change(step, key, value)}
                    onOpenRom={() => setRomKey(step.key)}
                    step={step}
                    units={props.units}
                  />
                ))}
              </View>
            ))}
          </ScrollView>
          <PrimaryButton
            disabled={props.busy}
            label={props.final ? t('mobile.client.circuit.saveFinish') : t('mobile.client.circuit.saveContinue')}
            onPress={() => void props.onSave(drafts)}
          />
        </View>
      </View>
      <RomScaleModal
        onClose={() => setRomKey(null)}
        onSave={(value) => {
          const step = props.rounds.flatMap((round) => round.steps).find((entry) => entry.key === romKey);
          if (step) change(step, 'rom', value as string);
          setRomKey(null);
        }}
        value={romKey ? (drafts[romKey]?.rom ?? '') : ''}
        visible={romKey != null}
      />
    </Modal>
  );
}

function StepEditor(props: {
  draft: SetRowState;
  letters: boolean;
  onChange: (key: SetFieldKey, value: string) => void;
  onOpenRom: () => void;
  step: RunStep;
  units: UnitPreferences;
}): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const { item, setIndex } = props.step;
  const columns = getSetColumns(item, props.units);
  const targets = Object.fromEntries(columns.map((c) => [c.key, readTargetValue(item, setIndex, c.key, props.units)]));
  const prefix = props.letters ? `A${props.step.position + 1} · ` : '';
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{`${prefix}${item.displayName} · ${t('client.today.set')} ${setIndex}`}</Text>
      <CurrentSetFields
        columns={columns}
        draft={props.draft}
        onChange={props.onChange}
        onFocus={() => undefined}
        onOpenRom={props.onOpenRom}
        t={t}
        targets={targets}
        units={props.units}
      />
    </View>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    backdrop: { backgroundColor: t.overlay, flex: 1, justifyContent: 'flex-end' },
    sheet: {
      backgroundColor: t.bgSoft,
      borderTopLeftRadius: t.radius2xl,
      borderTopRightRadius: t.radius2xl,
      gap: 12,
      maxHeight: '90%',
      padding: 16,
    },
    title: { color: t.textStrong, fontSize: 20, fontWeight: '800' },
    hint: { color: t.textMuted, fontSize: 13 },
    list: { gap: 12, paddingBottom: 8 },
    roundBlock: { gap: 8 },
    roundTitle: { color: t.accentText, fontSize: 14, fontWeight: '800' },
    card: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusXl,
      borderWidth: 1,
      gap: 10,
      padding: 12,
    },
    cardTitle: { color: t.textStrong, fontSize: 15, fontWeight: '700' },
  });
}
