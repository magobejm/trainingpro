import React, { useEffect, useRef, useState } from 'react';
import { AppState, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useThemedStyles, type MobileTheme } from '../../../theme/theme';
import { CircularCountdown } from '../CircularCountdown';
import { triggerCountdownTick, triggerRestEndFeedback } from '../../../features/timers/rest-feedback';
import { unlockRestAudio } from '../../../features/timers/rest-sound';
import { useWorkoutKeepAwake } from '../../../features/timers/useKeepAwake';
import {
  clampCountdownSeconds,
  computeElapsedMs,
  computeRemainingMs,
  createStopwatchLap,
  formatPresetLabel,
  formatStopwatchMs,
  FREE_TIMER_PRESETS,
  FREE_TIMER_SHIFT_SECONDS,
  type FreeTimerMode,
  type StopwatchLap,
} from './free-timer.logic';
import { useToolsStyles } from './tools.styles';

type Props = {
  onClose: () => void;
  visible: boolean;
};

export function FreeTimerModal({ onClose, visible }: Props): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const [mode, setMode] = useState<FreeTimerMode>('countdown');
  const countdown = useFreeCountdown(visible);
  const stopwatch = useFreeStopwatch();
  useWorkoutKeepAwake(visible && (countdown.running || stopwatch.running));

  return (
    <Modal animationType={'slide'} onRequestClose={onClose} visible={visible}>
      <View style={styles.root}>
        <ModalHeader onClose={onClose} title={t('mobile.client.tools.freeTimerTitle')} />
        <View style={styles.modeWrap}>
          <ModeSelector mode={mode} onSelect={setMode} />
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          {mode === 'countdown' ? <CountdownView controller={countdown} /> : <StopwatchView controller={stopwatch} />}
        </ScrollView>
      </View>
    </Modal>
  );
}

function ModalHeader({ onClose, title }: { onClose: () => void; title: string }): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.header}>
      <Pressable
        accessibilityLabel={t('mobile.a11y.back')}
        accessibilityRole="button"
        onPress={onClose}
        style={styles.backBtn}
      >
        <Text style={styles.backIcon}>{'←'}</Text>
      </Pressable>
      <Text style={styles.headerTitle}>{title}</Text>
    </View>
  );
}

function ModeSelector({ mode, onSelect }: { mode: FreeTimerMode; onSelect: (m: FreeTimerMode) => void }) {
  const { t } = useTranslation();
  const ts = useToolsStyles();
  const options: { id: FreeTimerMode; label: string }[] = [
    { id: 'countdown', label: t('mobile.client.tools.modeCountdown') },
    { id: 'stopwatch', label: t('mobile.client.tools.modeStopwatch') },
  ];
  return (
    <View style={ts.segmentRow}>
      {options.map((opt) => {
        const active = mode === opt.id;
        return (
          <Pressable
            accessibilityRole="button"
            key={opt.id}
            onPress={() => onSelect(opt.id)}
            style={[ts.segmentBtn, active && ts.segmentBtnActive]}
          >
            <Text style={[ts.segmentText, active && ts.segmentTextActive]}>{opt.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function CountdownView({ controller }: { controller: ReturnType<typeof useFreeCountdown> }) {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const ts = useToolsStyles();
  const remainingSec = Math.ceil(controller.remainingMs / 1000);
  return (
    <View style={styles.panel}>
      <View style={styles.ringWrap}>
        <CircularCountdown remaining={remainingSec} size={220} strokeWidth={14} totalSeconds={controller.totalSeconds} />
      </View>
      <View style={ts.chipGrid}>
        {FREE_TIMER_PRESETS.map((sec) => {
          const active = controller.totalSeconds === sec && !controller.running;
          return (
            <Pressable
              accessibilityRole="button"
              key={String(sec)}
              onPress={() => controller.selectPreset(sec)}
              style={[ts.chip, active && ts.chipActive]}
            >
              <Text style={[ts.chipText, active && ts.chipTextActive]}>{formatPresetLabel(sec)}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={ts.segmentRow}>
        <Pressable
          accessibilityRole="button"
          onPress={() => controller.shift(-FREE_TIMER_SHIFT_SECONDS)}
          style={styles.shiftBtn}
        >
          <Text style={styles.shiftText}>{t('mobile.client.rest.minusSeconds', { seconds: FREE_TIMER_SHIFT_SECONDS })}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => controller.shift(FREE_TIMER_SHIFT_SECONDS)}
          style={styles.shiftBtn}
        >
          <Text style={styles.shiftText}>{t('mobile.client.rest.plusSeconds', { seconds: FREE_TIMER_SHIFT_SECONDS })}</Text>
        </Pressable>
      </View>
      <View style={ts.segmentRow}>
        <Pressable accessibilityRole="button" onPress={controller.reset} style={styles.secondaryBtn}>
          <Text style={styles.secondaryText}>{t('mobile.client.tools.reset')}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={controller.toggle} style={styles.primaryBtn}>
          <Text style={styles.primaryText}>
            {controller.running ? t('mobile.client.tools.pause') : t('mobile.client.tools.start')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function StopwatchView({ controller }: { controller: ReturnType<typeof useFreeStopwatch> }) {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const ts = useToolsStyles();
  return (
    <View style={styles.panel}>
      <View style={styles.stopwatchCard}>
        <Text style={styles.stopwatchTime}>{formatStopwatchMs(controller.elapsedMs)}</Text>
      </View>
      <View style={ts.segmentRow}>
        <Pressable
          accessibilityRole="button"
          onPress={controller.running ? controller.addLap : controller.reset}
          style={styles.secondaryBtn}
        >
          <Text style={styles.secondaryText}>
            {controller.running ? t('mobile.client.tools.lap') : t('mobile.client.tools.reset')}
          </Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={controller.toggle} style={styles.primaryBtn}>
          <Text style={styles.primaryText}>
            {controller.running ? t('mobile.client.tools.pause') : t('mobile.client.tools.start')}
          </Text>
        </Pressable>
      </View>
      {controller.laps.length > 0 ? (
        <View style={ts.card}>
          {controller.laps.map((lap) => (
            <View key={String(lap.index)} style={styles.lapRow}>
              <Text style={styles.lapIndex}>{t('mobile.client.tools.lapNumber', { index: lap.index })}</Text>
              <Text style={styles.lapSplit}>{formatStopwatchMs(lap.splitMs)}</Text>
              <Text style={styles.lapTotal}>{formatStopwatchMs(lap.cumulativeMs)}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function useFreeCountdown(visible: boolean) {
  const [totalSeconds, setTotalSeconds] = useState(60);
  const [pausedMs, setPausedMs] = useState(60_000);
  const [endAt, setEndAt] = useState<number | null>(null);
  const [remainingMs, setRemainingMs] = useState(60_000);
  const lastTickSec = useRef<number | null>(null);
  const finishedEnd = useRef<number | null>(null);
  const running = endAt != null;

  useEffect(() => {
    if (endAt == null) {
      setRemainingMs(pausedMs);
      return undefined;
    }
    const tick = () => {
      const nextMs = computeRemainingMs(endAt, 0, Date.now());
      setRemainingMs(nextMs);
      const sec = Math.ceil(nextMs / 1000);
      if (sec >= 1 && sec <= 3 && lastTickSec.current !== sec && isForeground() && visible) {
        lastTickSec.current = sec;
        triggerCountdownTick(sec);
      }
      if (nextMs > 0 || finishedEnd.current === endAt) return;
      finishedEnd.current = endAt;
      setEndAt(null);
      setPausedMs(0);
      triggerRestEndFeedback(`free:${endAt}`);
    };
    tick();
    const timer = setInterval(tick, 250);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') tick();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [endAt, pausedMs, visible]);

  const toggle = () => {
    unlockRestAudio();
    if (endAt != null) {
      const left = computeRemainingMs(endAt, 0, Date.now());
      setEndAt(null);
      setPausedMs(left);
      setRemainingMs(left);
      return;
    }
    const baseMs = pausedMs > 0 ? pausedMs : totalSeconds * 1000;
    lastTickSec.current = null;
    finishedEnd.current = null;
    setPausedMs(baseMs);
    setEndAt(Date.now() + baseMs);
  };

  const reset = () => {
    const ms = totalSeconds * 1000;
    setEndAt(null);
    setPausedMs(ms);
    setRemainingMs(ms);
    lastTickSec.current = null;
  };

  const selectPreset = (seconds: number) => {
    const clamped = clampCountdownSeconds(seconds);
    setEndAt(null);
    setTotalSeconds(clamped);
    setPausedMs(clamped * 1000);
    setRemainingMs(clamped * 1000);
    lastTickSec.current = null;
  };

  const shift = (delta: number) => {
    if (endAt != null) {
      const now = Date.now();
      const nextMs = Math.max(1000, endAt - now + delta * 1000);
      setTotalSeconds(clampCountdownSeconds(Math.max(totalSeconds, Math.ceil(nextMs / 1000))));
      setEndAt(now + nextMs);
      return;
    }
    const baseSec = Math.ceil((pausedMs > 0 ? pausedMs : totalSeconds * 1000) / 1000);
    selectPreset(baseSec + delta);
  };

  return { remainingMs, reset, running, selectPreset, shift, toggle, totalSeconds };
}

function useFreeStopwatch() {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [accumulatedMs, setAccumulatedMs] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [laps, setLaps] = useState<StopwatchLap[]>([]);
  const running = startedAt != null;

  useEffect(() => {
    if (startedAt == null) {
      setElapsedMs(accumulatedMs);
      return undefined;
    }
    const tick = () => setElapsedMs(computeElapsedMs(startedAt, accumulatedMs, Date.now()));
    tick();
    const timer = setInterval(tick, 100);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') tick();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [accumulatedMs, startedAt]);

  const toggle = () => {
    const now = Date.now();
    if (startedAt != null) {
      const next = computeElapsedMs(startedAt, accumulatedMs, now);
      setStartedAt(null);
      setAccumulatedMs(next);
      setElapsedMs(next);
      return;
    }
    setStartedAt(now);
  };

  const reset = () => {
    setStartedAt(null);
    setAccumulatedMs(0);
    setElapsedMs(0);
    setLaps([]);
  };

  const addLap = () => {
    const nowElapsed = computeElapsedMs(startedAt, accumulatedMs, Date.now());
    setLaps((prev) => createStopwatchLap(prev, nowElapsed));
  };

  return { addLap, elapsedMs, laps, reset, running, toggle };
}

function isForeground(): boolean {
  return Platform.OS === 'web' || AppState.currentState === 'active';
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    backBtn: { padding: 8 },
    backIcon: { color: t.textStrong, fontSize: 22, fontWeight: '700' },
    content: { gap: 16, padding: 16, paddingBottom: 40 },
    header: {
      alignItems: 'center',
      backgroundColor: t.bgCard,
      borderBottomColor: t.border,
      borderBottomWidth: 1,
      flexDirection: 'row',
      gap: 10,
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    headerTitle: { color: t.textStrong, fontSize: 18, fontWeight: '800' },
    lapIndex: { color: t.textMuted, fontSize: 13, fontWeight: '700', width: 72 },
    lapRow: {
      borderBottomColor: t.border,
      borderBottomWidth: 1,
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: 8,
    },
    lapSplit: { color: t.accentText, fontSize: 14, fontWeight: '700' },
    lapTotal: { color: t.textStrong, fontSize: 14, fontWeight: '800' },
    modeWrap: { paddingHorizontal: 16, paddingTop: 14 },
    panel: { gap: 18 },
    primaryBtn: {
      alignItems: 'center',
      backgroundColor: t.accent,
      borderRadius: t.radiusMd,
      flex: 1,
      justifyContent: 'center',
      minHeight: 48,
    },
    primaryText: { color: t.textOnNavy, fontSize: 15, fontWeight: '800' },
    ringWrap: { alignItems: 'center', paddingVertical: 8 },
    root: { backgroundColor: t.bgSoft, flex: 1 },
    secondaryBtn: {
      alignItems: 'center',
      backgroundColor: t.accentSoft,
      borderRadius: t.radiusMd,
      flex: 1,
      justifyContent: 'center',
      minHeight: 48,
    },
    secondaryText: { color: t.accentText, fontSize: 15, fontWeight: '800' },
    shiftBtn: {
      alignItems: 'center',
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusMd,
      borderWidth: 1,
      flex: 1,
      paddingVertical: 12,
    },
    shiftText: { color: t.textStrong, fontSize: 15, fontWeight: '800' },
    stopwatchCard: {
      alignItems: 'center',
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusXl,
      borderWidth: 1,
      paddingVertical: 38,
    },
    stopwatchTime: {
      color: t.textStrong,
      fontSize: 44,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },
  });
}
