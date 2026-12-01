import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { useSessionTimersStore } from '../../store/session-timers.store';
import { remainingSeconds, rewindEndAt } from './countdown';
import { triggerCountdownTick, triggerRestEndFeedback } from './rest-feedback';

export function useGlobalRestWatcher(paused: boolean): void {
  const bySession = useSessionTimersStore((state) => state.bySession);
  const activeEntry = paused ? null : findActiveRest(bySession);
  const lastTickSecondRef = useRef<number | null>(null);
  const activeSessionId = activeEntry?.sessionId ?? null;
  const activeRest = activeEntry?.rest ?? null;

  useEffect(() => {
    lastTickSecondRef.current = null;
    if (!activeSessionId || !activeRest) return undefined;
    let seen = activeRest.lastSeenAt;
    let endAt = activeRest.endAt;

    const tick = () => {
      const now = Date.now();
      if (now < seen) {
        endAt = rewindEndAt(endAt, seen, now);
        seen = now;
        useSessionTimersStore.getState().patchSession(activeSessionId, {
          rest: { ...activeRest, endAt, lastSeenAt: now },
        });
      } else {
        seen = now;
      }
      const next = remainingSeconds(endAt, activeRest.seconds, now);
      if (next >= 1 && next <= 3 && lastTickSecondRef.current !== next && isForeground()) {
        lastTickSecondRef.current = next;
        triggerCountdownTick(next);
      }
      if (next > 0) return;
      triggerRestEndFeedback(`rest:${endAt}`);
      const current = useSessionTimersStore.getState().bySession[activeSessionId];
      const completed = current?.completedRestKeys ?? [];
      const nextCompleted = completed.includes(activeRest.setKey) ? completed : [...completed, activeRest.setKey];
      useSessionTimersStore.getState().patchSession(activeSessionId, {
        completedRestKeys: nextCompleted,
        rest: null,
      });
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
  }, [activeRest, activeSessionId]);
}

function findActiveRest(bySession: ReturnType<typeof useSessionTimersStore.getState>['bySession']) {
  for (const [sessionId, entry] of Object.entries(bySession)) {
    if (entry.rest) {
      return { rest: entry.rest, sessionId };
    }
  }
  return null;
}

function isForeground(): boolean {
  return Platform.OS === 'web' || AppState.currentState === 'active';
}
