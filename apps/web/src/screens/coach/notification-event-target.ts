export type NotificationEventLink = {
  clientId: string | null;
  incidentId: string | null;
  sessionId: string | null;
  topic: 'ADHERENCE_LOW_WEEKLY' | 'CLIENT_INACTIVE_3D' | 'CLIENT_REMINDER' | 'INCIDENT_CRITICAL' | 'SESSION_COMPLETED';
};

export type NotificationEventTarget =
  | { clientId: string; kind: 'chat' }
  | { clientId: string; incidentId: string; kind: 'incident' }
  | { clientId: string; kind: 'profile' };

export function notificationEventTarget(event: NotificationEventLink): NotificationEventTarget | null {
  if (event.topic === 'SESSION_COMPLETED' && event.clientId) {
    return { clientId: event.clientId, kind: 'profile' };
  }
  if (event.topic === 'INCIDENT_CRITICAL' && event.clientId && event.incidentId) {
    return { clientId: event.clientId, incidentId: event.incidentId, kind: 'incident' };
  }
  if ((event.topic === 'CLIENT_INACTIVE_3D' || event.topic === 'ADHERENCE_LOW_WEEKLY') && event.clientId) {
    return { clientId: event.clientId, kind: 'chat' };
  }
  return null;
}
