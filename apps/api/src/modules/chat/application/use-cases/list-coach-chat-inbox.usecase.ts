import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import type { AuthContext } from '../../../../common/auth-context/auth-context';
import { CHAT_REPOSITORY, type ChatRepositoryPort } from '../../domain/chat.repository.port';

@Injectable()
export class ListCoachChatInboxUseCase {
  constructor(
    @Inject(CHAT_REPOSITORY)
    private readonly chatRepository: ChatRepositoryPort,
  ) {}

  async execute(context: AuthContext) {
    if (context.activeRole !== 'coach') {
      throw new ForbiddenException('Only coach can list chat inbox');
    }
    return this.chatRepository.listCoachInbox(context);
  }
}
