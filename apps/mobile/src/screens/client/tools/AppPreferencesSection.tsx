import React, { useState } from 'react';
import { Linking, Platform, Pressable, Switch, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../../store/auth.store';
import { useClientPreferencesStore, type ThemeMode } from '../../../store/client-preferences.store';
import { useChatPresencePreferenceQuery, useSetChatPresencePreferenceMutation } from '../../../data/hooks/useChatPresence';
import { toggleDevicePushNotifications } from '../../../data/use-push-registration';
import type { AppLanguage, WeekStartDay } from '../../../features/timers/rest-sound.types';
import type { DistanceUnit, WeightUnit } from '../../../utils/units';
import { useToolsStyles } from './tools.styles';

export function AppPreferencesSection(): React.JSX.Element {
  const { t } = useTranslation();
  const ts = useToolsStyles();
  const prefs = useClientPreferencesStore();
  const accessToken = useAuthStore((state) => state.accessToken);
  const activeRole = useAuthStore((state) => state.activeRole);
  const [pushBusy, setPushBusy] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);

  const handleTogglePush = async (next: boolean) => {
    if (!accessToken || (activeRole !== 'client' && activeRole !== 'coach')) return;
    setPushBusy(true);
    setPermissionDenied(false);
    try {
      const outcome = await toggleDevicePushNotifications(next, { accessToken, activeRole });
      if (outcome === 'denied') setPermissionDenied(true);
    } finally {
      setPushBusy(false);
    }
  };

  return (
    <View style={{ gap: 10 }}>
      <Text style={ts.sectionTitle}>{t('mobile.client.tools.appSection')}</Text>
      <View style={ts.card}>
        <View style={ts.settingRow}>
          <View style={ts.settingMeta}>
            <Text style={ts.settingLabel}>{t('mobile.client.tools.keepAwake')}</Text>
            <Text style={ts.hint}>{t('mobile.client.tools.keepAwakeHint')}</Text>
          </View>
          <Switch
            accessibilityLabel={t('mobile.client.tools.keepAwake')}
            onValueChange={prefs.setKeepScreenAwake}
            value={prefs.keepScreenAwake}
          />
        </View>
        <View style={ts.divider} />
        <SegmentPreference
          label={t('mobile.client.tools.languageLabel')}
          onSelect={(val) => prefs.setLanguage(val as AppLanguage)}
          options={[
            { id: 'es', label: t('mobile.client.tools.langEs') },
            { id: 'en', label: t('mobile.client.tools.langEn') },
          ]}
          selected={prefs.language}
        />
        <View style={ts.divider} />
        <SegmentPreference
          label={t('mobile.client.tools.weekStartLabel')}
          onSelect={(val) => prefs.setWeekStart(val as WeekStartDay)}
          options={[
            { id: 'mon', label: t('mobile.client.tools.weekMonday') },
            { id: 'sun', label: t('mobile.client.tools.weekSunday') },
          ]}
          selected={prefs.weekStart}
        />
        <View style={ts.divider} />
        <PushRow
          busy={pushBusy}
          enabled={prefs.pushNotificationsEnabled}
          onToggle={(next) => void handleTogglePush(next)}
          permissionDenied={permissionDenied}
        />
        <View style={ts.divider} />
        <UnitsPreference
          distanceUnit={prefs.distanceUnit}
          onDistanceUnit={prefs.setDistanceUnit}
          onWeightUnit={prefs.setWeightUnit}
          weightUnit={prefs.weightUnit}
        />
        <View style={ts.divider} />
        <SegmentPreference
          hint={t('mobile.client.tools.themeHint')}
          label={t('mobile.client.tools.themeLabel')}
          onSelect={(val) => prefs.setThemeMode(val as ThemeMode)}
          options={[
            { id: 'light', label: t('mobile.client.tools.themeLight') },
            { id: 'dark', label: t('mobile.client.tools.themeDark') },
            { id: 'system', label: t('mobile.client.tools.themeSystem') },
          ]}
          selected={prefs.themeMode}
          testID="theme-preference"
        />
        <View style={ts.divider} />
        <CardViewRow enabled={prefs.cardView} onToggle={prefs.setCardView} />
        <View style={ts.divider} />
        <ChatPresenceRow />
      </View>
    </View>
  );
}

function CardViewRow(props: { enabled: boolean; onToggle: (next: boolean) => void }): React.JSX.Element {
  const { t } = useTranslation();
  const ts = useToolsStyles();
  return (
    <View style={ts.settingRow}>
      <View style={ts.settingMeta}>
        <Text style={ts.settingLabel}>{t('mobile.client.tools.cardViewLabel')}</Text>
        <Text style={ts.hint}>{t('mobile.client.tools.cardViewHint')}</Text>
      </View>
      <Switch
        accessibilityLabel={t('mobile.client.tools.cardViewLabel')}
        onValueChange={props.onToggle}
        testID="card-view-preference"
        value={props.enabled}
      />
    </View>
  );
}

function ChatPresenceRow(): React.JSX.Element {
  const { t } = useTranslation();
  const ts = useToolsStyles();
  const presenceQuery = useChatPresencePreferenceQuery();
  const presenceMutation = useSetChatPresencePreferenceMutation();
  const showOnlineStatus = presenceQuery.data?.showOnlineStatus ?? true;
  return (
    <View style={ts.settingRow}>
      <View style={ts.settingMeta}>
        <Text style={ts.settingLabel}>{t('chat.presence.privacyToggleLabel')}</Text>
      </View>
      <Switch
        accessibilityLabel={t('chat.presence.privacyToggleLabel')}
        disabled={presenceQuery.isLoading || presenceMutation.isPending}
        onValueChange={(next) => presenceMutation.mutate(next)}
        value={showOnlineStatus}
      />
    </View>
  );
}

function UnitsPreference(props: {
  distanceUnit: DistanceUnit;
  onDistanceUnit: (value: DistanceUnit) => void;
  onWeightUnit: (value: WeightUnit) => void;
  weightUnit: WeightUnit;
}) {
  const { t } = useTranslation();
  const ts = useToolsStyles();
  return (
    <View style={{ gap: 12 }} testID="units-preference">
      <View style={ts.settingMeta}>
        <Text style={ts.settingLabel}>{t('mobile.client.tools.unitsLabel')}</Text>
        <Text style={ts.hint}>{t('mobile.client.tools.unitsHint')}</Text>
      </View>
      <SegmentPreference
        label={t('mobile.client.tools.weightUnitLabel')}
        onSelect={(val) => props.onWeightUnit(val as WeightUnit)}
        options={[
          { id: 'kg', label: t('mobile.client.tools.unitKg') },
          { id: 'lb', label: t('mobile.client.tools.unitLb') },
        ]}
        selected={props.weightUnit}
      />
      <SegmentPreference
        label={t('mobile.client.tools.distanceUnitLabel')}
        onSelect={(val) => props.onDistanceUnit(val as DistanceUnit)}
        options={[
          { id: 'km', label: t('mobile.client.tools.unitKm') },
          { id: 'mi', label: t('mobile.client.tools.unitMi') },
        ]}
        selected={props.distanceUnit}
      />
    </View>
  );
}

function SegmentPreference(props: {
  hint?: string;
  label: string;
  onSelect: (id: string) => void;
  options: { id: string; label: string }[];
  selected: string;
  testID?: string;
}) {
  const ts = useToolsStyles();
  return (
    <View style={{ gap: 8 }} testID={props.testID}>
      <View style={ts.settingMeta}>
        <Text style={ts.settingLabel}>{props.label}</Text>
        {props.hint ? <Text style={ts.hint}>{props.hint}</Text> : null}
      </View>
      <View style={ts.segmentRow}>
        {props.options.map((opt) => {
          const active = props.selected === opt.id;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              key={opt.id}
              onPress={() => props.onSelect(opt.id)}
              style={[ts.segmentBtn, active && ts.segmentBtnActive]}
            >
              <Text style={[ts.segmentText, active && ts.segmentTextActive]}>{opt.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function PushRow(props: { busy: boolean; enabled: boolean; onToggle: (next: boolean) => void; permissionDenied: boolean }) {
  const { t } = useTranslation();
  const ts = useToolsStyles();
  const isWeb = Platform.OS === 'web';
  return (
    <View style={{ gap: 10 }}>
      <View style={[ts.settingRow, isWeb && ts.disabledRow]}>
        <View style={ts.settingMeta}>
          <Text style={ts.settingLabel}>{t('mobile.client.tools.pushLabel')}</Text>
          <Text style={ts.hint}>{isWeb ? t('mobile.client.tools.nativeOnlyHint') : t('mobile.client.tools.pushHint')}</Text>
        </View>
        <Switch
          accessibilityLabel={t('mobile.client.tools.pushLabel')}
          disabled={isWeb || props.busy}
          onValueChange={props.onToggle}
          value={isWeb ? false : props.enabled}
        />
      </View>
      {props.permissionDenied ? (
        <View style={ts.warningBox}>
          <Text style={ts.warningText}>{t('mobile.client.tools.pushPermissionDenied')}</Text>
          <Pressable accessibilityRole="button" onPress={() => void Linking.openSettings()} style={ts.linkButton}>
            <Text style={ts.linkButtonText}>{t('coach.notifications.openSettings')}</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
