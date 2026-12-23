import { Injectable } from '@nestjs/common';
import { IncidentStatus } from '@prisma/client';
import { isLowAdherence, lowCheckinFields } from '@trainerpro/shared';
import { resolveCoachMembership } from '../clients/infra/prisma/client.repository.prisma.ops';
import type { AuthContext } from '../../common/auth-context/auth-context';
import { PrismaService } from '../../common/prisma/prisma.service';
import { IntegrationsService } from '../integrations/integrations.service';
import { followupView, readDueClientFollowups } from '../client-followups/infra/client-followups.repository';
import {
  dateOnly,
  readAdherenceSignals,
  readClientsWithoutNutrition,
  readRoutineAlerts,
  readUnreadChats,
} from './coach-home-signals.prisma';
import { triageIncidentView } from './triage-incident-view';
import { readActiveSnoozes, withoutSnoozed } from './triage-snooze.service';

export const TRIAGE_CATEGORIES = [
  'chat',
  'incidents',
  'calls',
  'mood',
  'adherence',
  'reports',
  'wearables',
  'routines',
  'nutrition',
  'followups',
  'overdue',
] as const;

@Injectable()
export class CoachTriageService {
  constructor(
    private readonly integrations: IntegrationsService,
    private readonly prisma: PrismaService,
  ) {}

  async setCollapsed(context: AuthContext, collapsed: string[]) {
    const membership = await resolveCoachMembership(context, this.prisma);
    const valid = TRIAGE_CATEGORIES.filter((id) => collapsed.includes(id));
    await this.prisma.organizationMember.update({ data: { coachHomeCollapsed: valid }, where: { id: membership.id } });
    return { collapsed: valid };
  }

  async execute(context: AuthContext, followupToday = new Date().toISOString().slice(0, 10)) {
    const membership = await resolveCoachMembership(context, this.prisma);
    const now = new Date();
    const today = dateOnly(now);
    const clients = await this.prisma.client.findMany({
      select: { activeRoutineAssignmentId: true, firstName: true, id: true, lastName: true, trainingPlanId: true },
      where: { archivedAt: null, coachMembershipId: membership.id },
    });
    const ids = clients.map((client) => client.id);
    const snoozed = await readActiveSnoozes(this.prisma, membership.id, followupToday);
    const openIncidents = openIncidentWhere(membership.id);
    const snoozedIds = snoozedKeys(snoozed);
    const [chat, adherence, checkins, incidents, reports, calls, routines, noNutrition, member, followups, wearable] =
      await Promise.all([
        readUnreadChats(this.prisma, membership.id, ids, now),
        readAdherenceSignals(this.prisma, clients, now),
        this.prisma.dailyCheckin.findMany({ where: { coachMembershipId: membership.id, date: today } }),
        this.prisma.incident.findMany({
          orderBy: [{ severity: 'desc' }, { createdAt: 'asc' }],
          take: 30,
          where: { ...openIncidents, id: { notIn: snoozedIds('incidents') } },
        }),
        this.prisma.weeklyReport.findMany({
          orderBy: { weekStartDate: 'desc' },
          take: 30,
          where: { coachMembershipId: membership.id, id: { notIn: snoozedIds('reports') }, reviewedAt: null },
        }),
        this.prisma.callProposal.findMany({
          where: { coachMembershipId: membership.id, date: today, status: { in: ['pending', 'accepted'] } },
        }),
        readRoutineAlerts(this.prisma, clients, now),
        readClientsWithoutNutrition(this.prisma, ids),
        this.prisma.organizationMember.findUnique({
          select: { coachHomeCollapsed: true },
          where: { id: membership.id },
        }),
        readDueClientFollowups(this.prisma, membership.id, followupToday),
        this.integrations.signalsFor(ids),
      ]);
    const openIncidentCount = await this.prisma.incident.count({ where: openIncidents });
    const names = new Map(clients.map((client) => [client.id, `${client.firstName} ${client.lastName}`.trim()]));
    const nameOf = (id: string) => names.get(id) ?? '';
    return {
      followups: followups.map((row) => ({ ...followupView(row), name: nameOf(row.clientId) })),
      adherence: withoutSnoozed(snoozed, 'adherence', [...adherence], ([clientId]) => clientId).flatMap(
        ([clientId, signal]) => (isLowAdherence(signal) ? [{ clientId, ...signal, name: nameOf(clientId) }] : []),
      ),
      calls: calls.map((call) => ({
        clientId: call.clientId,
        id: call.id,
        name: nameOf(call.clientId),
        status: call.status,
        time: call.proposedTime,
      })),
      chat: chat.map((row) => ({ ...row, name: nameOf(row.clientId) })).sort((a, b) => a.since.localeCompare(b.since)),
      collapsed: member?.coachHomeCollapsed ?? [],
      incidents: incidents.map((incident) => triageIncidentView(incident, nameOf(incident.clientId))),
      mood: checkins.flatMap((row) => {
        const fields = lowCheckinFields(row);
        return fields.length
          ? [
              {
                clientId: row.clientId,
                fields,
                motivation: row.motivation,
                name: nameOf(row.clientId),
                pain: row.pain,
                recovery: row.recovery,
                sleep: row.sleep,
              },
            ]
          : [];
      }),
      nutrition: withoutSnoozed(snoozed, 'nutrition', noNutrition, (clientId) => clientId).map((clientId) => ({
        clientId,
        name: nameOf(clientId),
      })),
      openIncidentCount,
      reports: reports.map((report) => ({
        clientId: report.clientId,
        id: report.id,
        name: nameOf(report.clientId),
        weekStart: report.weekStartDate.toISOString().slice(0, 10),
      })),
      routines: withoutSnoozed(snoozed, 'routines', routines, (row) => row.clientId).map((row) => ({
        ...row.alert,
        clientId: row.clientId,
        name: nameOf(row.clientId),
      })),
      wearableSignals: wearable.map((signal) => ({
        ...signal,
        name: nameOf(signal.clientId),
      })),
    };
  }
}

function openIncidentWhere(coachMembershipId: string) {
  return { archivedAt: null, coachMembershipId, coachResponse: null, status: IncidentStatus.OPEN };
}

function snoozedKeys(snoozed: Set<string>) {
  return (category: string) =>
    [...snoozed].filter((key) => key.startsWith(`${category}:`)).map((key) => key.slice(category.length + 1));
}
