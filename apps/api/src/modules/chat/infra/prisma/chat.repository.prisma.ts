import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { resolvePeerPresence, type ChatPeerPresence, type ChatPresencePreference } from '@trainerpro/shared';
import type { AuthContext } from '../../../../common/auth-context/auth-context';
import { PrismaService } from '../../../../common/prisma/prisma.service';
import { CHAT_PAGE_SIZE } from '../../domain/chat.constants';
import type { ChatRepositoryPort, ResolveChatThreadInput, SendChatMessageInput } from '../../domain/chat.repository.port';
import { ChatMessagePolicy } from '../../domain/policies/chat-message.policy';
import { PrivateMediaUrlSigner } from '../../../files/domain/private-media-url-signer';
import { mapChatMessage, mapChatThread } from './chat-prisma.mappers';
import { ChatThreadAccessService } from './chat-thread-access.service';

@Injectable()
export class ChatRepositoryPrisma implements ChatRepositoryPort {
  constructor(
    private readonly messagePolicy: ChatMessagePolicy,
    private readonly prisma: PrismaService,
    private readonly mediaUrls: PrivateMediaUrlSigner,
    private readonly threadAccess: ChatThreadAccessService,
  ) {}

  async listMessagesByThread(context: AuthContext, threadId: string, before?: Date, beforeId?: string) {
    const grant = await this.threadAccess.assertAccess(context, threadId);
    if (grant.senderRole === 'COACH' && !before && !beforeId) {
      await this.prisma.chatThread.update({ where: { id: threadId }, data: { coachLastReadAt: new Date() } });
    }
    if (beforeId) {
      const cursor = await this.prisma.chatMessage.findFirst({
        where: { id: beforeId, threadId },
        select: { id: true },
      });
      if (!cursor) {
        throw new NotFoundException('Chat message cursor not found');
      }
    }
    const rows = await this.prisma.chatMessage.findMany({
      where: { threadId, ...(!beforeId && before ? { createdAt: { lt: before } } : {}) },
      ...(beforeId ? { cursor: { id: beforeId }, skip: 1 } : {}),
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: CHAT_PAGE_SIZE,
      include: { attachments: true, callProposal: true },
    });
    return [...rows].reverse().map((row) => mapChatMessage(row, (path) => this.mediaUrls.sign(path)));
  }

  async resolveThread(context: AuthContext, input: ResolveChatThreadInput) {
    const participant = await this.resolveParticipant(context, input.clientId);
    const row = await this.prisma.chatThread.upsert({
      where: {
        coachMembershipId_clientId: {
          clientId: participant.clientId,
          coachMembershipId: participant.coachMembershipId,
        },
      },
      create: {
        clientId: participant.clientId,
        coachMembershipId: participant.coachMembershipId,
        organizationId: participant.organizationId,
      },
      update: {
        archivedAt: null,
      },
    });
    return mapChatThread(row, participant.peerPresence, participant.coachPresence);
  }

  async recordPresenceHeartbeat(context: AuthContext, now: Date): Promise<{ ok: true }> {
    if (context.activeRole === 'coach') {
      const membership = await this.readCoachMembershipByEmail(context.email);
      await this.prisma.organizationMember.update({
        data: { lastActiveAt: now },
        where: { id: membership.id },
      });
      return { ok: true };
    }
    if (context.activeRole === 'client') {
      const client = await this.readClientByEmail(context.email);
      await this.prisma.client.update({
        data: { lastActiveAt: now },
        where: { id: client.id },
      });
      return { ok: true };
    }
    throw new ForbiddenException('Only coach or client can report chat presence');
  }

  async getPresencePreference(context: AuthContext): Promise<ChatPresencePreference> {
    if (context.activeRole === 'coach') {
      const membership = await this.readCoachMembershipByEmail(context.email);
      return { showOnlineStatus: membership.showOnlineStatus };
    }
    if (context.activeRole === 'client') {
      const client = await this.readClientByEmail(context.email);
      return { showOnlineStatus: client.showOnlineStatus };
    }
    throw new ForbiddenException('Only coach or client can read chat presence preference');
  }

  async setPresencePreference(context: AuthContext, showOnlineStatus: boolean): Promise<ChatPresencePreference> {
    if (context.activeRole === 'coach') {
      const membership = await this.readCoachMembershipByEmail(context.email);
      const updated = await this.prisma.organizationMember.update({
        data: { showOnlineStatus },
        select: { showOnlineStatus: true },
        where: { id: membership.id },
      });
      return { showOnlineStatus: updated.showOnlineStatus };
    }
    if (context.activeRole === 'client') {
      const client = await this.readClientByEmail(context.email);
      const updated = await this.prisma.client.update({
        data: { showOnlineStatus },
        select: { showOnlineStatus: true },
        where: { id: client.id },
      });
      return { showOnlineStatus: updated.showOnlineStatus };
    }
    throw new ForbiddenException('Only coach or client can update chat presence preference');
  }

  async sendMessage(context: AuthContext, input: SendChatMessageInput) {
    const sender = await this.threadAccess.assertAccess(context, input.threadId);
    const expiresAt = this.messagePolicy.resolveExpiryDate(new Date());
    const row = await this.prisma.chatMessage.create({
      data: {
        attachments: {
          create: (input.attachments ?? []).map((attachment) => ({
            expiresAt,
            fileName: attachment.fileName,
            kind: attachment.kind,
            mimeType: attachment.mimeType,
            publicUrl: null,
            sizeBytes: attachment.sizeBytes,
            storagePath: attachment.storagePath,
          })),
        },
        expiresAt,
        senderRole: sender.senderRole,
        senderSubject: context.subject,
        text: input.text?.trim() || null,
        threadId: input.threadId,
      },
      include: { attachments: true, callProposal: true },
    });
    await this.prisma.chatThread.update({
      where: { id: input.threadId },
      data: { updatedAt: new Date() },
    });
    return mapChatMessage(row, (path) => this.mediaUrls.sign(path));
  }

  private async resolveParticipant(context: AuthContext, clientId?: string) {
    if (context.activeRole === 'client') {
      return this.resolveClientParticipant(context.email);
    }
    if (context.activeRole !== 'coach') {
      throw new ForbiddenException('Only coach or client can resolve chat thread');
    }
    return this.resolveCoachParticipant(context.email, clientId);
  }

  private async resolveClientParticipant(email: string | undefined) {
    const client = await this.readClientByEmail(email);
    const coachPresence: ChatPeerPresence = resolvePeerPresence({
      lastActiveAt: client.coachMembership?.lastActiveAt ?? null,
      showOnlineStatus: client.coachMembership?.showOnlineStatus ?? true,
    });
    return {
      clientId: client.id,
      coachMembershipId: client.coachMembershipId,
      coachPresence,
      organizationId: client.organizationId,
      peerPresence: coachPresence,
    };
  }

  private async resolveCoachParticipant(email: string | undefined, clientId?: string) {
    const resolvedClientId = this.requireClientId(clientId);
    const coachMembership = await this.readCoachMembershipByEmail(email);
    return this.readCoachClientParticipant(coachMembership.id, resolvedClientId);
  }

  private requireClientId(clientId?: string): string {
    if (!clientId) {
      throw new BadRequestException('clientId is required for coach role');
    }
    return clientId;
  }

  private async readCoachClientParticipant(coachMembershipId: string, clientId: string) {
    const client = await this.prisma.client.findFirst({
      where: { archivedAt: null, coachMembershipId, id: clientId },
      select: {
        coachMembershipId: true,
        id: true,
        lastActiveAt: true,
        organizationId: true,
        showOnlineStatus: true,
      },
    });
    if (!client) {
      throw new ForbiddenException('Coach cannot access requested client chat');
    }
    return {
      clientId: client.id,
      coachMembershipId: client.coachMembershipId,
      coachPresence: undefined as ChatPeerPresence | undefined,
      organizationId: client.organizationId,
      peerPresence: resolvePeerPresence({
        lastActiveAt: client.lastActiveAt ?? null,
        showOnlineStatus: client.showOnlineStatus ?? true,
      }),
    };
  }

  private async readClientByEmail(email: string | undefined) {
    const client = await this.prisma.client.findFirst({
      where: { archivedAt: null, email: email ?? '' },
      select: {
        coachMembership: {
          select: {
            lastActiveAt: true,
            showOnlineStatus: true,
          },
        },
        coachMembershipId: true,
        id: true,
        organizationId: true,
        showOnlineStatus: true,
      },
    });
    if (!client) {
      throw new NotFoundException('Client profile not found for chat');
    }
    return client;
  }

  private async readCoachMembershipByEmail(email: string | undefined) {
    const membership = await this.prisma.organizationMember.findFirst({
      where: {
        archivedAt: null,
        isActive: true,
        role: Role.COACH,
        user: { email: email ?? '' },
      },
      select: { id: true, showOnlineStatus: true },
    });
    if (!membership) {
      throw new NotFoundException('Coach membership not found for chat');
    }
    return membership;
  }
}
