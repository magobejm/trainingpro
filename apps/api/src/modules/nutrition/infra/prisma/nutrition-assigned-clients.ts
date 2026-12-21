type AssignedClient = { firstName: string; id: string; lastName: string };

type LibraryPlanAssignments = {
  derivedPlans: Array<{ client: AssignedClient | null }>;
  name: string;
  type: string;
};

type ClientPlanAssignment = {
  client: AssignedClient | null;
  name: string;
  sourcePlanId: string | null;
  type: string;
};

function planKey(plan: { name: string; type: string }): string {
  return `${plan.type}\0${plan.name}`;
}

export function attachLegacyAssignedClients<T extends LibraryPlanAssignments>(
  libraryPlans: T[],
  clientPlans: ClientPlanAssignment[],
): T[] {
  const nameTypeCounts = new Map<string, number>();
  for (const plan of libraryPlans) {
    const key = planKey(plan);
    nameTypeCounts.set(key, (nameTypeCounts.get(key) ?? 0) + 1);
  }

  return libraryPlans.map((plan) => {
    if ((nameTypeCounts.get(planKey(plan)) ?? 0) !== 1) return plan;
    const assignedIds = new Set(plan.derivedPlans.flatMap((copy) => (copy.client ? [copy.client.id] : [])));
    const extra: Array<{ client: AssignedClient }> = [];
    for (const clientPlan of clientPlans) {
      if (!clientPlan.client || clientPlan.sourcePlanId) continue;
      if (clientPlan.name !== plan.name || clientPlan.type !== plan.type) continue;
      if (assignedIds.has(clientPlan.client.id)) continue;
      assignedIds.add(clientPlan.client.id);
      extra.push({ client: clientPlan.client });
    }
    if (extra.length === 0) return plan;
    return { ...plan, derivedPlans: [...plan.derivedPlans, ...extra] };
  });
}
