/** Fila de incidencia abierta para el inicio del coach, con el motivo. */
export function triageIncidentView(
  incident: {
    clientId: string;
    createdAt: Date;
    description: string;
    id: string;
    sessionId?: null | string;
    severity: string;
  },
  name: string,
) {
  return {
    clientId: incident.clientId,
    createdAt: incident.createdAt.toISOString(),
    description: incident.description,
    id: incident.id,
    name,
    sessionId: incident.sessionId ?? null,
    severity: incident.severity,
  };
}
