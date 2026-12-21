export function latestCompletedSession(
  rows: Array<{ clientId: string; finishedAt: Date | null; id: string }>,
): Map<string, { finishedAt: Date; id: string }> {
  const latest = new Map<string, { finishedAt: Date; id: string }>();
  for (const row of rows) {
    if (!row.finishedAt) continue;
    const current = latest.get(row.clientId);
    if (!current || row.finishedAt.getTime() > current.finishedAt.getTime()) {
      latest.set(row.clientId, { finishedAt: row.finishedAt, id: row.id });
    }
  }
  return latest;
}
