import React, { useEffect, useRef, useState } from 'react';
import { AppState, Platform, Pressable, StyleSheet, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { triggerCountdownTick, triggerRestEndFeedback } from '../../features/timers/rest-feedback';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import { formatRestLabel } from './session-completion.utils';

type MiniRestTimerProps = {
  endAt: number;
  onPress: () => void;
  onFinish: () => void;
};

export function MiniRestTimer({ endAt, onPress, onFinish }: MiniRestTimerProps): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const finished = useRef(false);
  const lastTickSecond = useRef<number | null>(null);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;
  const [remaining, setRemaining] = useState(() => Math.max(0, Math.ceil((endAt - Date.now()) / 1000)));

  useEffect(() => {
    finished.current = false;
    lastTickSecond.current = null;
    const tick = () => {
      const next = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setRemaining(next);
      if (next >= 1 && next <= 3 && lastTickSecond.current !== next && isForeground()) {
        lastTickSecond.current = next;
        triggerCountdownTick(next);
      }
      if (next > 0 || finished.current) return;
      finished.current = true;
      triggerRestEndFeedback(`rest:${endAt}`);
      onFinishRef.current();
    };
    tick();
    const interval = setInterval(tick, 1000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') tick();
    });
    return () => {
      clearInterval(interval);
      sub.remove();
    };
  }, [endAt]);

  return (
    <Pressable style={styles.bar} onPress={onPress}>
      <Text style={styles.icon}>{'⏱'}</Text>
      <Text style={styles.label}>{t('client.today.restTimer')}</Text>
      <Text style={styles.time}>{formatRestLabel(remaining)}</Text>
    </Pressable>
  );
}

function isForeground(): boolean {
  return Platform.OS === 'web' || AppState.currentState === 'active';
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    bar: {
      alignItems: 'center',
      backgroundColor: t.emeraldSoft,
      borderColor: t.emerald,
      borderRadius: t.radiusMd,
      borderWidth: 1,
      flexDirection: 'row',
      gap: 8,
      paddingHorizontal: 16,
      paddingVertical: 10,
    },
    icon: {
      fontSize: 16,
    },
    label: {
      color: t.success,
      flex: 1,
      fontSize: 13,
      fontWeight: '600',
    },
    time: {
      color: t.textStrong,
      fontSize: 16,
      fontWeight: '800',
    },
  });
}
