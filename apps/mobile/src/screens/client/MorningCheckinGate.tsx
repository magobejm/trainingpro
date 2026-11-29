import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { createApiClient } from '../../data/api-client';
import { useClientThreadQuery, useSendChatMessageMutation } from '../../data/hooks/useChat';
import { useAuthStore } from '../../store/auth.store';
import { useDailyCheckinStore } from '../../store/daily-checkin.store';
import { showError, showToast } from '../../shell/client/feedback';
import { useDailyCheckinSync } from '../../data/hooks/useDailyCheckinSync';
import { requestDailyCheckinFlush } from '../../data/offline/daily-checkin-sync';
import { checkinQueueKey } from '../../data/offline/daily-checkin-queue';
import { useTodayKey } from './useTodayKey';
import { readTodayCheckin, type MorningCheckinScores } from './daily-checkin.utils';
import { MorningCheckinModal } from './MorningCheckinModal';

export function MorningCheckinGate(): React.JSX.Element {
  const { t } = useTranslation();
  const [hydrated, setHydrated] = useState(useDailyCheckinStore.persist.hasHydrated());
  const todayKey = useTodayKey();
  const submitLockRef = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const status = useAuthStore((state) => state.status);
  const userId = useAuthStore((state) => state.userId);
  const entries = useDailyCheckinStore((state) => state.entries);
  const saveToday = useDailyCheckinStore((state) => state.saveToday);
  const dismissToday = useDailyCheckinStore((state) => state.dismissToday);
  const accessToken = useAuthStore((state) => state.accessToken);
  const [initialSleep, setInitialSleep] = useState<number | null>(null);
  useDailyCheckinSync(hydrated);
  const todayEntry = readTodayCheckin(entries, userId, todayKey);
  const visible = hydrated && status === 'signedIn' && userId !== null && todayEntry === null;

  useEffect(() => {
    const unsubscribe = useDailyCheckinStore.persist.onFinishHydration(() => {
      setHydrated(true);
    });
    setHydrated(useDailyCheckinStore.persist.hasHydrated());
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (visible) return;
    submitLockRef.current = false;
    setIsSubmitting(false);
  }, [visible]);

  useEffect(() => {
    if (!visible || !accessToken) return;
    void createApiClient({ accessToken, activeRole: 'client' })
      .get<{ sleep: number | null }>('/clients/me/health/checkin-hint')
      .then((hint) => setInitialSleep(hint.sleep))
      .catch(() => undefined);
  }, [accessToken, visible]);

  const handleSubmit = useCallback(
    async (scores: MorningCheckinScores) => {
      if (!userId || submitLockRef.current) {
        return;
      }
      submitLockRef.current = true;
      setIsSubmitting(true);
      try {
        await saveToday(userId, todayKey, scores);
        showToast(t('mobile.client.checkin.pending'));
        await requestDailyCheckinFlush();
        const pending = useDailyCheckinStore.getState().pending[checkinQueueKey(userId, todayKey)];
        if (!pending && useAuthStore.getState().userId === userId) showToast(t('mobile.client.checkin.saved'));
      } catch {
        showError(t('mobile.client.checkin.storageError'));
      } finally {
        submitLockRef.current = false;
        setIsSubmitting(false);
      }
    },
    [saveToday, t, todayKey, userId],
  );

  const handleSkip = useCallback(() => {
    if (!userId) {
      return;
    }
    dismissToday(userId, todayKey);
  }, [dismissToday, todayKey, userId]);

  return (
    <MorningCheckinModal
      initialSleep={initialSleep}
      isSubmitting={isSubmitting}
      onSkip={handleSkip}
      onSubmit={handleSubmit}
      visible={visible}
    />
  );
}

export type CoachNoticeAttachment = {
  fileName: string;
  kind: 'AUDIO' | 'IMAGE' | 'PDF' | 'VIDEO';
  mimeType: string;
  sizeBytes: number;
  storagePath: string;
};

export function useOptionalCoachNotice(): (text: string, attachments?: CoachNoticeAttachment[]) => Promise<void> {
  const threadQuery = useClientThreadQuery();
  const sendMutation = useSendChatMessageMutation(threadQuery.data?.id ?? '');
  return useCallback(
    async (text: string, attachments?: CoachNoticeAttachment[]) => {
      if (!threadQuery.data?.id) {
        return;
      }
      try {
        await sendMutation.mutateAsync(attachments?.length ? { attachments, text } : { text });
      } catch {
        // Chat notice is optional; local/session persistence still counts.
      }
    },
    [sendMutation, threadQuery.data?.id],
  );
}
