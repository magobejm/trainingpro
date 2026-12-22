import React, { useEffect, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useClientCalendarEventsQuery } from '../../data/hooks/useClientCalendar';
import { useClientMeQuery, resolveDisplayName } from '../../data/hooks/useClientMeQuery';
import { useClientRoutineQuery } from '../../data/hooks/useClientRoutineQuery';
import { seedTodayPlanDaysFromRoutine } from '../../data/query-options/client-startup.options';
import {
  prefetchNutritionTarget,
  prefetchProgressTarget,
  prefetchRoutineTarget,
  prefetchWellnessTarget,
  scheduleClientIdlePrefetch,
  type SecondaryPrefetchAuth,
} from '../../data/secondary-prefetch';
import { finishStartupTrace, resolveStartupCacheHit } from '../../data/startup-metrics';
import { useAuthStore } from '../../store/auth.store';
import { todayAttentionCount } from '../../screens/client/client-calendar.helpers';
import { useTodayKey } from '../../screens/client/useTodayKey';
import {
  getMoveWindowRange,
  resolveNextScheduledWorkout,
  resolveRoutineWeekSchedule,
  restDayCardSubtitle,
} from '../../screens/client/routine-schedule.utils';
import { IconUser } from '../../theme/primitives';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';
import { formatClientHomeDate, resolveTodayPrimaryTarget, type TodayPrimaryTarget } from './client-home.helpers';
import { useClientShellStyles } from './client-shell.styles';
import { AvatarImage } from './client-shell.primitives';
import { HomeNeatCard } from './HomeNeatCard';
import { WeeklyLoadReminderCard } from './WeeklyLoadReminderCard';
import { DailyCheckinSyncNotice } from '../../screens/client/DailyCheckinSyncNotice';

function HomeProfileMark(props: { avatarUrl?: null | string }): React.JSX.Element {
  const { theme } = useMobileTheme();
  const s = useClientShellStyles();
  return (
    <View style={s.profileCardAvatar}>
      {props.avatarUrl ? (
        <AvatarImage avatarUrl={props.avatarUrl} size={44} />
      ) : (
        <IconUser size={20} color={theme.accentText} />
      )}
    </View>
  );
}

type HomeHubProps = {
  onOpenLoad: () => void;
  onOpenMood: () => void;
  onOpenNutrition: () => void;
  onOpenProfile: () => void;
  onOpenProgress: () => void;
  onOpenRoutine: () => void;
  onOpenSession: (sessionId: string) => void;
  onOpenToday: () => void;
};

export function HomeHub(props: HomeHubProps): React.JSX.Element {
  const { t } = useTranslation();
  const s = useClientShellStyles();
  const queryClient = useQueryClient();
  const { data: client } = useClientMeQuery();
  const routineQuery = useClientRoutineQuery();
  const routine = routineQuery.data;
  const todayKey = useTodayKey();
  const today = useMemo(() => {
    const [year, monthIndex, day] = todayKey.split('-').map(Number);
    return new Date(year ?? 1970, (monthIndex ?? 1) - 1, day ?? 1);
  }, [todayKey]);
  const calendarWindow = useMemo(() => getMoveWindowRange(today), [today]);
  const calendarQuery = useClientCalendarEventsQuery(calendarWindow.from, calendarWindow.to);
  const accessToken = useAuthStore((state) => state.accessToken);
  const activeRole = useAuthStore((state) => state.activeRole);
  const userId = useAuthStore((state) => state.userId);
  const prefetchAuth = useMemo<SecondaryPrefetchAuth | null>(
    () => (accessToken && activeRole === 'client' ? { accessToken, activeRole, userId } : null),
    [accessToken, activeRole, userId],
  );
  useEffect(() => {
    if (!routine || !calendarQuery.data || !prefetchAuth) return undefined;
    return scheduleClientIdlePrefetch(queryClient, prefetchAuth, todayKey);
  }, [calendarQuery.data, prefetchAuth, queryClient, routine, todayKey]);
  useEffect(() => {
    if (!routine) return;
    seedTodayPlanDaysFromRoutine(queryClient, routine, todayKey);
  }, [queryClient, routine, todayKey]);
  useEffect(() => {
    if (!routine || !calendarQuery.data) return;
    finishStartupTrace({
      cacheHit: resolveStartupCacheHit([routineQuery, calendarQuery]),
      role: 'client',
      screen: 'client_home',
    });
  }, [calendarQuery, routine, routineQuery]);
  const attention = useMemo(
    () => todayAttentionCount(calendarQuery.data?.data ?? [], today),
    [calendarQuery.data?.data, today],
  );
  const schedule = useMemo(() => {
    if (!routine) return null;
    return resolveRoutineWeekSchedule(routine.planDays, calendarQuery.data?.data ?? [], today);
  }, [calendarQuery.data?.data, routine, today]);

  const dateLabel = formatClientHomeDate(today);
  const focusLabel = resolveFocusLabel(schedule, t);
  const target = resolveTodayPrimaryTarget(schedule);
  const todayCta = todayCardCta(target, schedule, t);
  const restDetail = restDayHomeDetail(schedule, routine?.planDays ?? [], calendarQuery.data?.data ?? [], today, t);
  const todayError = (!routine && routineQuery.isError) || (!calendarQuery.data && calendarQuery.isError);
  const todayLoading =
    !todayError && ((!routine && routineQuery.isPending) || (!calendarQuery.data && calendarQuery.isPending));
  const onTodayPress = () => {
    if (target.kind === 'session') props.onOpenSession(target.sessionId);
    else props.onOpenToday();
  };
  const onRetryToday = () => {
    void routineQuery.refetch();
    void calendarQuery.refetch();
  };

  return (
    <ScrollView contentContainerStyle={s.homeScrollContent} style={s.homeScroll}>
      <HomeTopCards
        attention={attention}
        avatarUrl={client?.avatarUrl}
        clientName={resolveDisplayName(client)}
        dateLabel={dateLabel}
        focusLabel={focusLabel}
        onOpenProfile={props.onOpenProfile}
        onOpenToday={onTodayPress}
        onRetryToday={onRetryToday}
        restDetail={restDetail}
        t={t}
        todayCta={todayCta}
        todayError={todayError}
        todayLoading={todayLoading}
      />
      <DailyCheckinSyncNotice />
      <WeeklyLoadReminderCard onWrite={props.onOpenLoad} />
      <HomeNeatCard neats={routine?.neats} />
      <HomeShortcutsGrid {...props} focusLabel={focusLabel} prefetchAuth={prefetchAuth} todayKey={todayKey} />
    </ScrollView>
  );
}

function HomeTopCards(props: {
  attention: number;
  avatarUrl?: null | string;
  clientName: string;
  dateLabel: string;
  focusLabel: string;
  onOpenProfile: () => void;
  onOpenToday: () => void;
  onRetryToday: () => void;
  restDetail: string | null;
  t: (key: string, options?: Record<string, unknown>) => string;
  todayCta: string | null;
  todayError: boolean;
  todayLoading: boolean;
}): React.JSX.Element {
  const s = useClientShellStyles();
  return (
    <View style={s.homeHeader}>
      <Pressable onPress={props.onOpenProfile} style={s.profileCard}>
        <View style={s.profileCardRow}>
          <HomeProfileMark avatarUrl={props.avatarUrl} />
          <View style={s.profileCardInfo}>
            <Text style={s.profileCardLabel}>{props.t('mobile.client.home.profile')}</Text>
            <Text style={s.profileCardName}>{props.clientName}</Text>
          </View>
        </View>
      </Pressable>
      <Pressable accessibilityLabel={props.t('mobile.client.routine.today')} onPress={props.onOpenToday} style={s.todayCard}>
        <View style={s.todayCardHeader}>
          <TodayCardBody
            dateLabel={props.dateLabel}
            focusLabel={props.focusLabel}
            onRetry={props.onRetryToday}
            restDetail={props.restDetail}
            t={props.t}
            todayCta={props.todayCta}
            todayError={props.todayError}
            todayLoading={props.todayLoading}
          />
          <View style={s.todayCardIconWrap}>
            <Text style={s.todayCardIcon}>{'📅'}</Text>
            {props.attention > 0 ? (
              <View
                accessibilityLabel={props.t('client.calendar.attention', { count: props.attention })}
                style={s.todayBadge}
              >
                <Text style={s.todayBadgeText}>{String(props.attention)}</Text>
              </View>
            ) : null}
          </View>
        </View>
      </Pressable>
    </View>
  );
}

function TodayCardBody(props: {
  dateLabel: string;
  focusLabel: string;
  onRetry: () => void;
  restDetail: string | null;
  t: (key: string, options?: Record<string, unknown>) => string;
  todayCta: string | null;
  todayError: boolean;
  todayLoading: boolean;
}): React.JSX.Element {
  const s = useClientShellStyles();
  const gridStyles = useThemedStyles(createGridStyles);
  if (props.todayLoading) {
    return (
      <View style={gridStyles.skeletonWrap} testID="today-card-skeleton">
        <Text adjustsFontSizeToFit ellipsizeMode={'tail'} minimumFontScale={0.85} numberOfLines={1} style={s.todayCardDate}>
          {props.dateLabel}
        </Text>
        <View style={gridStyles.skeletonBarLong} />
        <View style={gridStyles.skeletonBarShort} />
      </View>
    );
  }
  if (props.todayError) {
    return (
      <View style={gridStyles.skeletonWrap}>
        <Text adjustsFontSizeToFit ellipsizeMode={'tail'} minimumFontScale={0.85} numberOfLines={1} style={s.todayCardDate}>
          {props.dateLabel}
        </Text>
        <Pressable accessibilityRole="button" onPress={props.onRetry} style={gridStyles.retryBtn} testID="today-card-retry">
          <Text style={gridStyles.retryText}>{props.t('mobile.client.sync.retry')}</Text>
        </Pressable>
      </View>
    );
  }
  return (
    <View style={{ flex: 1, minWidth: 0, paddingRight: 6 }}>
      <Text adjustsFontSizeToFit ellipsizeMode={'tail'} minimumFontScale={0.85} numberOfLines={1} style={s.todayCardDate}>
        {props.dateLabel}
      </Text>
      <Text style={s.todayCardFocus}>{props.focusLabel}</Text>
      {props.restDetail ? <Text style={s.todayCardCta}>{props.restDetail}</Text> : null}
      {props.todayCta ? <Text style={s.todayCardCta}>{props.todayCta}</Text> : null}
    </View>
  );
}

function HomeShortcutsGrid(
  props: HomeHubProps & { focusLabel: string; prefetchAuth: SecondaryPrefetchAuth | null; todayKey: string },
): React.JSX.Element {
  const { t } = useTranslation();
  const s = useClientShellStyles();
  const gridStyles = useThemedStyles(createGridStyles);
  const queryClient = useQueryClient();
  return (
    <View style={s.homeContent}>
      <View style={gridStyles.grid}>
        <HomeTile
          icon={'🏋️'}
          onPress={props.onOpenRoutine}
          onPressIn={() => prefetchRoutineTarget(queryClient, props.prefetchAuth, props.todayKey)}
          subtitle={props.focusLabel}
          title={t('mobile.client.home.routine')}
        />
        <HomeTile
          icon={'🍽️'}
          onPress={props.onOpenNutrition}
          onPressIn={() => prefetchNutritionTarget(queryClient, props.prefetchAuth, props.todayKey)}
          subtitle={t('mobile.client.home.nutritionSubtitle')}
          title={t('mobile.client.home.nutrition')}
        />
        <HomeTile
          icon={'📈'}
          onPress={props.onOpenProgress}
          onPressIn={() => prefetchProgressTarget(queryClient, props.prefetchAuth)}
          subtitle={t('mobile.client.home.progressSubtitle')}
          title={t('mobile.client.home.progress')}
        />
        <HomeTile
          icon={'😊'}
          onPress={props.onOpenMood}
          onPressIn={() => prefetchWellnessTarget(queryClient, props.prefetchAuth)}
          subtitle={t('mobile.client.home.moodSubtitle')}
          title={t('mobile.client.home.mood')}
        />
      </View>
    </View>
  );
}

function HomeTile(props: {
  icon: string;
  onPress: () => void;
  onPressIn?: () => void;
  subtitle: string;
  title: string;
}): React.JSX.Element {
  const gridStyles = useThemedStyles(createGridStyles);
  return (
    <Pressable
      onPress={props.onPress}
      onPressIn={props.onPressIn}
      style={({ pressed }) => [gridStyles.tile, pressed && gridStyles.tilePressed]}
    >
      <View style={gridStyles.iconWrap}>
        <Text style={{ fontSize: 22 }}>{props.icon}</Text>
      </View>
      <View style={gridStyles.copy}>
        <Text style={gridStyles.title}>{props.title}</Text>
        <Text numberOfLines={2} style={gridStyles.sub}>
          {props.subtitle}
        </Text>
      </View>
    </Pressable>
  );
}

function todayCardCta(
  target: TodayPrimaryTarget,
  schedule: ReturnType<typeof resolveRoutineWeekSchedule> | null,
  t: (key: string) => string,
): string | null {
  if (target.kind === 'session') return t('mobile.client.home.startToday');
  if (schedule?.mode === 'calendar' && schedule.todayWorkouts.length > 0) {
    return t('mobile.client.home.openWeek');
  }
  return null;
}

function resolveFocusLabel(
  schedule: ReturnType<typeof resolveRoutineWeekSchedule> | null,
  t: (k: string) => string,
): string {
  if (!schedule) return '—';
  if (schedule.mode === 'assigned') return t('mobile.client.routine.restDay');
  if (schedule.todayWorkouts.length > 0) {
    return schedule.todayWorkouts
      .map((workout) => workout.title)
      .filter(Boolean)
      .join(' · ');
  }
  return t('mobile.client.routine.restDay');
}

function restDayHomeDetail(
  schedule: ReturnType<typeof resolveRoutineWeekSchedule> | null,
  planDays: Parameters<typeof resolveNextScheduledWorkout>[0],
  calendarEvents: Parameters<typeof resolveNextScheduledWorkout>[1],
  today: Date,
  t: (key: string, options?: Record<string, unknown>) => string,
): string | null {
  if (!schedule) return null;
  if (schedule.mode === 'calendar' && schedule.todayWorkouts.length > 0) return null;
  const next = resolveNextScheduledWorkout(planDays, calendarEvents, today);
  return next ? restDayCardSubtitle(next, t) : null;
}

function createGridStyles(t: MobileTheme) {
  return StyleSheet.create({
    copy: { flex: 1, gap: 2 },
    grid: { gap: 12 },
    iconWrap: {
      alignItems: 'center',
      backgroundColor: t.accentSoft,
      borderRadius: t.radiusMd,
      height: 44,
      justifyContent: 'center',
      width: 44,
    },
    retryBtn: {
      alignSelf: 'flex-start',
      backgroundColor: t.bgNavySoft,
      borderRadius: t.radiusSm,
      marginTop: 4,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    retryText: { color: t.textOnNavy, fontSize: 12, fontWeight: '700' },
    skeletonBarLong: {
      backgroundColor: t.bgNavySoft,
      borderRadius: 6,
      height: 18,
      opacity: 0.75,
      width: '82%',
    },
    skeletonBarShort: {
      backgroundColor: t.bgNavySoft,
      borderRadius: 5,
      height: 12,
      opacity: 0.55,
      width: '50%',
    },
    skeletonWrap: { flex: 1, gap: 6, minWidth: 0, paddingRight: 6 },
    sub: { color: t.textMuted, fontSize: 12, lineHeight: 16 },
    tile: {
      alignItems: 'center',
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusXl,
      borderWidth: 1,
      flexDirection: 'row',
      gap: 12,
      padding: 16,
      width: '100%',
    },
    tilePressed: { backgroundColor: t.bgSoft },
    title: { color: t.textStrong, fontSize: 16, fontWeight: '700' },
  });
}
