import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { workoutGuideResponseSchema, type WorkoutGuideResponse, type WorkoutGuideStep } from '@trainerpro/shared';
import { createApiClient } from '../api-client';
import { useAuthStore } from '../../store/auth.store';
import {
  advanceGuideEntry,
  effectiveGuide,
  emptyGuideEntry,
  guideAfterSetSave,
  guideNeedsSync,
  guideScope,
  isGuideSettled,
  reconcileGuideEntry,
  replayGuideEntry,
  type GuideEntry,
} from '../first-workout-guide.state';
import { updateStoredGuide } from '../first-workout-guide.storage';

const path = '/clients/me/first-workout-guide';

const GUIDE_POLL_MS = 120_000;

/** Consulta la guía cada 2 min solo con la app activa y mientras la guía no esté terminada. */
function useGuidePolling(enabled: boolean, guideDone: boolean, refresh: () => Promise<void>): void {
  useEffect(() => {
    if (!enabled) return undefined;
    let timer: ReturnType<typeof setInterval> | null = null;
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };
    const start = () => {
      if (!timer && !guideDone) timer = setInterval(() => void refresh(), GUIDE_POLL_MS);
    };
    if (AppState.currentState === 'active') start();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void refresh();
        start();
      } else {
        stop();
      }
    });
    return () => {
      stop();
      subscription.remove();
    };
  }, [enabled, guideDone, refresh]);
}

export function useWorkoutGuideController() {
  const userId = useAuthStore((s) => s.userId);
  const accessToken = useAuthStore((s) => s.accessToken);
  const activeRole = useAuthStore((s) => s.activeRole);
  const environment = process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:8080';
  const scope = guideScope(environment, userId ?? 'signed-out');
  const currentScope = useRef(scope);
  currentScope.current = scope;
  const [local, setLocal] = useState<{ scope: string; entry: GuideEntry } | null>(null);
  const [error, setError] = useState(false);
  const running = useMemo(() => ({ value: false }), [scope, accessToken]);
  const enabled = Boolean(userId && accessToken && activeRole === 'client');
  const publish = useCallback(
    (entry: GuideEntry) => {
      if (currentScope.current === scope) setLocal({ scope, entry });
    },
    [scope],
  );
  const refresh = useCallback(async () => {
    if (!enabled || running.value) return;
    running.value = true;
    try {
      const api = createApiClient({ activeRole: 'client', accessToken: accessToken ?? undefined });
      let entry = await updateStoredGuide(scope, (stored) => stored);
      // Con un avance pendiente basta el PATCH: su respuesta ya trae el estado del servidor.
      if (!entry.pending) {
        const remote = workoutGuideResponseSchema.parse(await api.get<WorkoutGuideResponse>(path));
        entry = await updateStoredGuide(scope, (stored) => reconcileGuideEntry(stored, remote));
        publish(entry);
      }
      if (entry.pending) {
        const response = workoutGuideResponseSchema.parse(await api.patch(path, entry.pending));
        entry = await updateStoredGuide(scope, (stored) => reconcileGuideEntry(stored, response));
        publish(entry);
      }
      if (currentScope.current === scope) setError(false);
    } catch {
      if (currentScope.current === scope) setError(true);
    } finally {
      running.value = false;
    }
  }, [accessToken, enabled, publish, running, scope]);
  const change = useCallback(
    async (update: (entry: GuideEntry) => GuideEntry) => {
      if (!enabled) return false;
      try {
        let sync = false;
        const next = await updateStoredGuide(scope, (stored) => {
          const changed = update(stored);
          sync = guideNeedsSync(stored, changed);
          return changed;
        });
        publish(next);
        if (sync) void refresh();
        return true;
      } catch {
        if (currentScope.current === scope) setError(true);
        return false;
      }
    },
    [enabled, publish, refresh, scope],
  );
  const storedEntry = local?.scope === scope ? local.entry : null;
  const guideDone = Boolean(storedEntry && isGuideSettled(storedEntry));
  useEffect(() => {
    if (!enabled) return;
    void updateStoredGuide(scope, (stored) => stored)
      .then((stored) => {
        publish(stored);
        // Una guía ya terminada no cambia: no se consulta al abrir la app.
        if (!isGuideSettled(stored)) void refresh();
      })
      .catch(() => setError(true));
  }, [enabled, publish, refresh, scope]);
  useGuidePolling(enabled, guideDone, refresh);
  const entry = local?.scope === scope ? local.entry : emptyGuideEntry();
  const guide = effectiveGuide(entry);
  return {
    guide,
    error,
    paused: entry.paused,
    replaying: entry.replayStep != null,
    hydrated: enabled && local?.scope === scope,
    pending: entry.pending != null,
    refresh,
    advance: (step: WorkoutGuideStep) =>
      change((stored) => advanceGuideEntry(stored, { version: 1, status: 'in_progress', step })),
    complete: () => change((stored) => advanceGuideEntry(stored, { version: 1, status: 'completed', step: 'help' })),
    dismiss: () =>
      change((stored) => advanceGuideEntry(stored, { version: 1, status: 'dismissed', step: effectiveGuide(stored).step })),
    pause: () => change((stored) => ({ ...stored, paused: true })),
    resume: () => change((stored) => ({ ...stored, paused: false })),
    startFromHelp: () => change(replayGuideEntry),
    recordSaved: (result: unknown, payload: object) => change((stored) => guideAfterSetSave(stored, result, payload)),
  };
}
