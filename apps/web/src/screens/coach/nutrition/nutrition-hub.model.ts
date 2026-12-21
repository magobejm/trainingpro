export type ClientPlanRow = {
  id: string;
  name: string;
  planName: string | null;
};

export function clientPlanRows(
  clients: Array<{ firstName: string; id: string; lastName: string }>,
  planByClient: Record<string, string>,
): ClientPlanRow[] {
  return clients.map((client) => ({
    id: client.id,
    name: `${client.firstName} ${client.lastName}`.trim(),
    planName: planByClient[client.id] ?? null,
  }));
}
