import React, { useEffect, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useClientCalendarEventsQuery } from '../../data/hooks/useClientCalendar';
import { useClientMeQuery, resolveDisplayName } from '../../data/hooks/useClientMeQuery';
import { useClientRoutineQuery } from '../../data/hooks/useClientRoutineQuery';
import { seedTodayPlanDaysFromRoutine } from '../../data/query-options/client-startup.options';
import { finishStartupTrace, resolveStartupCacheHit } from '../../data/startup-metrics';
import { todayAttentionCount } from '../../screens/client/client-calendar.helpers';
import { useTodayKey } from '../../screens/client/useTodayKey';
import { getMoveWindowRange, resolveRoutineWeekSchedule } from '../../screens/client/routine-schedule.utils';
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
  const onTodayPress = () => {
    if (target.kind === 'session') props.onOpenSession(target.sessionId);
    else props.onOpenToday();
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
        t={t}
        todayCta={todayCta}
      />
      <DailyCheckinSyncNotice />
      <WeeklyLoadReminderCard onWrite={props.onOpenLoad} />
      <HomeNeatCard neats={routine?.neats} />
      <HomeShortcutsGrid {...props} focusLabel={focusLabel} />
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
  t: (key: string, options?: Record<string, unknown>) => string;
  todayCta: string | null;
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
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={s.todayCardDate}>{props.dateLabel}</Text>
            <Text style={s.todayCardFocus}>{props.focusLabel}</Text>
            {props.todayCta ? <Text style={s.todayCardCta}>{props.todayCta}</Text> : null}
          </View>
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

function HomeShortcutsGrid(props: HomeHubProps & { focusLabel: string }): React.JSX.Element {
  const { t } = useTranslation();
  const s = useClientShellStyles();
  const gridStyles = useThemedStyles(createGridStyles);
  return (
    <View style={s.homeContent}>
      <View style={gridStyles.grid}>
        <HomeTile
          icon={'🏋️'}
          onPress={props.onOpenRoutine}
          subtitle={props.focusLabel}
          title={t('mobile.client.home.routine')}
        />
        <HomeTile
          icon={'🍽️'}
          onPress={props.onOpenNutrition}
          subtitle={t('mobile.client.home.nutritionSubtitle')}
          title={t('mobile.client.home.nutrition')}
        />
        <HomeTile
          icon={'📈'}
          onPress={props.onOpenProgress}
          subtitle={t('mobile.client.home.progressSubtitle')}
          title={t('mobile.client.home.progress')}
        />
        <HomeTile
          icon={'😊'}
          onPress={props.onOpenMood}
          subtitle={t('mobile.client.home.moodSubtitle')}
          title={t('mobile.client.home.mood')}
        />
      </View>
    </View>
  );
}

function HomeTile(props: { icon: string; onPress: () => void; subtitle: string; title: string }): React.JSX.Element {
  const gridStyles = useThemedStyles(createGridStyles);
  return (
    <Pressable onPress={props.onPress} style={({ pressed }) => [gridStyles.tile, pressed && gridStyles.tilePressed]}>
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
