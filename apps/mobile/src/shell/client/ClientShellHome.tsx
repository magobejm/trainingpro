import React, { useMemo } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useClientCalendarEventsQuery } from '../../data/hooks/useClientCalendar';
import { useClientMeQuery, resolveDisplayName } from '../../data/hooks/useClientMeQuery';
import { useClientRoutineQuery } from '../../data/hooks/useClientRoutineQuery';
import { buildMonthGrid, todayAttentionCount } from '../../screens/client/client-calendar.helpers';
import { useTodayKey } from '../../screens/client/useTodayKey';
import { resolveRoutineWeekSchedule } from '../../screens/client/routine-schedule.utils';
import { ActionCard, IconUser } from '../../theme/primitives';
import { useMobileTheme } from '../../theme/theme';
import { getCurrentLocale } from '../../i18n/locale';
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
  onOpenToday: () => void;
};

export function HomeHub(props: HomeHubProps): React.JSX.Element {
  const { t } = useTranslation();
  const s = useClientShellStyles();
  const { data: client } = useClientMeQuery();
  const { data: routine } = useClientRoutineQuery();
  const todayKey = useTodayKey();
  const today = useMemo(() => {
    const [year, monthIndex, day] = todayKey.split('-').map(Number);
    return new Date(year ?? 1970, (monthIndex ?? 1) - 1, day ?? 1);
  }, [todayKey]);
  const month = useMemo(() => new Date(today.getFullYear(), today.getMonth(), 1), [today]);
  const monthGrid = useMemo(() => buildMonthGrid(month), [month]);
  const calendarQuery = useClientCalendarEventsQuery(monthGrid[0]?.dateStr ?? '', monthGrid.at(-1)?.dateStr ?? '');
  const attention = useMemo(
    () => todayAttentionCount(calendarQuery.data?.data ?? [], today),
    [calendarQuery.data?.data, today],
  );
  const schedule = useMemo(() => {
    if (!routine) return null;
    return resolveRoutineWeekSchedule(routine.planDays, calendarQuery.data?.data ?? [], today);
  }, [calendarQuery.data?.data, routine, today]);

  const dateLabel = today.toLocaleDateString(getCurrentLocale(), { weekday: 'long', day: 'numeric' });
  const focusLabel = useMemo(() => {
    if (!schedule) return '—';
    if (schedule.mode === 'assigned') {
      return t('mobile.client.routine.restDay');
    }
    if (schedule.todayWorkouts.length > 0) {
      return schedule.todayWorkouts
        .map((workout) => workout.title)
        .filter(Boolean)
        .join(' · ');
    }
    return t('mobile.client.routine.restDay');
  }, [schedule, t]);
  const routineSubtitle = focusLabel;

  return (
    <ScrollView contentContainerStyle={s.homeScrollContent} style={s.homeScroll}>
      <View style={s.homeHeader}>
        <Pressable onPress={props.onOpenProfile} style={s.profileCard}>
          <View style={s.profileCardRow}>
            <HomeProfileMark avatarUrl={client?.avatarUrl} />
            <View style={s.profileCardInfo}>
              <Text style={s.profileCardLabel}>{t('mobile.client.home.profile')}</Text>
              <Text style={s.profileCardName}>{resolveDisplayName(client)}</Text>
            </View>
          </View>
        </Pressable>
        <Pressable accessibilityLabel={t('mobile.client.routine.today')} onPress={props.onOpenToday} style={s.todayCard}>
          <View style={s.todayCardHeader}>
            <View>
              <Text style={s.todayCardDate}>{dateLabel}</Text>
              <Text style={s.todayCardFocus}>{focusLabel}</Text>
            </View>
            <View style={s.todayCardIconWrap}>
              <Text style={s.todayCardIcon}>{'📅'}</Text>
              {attention > 0 ? (
                <View accessibilityLabel={t('client.calendar.attention', { count: attention })} style={s.todayBadge}>
                  <Text style={s.todayBadgeText}>{String(attention)}</Text>
                </View>
              ) : null}
            </View>
          </View>
        </Pressable>
      </View>
      <DailyCheckinSyncNotice />
      <WeeklyLoadReminderCard onWrite={props.onOpenLoad} />
      <HomeNeatCard neats={routine?.neats} />
      <View style={s.homeContent}>
        <ActionCard
          icon={<Text style={{ fontSize: 24 }}>{'🏋️'}</Text>}
          onPress={props.onOpenRoutine}
          subtitle={routineSubtitle}
          title={t('mobile.client.home.routine')}
        />
        <ActionCard
          icon={<Text style={{ fontSize: 24 }}>{'🍽️'}</Text>}
          onPress={props.onOpenNutrition}
          subtitle={t('mobile.client.home.nutritionSubtitle')}
          title={t('mobile.client.home.nutrition')}
        />
        <ActionCard
          icon={<Text style={{ fontSize: 24 }}>{'📈'}</Text>}
          onPress={props.onOpenProgress}
          subtitle={t('mobile.client.home.progressSubtitle')}
          title={t('mobile.client.home.progress')}
        />
        <ActionCard
          icon={<Text style={{ fontSize: 24 }}>{'😊'}</Text>}
          onPress={props.onOpenMood}
          subtitle={t('mobile.client.home.moodSubtitle')}
          title={t('mobile.client.home.mood')}
        />
      </View>
    </ScrollView>
  );
}
