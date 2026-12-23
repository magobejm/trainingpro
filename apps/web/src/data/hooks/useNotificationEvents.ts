import { useQuery } from '@tanstack/react-query';
import { createApiClient } from '../api-client';
import { useAuth } from './use-api-auth';
import type { NotificationPreference } from './useNotificationPreferences';

export type NotificationEvent = {
  clientId: string | null;
  clientName: string | null;
  createdAt: string;
  id: string;
  incidentId: string | null;
  sessionId: string | null;
  topic: NotificationPreference['topic'];
};

export type NotificationEventPage = {
  data: NotificationEvent[];
  nextCursor?: string | null;
};

export function useNotificationEventsQuery() {
  const auth = useAuth();
  return useQuery({
    enabled: Boolean(auth) && auth?.activeRole === 'coach',
    queryFn: () => createApiClient(auth!).get<NotificationEventPage>('/notifications/events?limit=20'),
    queryKey: ['notifications-events', auth?.activeRole],
  });
}
