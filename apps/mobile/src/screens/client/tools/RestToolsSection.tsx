import React from 'react';
import { Platform, Pressable, Switch, Text, View } from 'react-native';
import Slider from '@react-native-community/slider';
import { useTranslation } from 'react-i18next';
import { useMobileTheme } from '../../../theme/theme';
import { useClientPreferencesStore } from '../../../store/client-preferences.store';
import { DEFAULT_REST_OPTIONS, REST_SHIFT_OPTIONS, REST_SOUND_OPTIONS } from '../../../features/timers/rest-sound.types';
import { previewRestSound, unlockRestAudio } from '../../../features/timers/rest-sound';
import { useToolsStyles } from './tools.styles';

export function RestToolsSection(): React.JSX.Element {
  const { t } = useTranslation();
  const ts = useToolsStyles();
  const prefs = useClientPreferencesStore();
  const soundMuted = prefs.restSound === 'none';

  return (
    <View style={{ gap: 10 }}>
      <Text style={ts.sectionTitle}>{t('mobile.client.tools.restSection')}</Text>
      <View style={ts.card}>
        <SoundPicker
          mixWithMusic={prefs.restMixWithMusic}
          onSelect={prefs.setRestSound}
          selected={prefs.restSound}
          volume={prefs.restSoundVolume}
        />
        <View style={ts.divider} />
        <VolumeRow disabled={soundMuted} onChange={prefs.setRestSoundVolume} value={prefs.restSoundVolume} />
        <View style={ts.divider} />
        <ToggleRow
          disabled={soundMuted}
          hint={
            Platform.OS === 'web' ? t('mobile.client.tools.mixWithMusicWebHint') : t('mobile.client.tools.mixWithMusicHint')
          }
          label={t('mobile.client.tools.mixWithMusic')}
          onChange={prefs.setRestMixWithMusic}
          value={prefs.restMixWithMusic}
        />
        <ToggleRow
          disabled={soundMuted}
          hint={t('mobile.client.tools.countdownBeepsHint')}
          label={t('mobile.client.tools.countdownBeeps')}
          onChange={prefs.setRestCountdownBeeps}
          value={prefs.restCountdownBeeps}
        />
        <ToggleRow
          label={t('mobile.client.tools.vibration')}
          onChange={prefs.setRestVibration}
          value={prefs.restVibration}
        />
        <ToggleRow
          disabled={Platform.OS === 'web'}
          hint={
            Platform.OS === 'web' ? t('mobile.client.tools.nativeOnlyHint') : t('mobile.client.tools.backgroundNoticeHint')
          }
          label={t('mobile.client.tools.backgroundNotice')}
          onChange={prefs.setRestBackgroundNotice}
          value={prefs.restBackgroundNotice}
        />
        <ToggleRow label={t('mobile.client.rest.autoStart')} onChange={prefs.setAutoStartRest} value={prefs.autoStartRest} />
        <View style={ts.divider} />
        <ShiftSelector onSelect={prefs.setRestShiftSeconds} selected={prefs.restShiftSeconds} />
        <DefaultRestSelector onSelect={prefs.setDefaultRestSeconds} selected={prefs.defaultRestSeconds} />
      </View>
    </View>
  );
}

function SoundPicker(props: {
  mixWithMusic: boolean;
  onSelect: (id: (typeof REST_SOUND_OPTIONS)[number]['id']) => void;
  selected: (typeof REST_SOUND_OPTIONS)[number]['id'];
  volume: number;
}): React.JSX.Element {
  const { t } = useTranslation();
  const ts = useToolsStyles();
  const handleTest = () => {
    unlockRestAudio();
    void previewRestSound(props.selected, props.volume, props.mixWithMusic);
  };
  return (
    <View style={{ gap: 10 }}>
      <View style={ts.headerRow}>
        <Text style={ts.settingLabel}>{t('mobile.client.tools.soundLabel')}</Text>
        <Pressable
          accessibilityLabel={t('mobile.client.tools.testSound')}
          accessibilityRole="button"
          disabled={props.selected === 'none'}
          onPress={handleTest}
          style={[ts.testBtn, props.selected === 'none' && ts.chipDisabled]}
        >
          <Text style={ts.testBtnText}>{t('mobile.client.tools.testSound')}</Text>
        </Pressable>
      </View>
      <View style={ts.chipGrid}>
        {REST_SOUND_OPTIONS.map((option) => {
          const active = props.selected === option.id;
          return (
            <Pressable
              accessibilityRole="button"
              key={option.id}
              onPress={() => {
                props.onSelect(option.id);
                unlockRestAudio();
                if (option.id !== 'none') {
                  void previewRestSound(option.id, props.volume, props.mixWithMusic);
                }
              }}
              style={[ts.chip, active && ts.chipActive]}
            >
              <Text style={[ts.chipText, active && ts.chipTextActive]}>{t(option.labelKey)}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function VolumeRow(props: { disabled: boolean; onChange: (value: number) => void; value: number }) {
  const { t } = useTranslation();
  const { theme } = useMobileTheme();
  const ts = useToolsStyles();
  const percent = Math.round(props.value * 100);
  return (
    <View style={props.disabled ? ts.disabledRow : undefined}>
      <View style={ts.headerRow}>
        <Text style={ts.settingLabel}>{t('mobile.client.tools.volumeLabel')}</Text>
        <Text style={ts.hint}>{`${percent} %`}</Text>
      </View>
      <Slider
        disabled={props.disabled}
        maximumTrackTintColor={theme.borderStrong}
        maximumValue={1}
        minimumTrackTintColor={theme.accent}
        minimumValue={0.1}
        onSlidingComplete={props.onChange}
        onValueChange={props.onChange}
        step={0.05}
        thumbTintColor={theme.accent}
        value={props.value}
      />
    </View>
  );
}

function ToggleRow(props: {
  disabled?: boolean;
  hint?: string;
  label: string;
  onChange: (value: boolean) => void;
  value: boolean;
}) {
  const ts = useToolsStyles();
  return (
    <View style={[ts.settingRow, props.disabled && ts.disabledRow]}>
      <View style={ts.settingMeta}>
        <Text style={ts.settingLabel}>{props.label}</Text>
        {props.hint ? <Text style={ts.hint}>{props.hint}</Text> : null}
      </View>
      <Switch
        accessibilityLabel={props.label}
        disabled={props.disabled}
        onValueChange={props.onChange}
        value={props.value}
      />
    </View>
  );
}

function ShiftSelector(props: {
  onSelect: (value: (typeof REST_SHIFT_OPTIONS)[number]) => void;
  selected: (typeof REST_SHIFT_OPTIONS)[number];
}) {
  const { t } = useTranslation();
  const ts = useToolsStyles();
  return (
    <View style={{ gap: 8 }}>
      <Text style={ts.settingLabel}>{t('mobile.client.tools.shiftLabel')}</Text>
      <View style={ts.segmentRow}>
        {REST_SHIFT_OPTIONS.map((sec) => {
          const active = props.selected === sec;
          return (
            <Pressable
              accessibilityRole="button"
              key={String(sec)}
              onPress={() => props.onSelect(sec)}
              style={[ts.segmentBtn, active && ts.segmentBtnActive]}
            >
              <Text style={[ts.segmentText, active && ts.segmentTextActive]}>
                {t('mobile.client.tools.shiftOption', { seconds: sec })}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function DefaultRestSelector(props: {
  onSelect: (value: (typeof DEFAULT_REST_OPTIONS)[number]) => void;
  selected: (typeof DEFAULT_REST_OPTIONS)[number];
}) {
  const { t } = useTranslation();
  const ts = useToolsStyles();
  return (
    <View style={{ gap: 8 }}>
      <View style={{ gap: 2 }}>
        <Text style={ts.settingLabel}>{t('mobile.client.tools.defaultRestLabel')}</Text>
        <Text style={ts.hint}>{t('mobile.client.tools.defaultRestHint')}</Text>
      </View>
      <View style={ts.segmentRow}>
        {DEFAULT_REST_OPTIONS.map((sec) => {
          const active = props.selected === sec;
          const label = sec === 0 ? t('mobile.client.tools.off') : `${sec} s`;
          return (
            <Pressable
              accessibilityRole="button"
              key={String(sec)}
              onPress={() => props.onSelect(sec)}
              style={[ts.segmentBtn, active && ts.segmentBtnActive]}
            >
              <Text style={[ts.segmentText, active && ts.segmentTextActive]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
