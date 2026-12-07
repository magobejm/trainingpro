import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useIncidentsListQuery } from '../../data/hooks/useIncidents';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';

/** Muestra el ajuste que el coach dejó en una incidencia, para tenerlo a mano al empezar la sesión. */
export function SessionAdjustmentNote(): React.JSX.Element | null {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const query = useIncidentsListQuery();
  const note = (query.data ?? []).find((item) => item.adjustmentDraft)?.adjustmentDraft;
  if (!note) return null;
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{t('client.incidents.adjustment')}</Text>
      <Text style={styles.body}>{note}</Text>
    </View>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    body: { color: t.textStrong, fontSize: 14 },
    card: {
      backgroundColor: t.accentSoft,
      borderRadius: t.radiusMd,
      marginHorizontal: 16,
      marginTop: 8,
      padding: 12,
    },
    title: { color: t.accentText, fontSize: 12, fontWeight: '800' },
  });
}
