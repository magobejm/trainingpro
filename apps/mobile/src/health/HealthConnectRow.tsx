import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { HEALTH_ACCESS_LABEL, type HealthAccess } from './health-access';
import { readHealthAccess, readHealthSnapshot, requestHealthAccess, revokeHealthAccess } from './index';
import type { HealthSnapshot } from './provider';
import { todayHealthLines } from './today-health';
import { useUnitPreferences } from '../store/client-preferences.store';
import { useClientShellStyles } from '../shell/client/client-shell.styles';
import { useThemedStyles, type MobileTheme } from '../theme/theme';

export function HealthConnectRow(): React.JSX.Element {
  const { t } = useTranslation();
  const s = useClientShellStyles();
  const styles = useThemedStyles(createStyles);
  const { weightUnit } = useUnitPreferences();
  const [access, setAccess] = useState<HealthAccess>('unavailable');
  const [notice, setNotice] = useState('');
  const [snapshot, setSnapshot] = useState<HealthSnapshot | null>(null);
  const lines = todayHealthLines(snapshot, weightUnit);
  const refresh = (): void => {
    void loadHealth(setAccess, setSnapshot);
  };
  useEffect(refresh, [t]);
  return (
    <View>
      <Pressable
        onPress={access === 'connected' ? undefined : () => void requestHealthAccess().then(refresh)}
        style={({ pressed }) => [s.moreItem, pressed && access !== 'connected' && { opacity: 0.9 }]}
      >
        <View style={s.moreItemLeft}>
          <View style={s.moreItemIcon}>
            <Text style={styles.heartIcon}>{'♡'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.moreItemLabel}>
              {t(access === 'connected' ? 'mobile.client.health.name' : 'mobile.client.health.connect')}
            </Text>
            <Text style={styles.hint}>
              {t(access === 'connected' ? 'mobile.client.link.connected' : HEALTH_ACCESS_LABEL[access])}
            </Text>
            {lines.map((line) => (
              <Text key={line.id} style={styles.hint}>
                {t(line.key, line.values)}
              </Text>
            ))}
            {access === 'connected' && lines.length === 0 ? (
              <Text style={styles.hint}>{t('mobile.client.health.emptyToday')}</Text>
            ) : null}
            {notice ? <Text style={styles.hint}>{notice}</Text> : null}
          </View>
        </View>
      </Pressable>
      {access === 'connected' ? (
        <Pressable
          onPress={() => void disconnect(setNotice, t, refresh)}
          style={({ pressed }) => [s.moreItem, pressed && { opacity: 0.9 }]}
        >
          <Text style={s.moreItemLabel}>{t('mobile.client.link.disconnect', { name: t('mobile.client.health.name') })}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    heartIcon: { color: t.accentText, fontSize: 22 },
    hint: { color: t.textMuted, marginTop: 4 },
  });
}

async function loadHealth(
  setAccess: (value: HealthAccess) => void,
  setSnapshot: (value: HealthSnapshot | null) => void,
): Promise<void> {
  const next = await readHealthAccess();
  setAccess(next);
  if (next !== 'connected') {
    setSnapshot(null);
    return;
  }
  setSnapshot(await readHealthSnapshot());
}

async function disconnect(
  setNotice: (value: string) => void,
  t: (key: string) => string,
  refresh: () => void,
): Promise<void> {
  const result = await revokeHealthAccess();
  setNotice(result === 'pending' ? t('mobile.client.health.pending') : '');
  refresh();
}
