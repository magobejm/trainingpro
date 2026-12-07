import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { CoachButton, CoachField, CoachPage, CoachStatus } from '../../features/coach/CoachUi';
import {
  useBillingEstimateQuery,
  useOrgOccupancyQuery,
  useUpdateClientLimitMutation,
} from '../../data/hooks/useOrgSubscription';
import { useLogout } from '../../data/hooks/useAuthMutations';
import { PasswordChangeForm } from '../../screens/auth/PasswordChangeForm';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';

export function AdminSubscriptionScreen(): React.JSX.Element {
  const { t } = useTranslation();
  const logout = useLogout();
  return (
    <CoachPage title={t('mobile.admin.subscription.title')}>
      <OccupancyCard />
      <BillingCard />
      <PasswordChangeForm />
      <CoachButton danger label={t('mobile.admin.logout')} onPress={logout} />
    </CoachPage>
  );
}

function OccupancyCard(): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const query = useOrgOccupancyQuery();
  const update = useUpdateClientLimitMutation();
  const [value, setValue] = React.useState('');
  const parsed = Number(value);
  const valid = value.trim() !== '' && Number.isInteger(parsed) && parsed >= 0;
  return (
    <View style={styles.card}>
      <CoachStatus query={query} />
      {query.data ? (
        <>
          <Text style={styles.label}>{t('mobile.admin.subscription.current', { count: query.data.activeClientCount })}</Text>
          <Text style={styles.label}>{t('mobile.admin.subscription.limit', { count: query.data.clientLimit })}</Text>
        </>
      ) : null}
      <CoachField label={t('mobile.admin.subscription.newLimit')} numeric onChange={setValue} value={value} />
      {value.trim() !== '' && !valid ? <Text style={styles.error}>{t('mobile.admin.subscription.invalid')}</Text> : null}
      <CoachButton
        disabled={!valid}
        label={t('mobile.admin.subscription.save')}
        loading={update.isPending}
        onPress={() => update.mutate(parsed, { onSuccess: () => setValue('') })}
      />
      {update.isSuccess ? <Text style={styles.muted}>{t('mobile.admin.subscription.saved')}</Text> : null}
      {update.isError ? <Text style={styles.error}>{t('mobile.admin.coaches.error')}</Text> : null}
    </View>
  );
}

function BillingCard(): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const query = useBillingEstimateQuery();
  const billing = query.data;
  const empty = '—';
  return (
    <View style={styles.card}>
      <CoachStatus query={query} />
      <Text style={styles.label}>{t('mobile.admin.billing.title')}</Text>
      <Text style={styles.muted}>
        {billing
          ? t('mobile.admin.billing.estimate', { count: billing.clientLimit, price: billing.estimatedMonthly })
          : empty}
      </Text>
      <Text style={styles.muted}>
        {billing
          ? t('mobile.admin.billing.billable', { count: billing.peakActiveClients, price: billing.billableMonthly })
          : empty}
      </Text>
    </View>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    card: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusLg,
      borderWidth: 1,
      gap: 12,
      padding: 16,
    },
    error: { color: t.error, fontSize: 14 },
    label: { color: t.text, fontSize: 14, fontWeight: '600' },
    muted: { color: t.textMuted, fontSize: 14 },
  });
}
