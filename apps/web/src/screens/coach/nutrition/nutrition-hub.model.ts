export type ClientPlanRow = {
  id: string;
  isLoadingPlan: boolean;
  name: string;
  planName: string | null;
};

export function planMapFromLibraryPlans(
  plans: Array<{ assignedClients?: Array<{ id: string }>; name: string }>,
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const plan of plans) {
    for (const client of plan.assignedClients ?? []) {
      if (client.id && !map[client.id]) map[client.id] = plan.name;
    }
  }
  return map;
}

export function mergeClientPlanMaps(
  fromLibrary: Record<string, string>,
  fromClientQueries: Record<string, string>,
): Record<string, string> {
  return { ...fromLibrary, ...fromClientQueries };
}

export function clientPlanRows(
  clients: Array<{ firstName: string; id: string; lastName: string }>,
  planByClient: Record<string, string>,
  pendingClientIds?: Set<string>,
): ClientPlanRow[] {
  return clients.map((client) => {
    const planName = planByClient[client.id] ?? null;
    return {
      id: client.id,
      isLoadingPlan: !planName && Boolean(pendingClientIds?.has(client.id)),
      name: `${client.firstName} ${client.lastName}`.trim(),
      planName,
    };
  });
}
