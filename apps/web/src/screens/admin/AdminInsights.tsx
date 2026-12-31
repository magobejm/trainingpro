import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { colors, fontSize, radius, space } from '@trainerpro/ui';
import { createApiClient } from '../../data/api-client';
import { useAuthStore } from '../../store/auth.store';
import { decodeUserKey } from '../../theme/appearance.logic';

type CoachMetric = {
  activeClients: number | null;
  adherencePercent: number | null;
  archivedClients: number | null;
  coachEmail: string;
  coachName?: string;
  incidentResponseHours: number | null;
};
type Metrics = { coaches: CoachMetric[] };
type Billing = {
  activeClients: number;
  billableMonthly: number;
  clientLimit: number;
  estimatedMonthly: number;
  peakActiveClients: number;
};

type Translate = (key: string, options?: Record<string, unknown>) => string;

/** Una fila sin recuento no se muestra. El API envía el recuento real, también por debajo de 3. */
export function visibleCoachMetrics(coaches: CoachMetric[]): CoachMetric[] {
  return coaches.filter((coach) => coach.activeClients !== null);
}

export function CoachMetricsCard(props: { t: Translate }): React.JSX.Element | null {
  const accessToken = useAuthStore((state) => state.accessToken);
  const query = useQuery({
    enabled: Boolean(accessToken),
    queryFn: () =>
      createApiClient({ accessToken: accessToken ?? '', activeRole: 'admin' }).get<Metrics>('/org/coaches/metrics'),
    queryKey: ['org', 'coach-metrics', decodeUserKey(accessToken)],
  });
  const coaches = visibleCoachMetrics(query.data?.coaches ?? []);
  if (coaches.length === 0) return null;
  return <CoachMetricsTable coaches={coaches} t={props.t} />;
}

export function CoachMetricsTable(props: { coaches: CoachMetric[]; t: Translate }): React.JSX.Element {
  const { t } = props;
  return (
    <View style={metricStyles.card}>
      <Text style={metricStyles.title}>{t('admin.metrics.title')}</Text>
      <View style={metricStyles.row}>
        <Text style={[metricStyles.head, metricStyles.email]}>{t('admin.metrics.coach')}</Text>
        <Text style={metricStyles.head}>{t('admin.metrics.active')}</Text>
        <Text style={metricStyles.head}>{t('admin.metrics.adherence')}</Text>
      </View>
      {props.coaches.map((coach) => (
        <View
          accessibilityLabel={t('admin.metrics.summary', {
            adherence: adherenceLabel(coach.adherencePercent, t),
            clients: coach.activeClients,
            email: coach.coachEmail,
            name: coach.coachName ?? coach.coachEmail,
          })}
          key={coach.coachEmail}
          style={metricStyles.row}
        >
          <View style={metricStyles.email}>
            <Text style={metricStyles.cell}>{coach.coachName ?? coach.coachEmail}</Text>
            {coach.coachName ? <Text style={metricStyles.emailLine}>{coach.coachEmail}</Text> : null}
          </View>
          <Text style={metricStyles.cell}>{coach.activeClients}</Text>
          <Text style={metricStyles.cell}>{adherenceLabel(coach.adherencePercent, t)}</Text>
        </View>
      ))}
    </View>
  );
}

function adherenceLabel(percent: number | null, t: Translate): string {
  return t('admin.metrics.adherenceValue', { percent: Math.round(percent ?? 0) });
}

export function BillingEstimateCard(props: { t: Translate }): React.JSX.Element {
  const accessToken = useAuthStore((state) => state.accessToken);
  const query = useQuery({
    enabled: Boolean(accessToken),
    queryFn: () =>
      createApiClient({ accessToken: accessToken ?? '', activeRole: 'admin' }).get<Billing>(
        '/org/subscription/billing-estimate',
      ),
    queryKey: ['org', 'billing-estimate', decodeUserKey(accessToken)],
  });
  const billing = query.data;
  const currency = props.t('admin.billing.currency');
  return (
    <View style={billingStyles.card}>
      <Text style={billingStyles.title}>{props.t('admin.billing.title')}</Text>
      <Text style={billingStyles.subtitle}>{props.t('admin.billing.subtitle')}</Text>
      <View style={billingStyles.row}>
        <PriceTile
          amount={billing?.estimatedMonthly}
          currency={currency}
          hint={billing ? props.t('admin.billing.estimateHint', { count: billing.clientLimit }) : '—'}
          label={props.t('admin.billing.estimateLabel')}
          tone="estimate"
        />
        <PriceTile
          amount={billing?.billableMonthly}
          currency={currency}
          hint={billing ? props.t('admin.billing.billableHint', { count: billing.peakActiveClients }) : '—'}
          label={props.t('admin.billing.billableLabel')}
          tone="billable"
        />
      </View>
    </View>
  );
}

function PriceTile(props: {
  amount: number | undefined;
  currency: string;
  hint: string;
  label: string;
  tone: 'billable' | 'estimate';
}): React.JSX.Element {
  const ready = props.amount !== undefined;
  const amount = ready ? String(props.amount) : '—';
  return (
    <View
      accessibilityLabel={`${props.label}: ${amount} ${props.currency}. ${props.hint}`}
      style={[billingStyles.tile, props.tone === 'billable' ? billingStyles.tileBillable : billingStyles.tileEstimate]}
    >
      <Text style={billingStyles.tileLabel}>{props.label}</Text>
      <View style={billingStyles.amountRow}>
        <Text style={[billingStyles.amount, props.tone === 'billable' && billingStyles.amountBillable]}>{amount}</Text>
        <Text style={billingStyles.currency}>{props.currency}</Text>
      </View>
      <Text style={billingStyles.tileHint}>{props.hint}</Text>
    </View>
  );
}

const metricStyles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: space.sm,
    padding: space.lg,
    width: '100%',
  },
  cell: {
    color: colors.text,
    flex: 1,
    fontSize: fontSize.sm,
    fontVariant: ['tabular-nums'],
  },
  email: { flex: 2 },
  emailLine: { color: colors.textMuted, fontSize: fontSize.xs },
  head: {
    color: colors.textMuted,
    flex: 1,
    fontSize: fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  row: { flexDirection: 'row', gap: space.md },
  title: { color: colors.text, fontSize: fontSize.md, fontWeight: '800', marginBottom: space.xs },
});

const billingStyles = StyleSheet.create({
  amount: {
    color: colors.text,
    fontSize: fontSize.xxxl,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    lineHeight: 40,
  },
  amountBillable: {
    color: colors.primary,
  },
  amountRow: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: space.xs,
    marginTop: space.sm,
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: space.xl,
    width: '100%',
  },
  currency: {
    color: colors.textMuted,
    fontSize: fontSize.lg,
    fontWeight: '700',
    marginBottom: 4,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.md,
    marginTop: space.lg,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    marginTop: space.xs,
  },
  tile: {
    borderRadius: radius.lg,
    borderWidth: 1,
    flexBasis: 220,
    flexGrow: 1,
    padding: space.lg,
  },
  tileBillable: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryBorder,
  },
  tileEstimate: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
  },
  tileHint: {
    color: colors.text,
    fontSize: fontSize.sm,
    fontWeight: '600',
    marginTop: space.sm,
  },
  tileLabel: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  title: {
    color: colors.text,
    fontSize: fontSize.xl,
    fontWeight: '800',
  },
});
