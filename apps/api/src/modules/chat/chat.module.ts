import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { FileUploadPolicy } from '../files/domain/policies/file-upload.policy';
import { FilesModule } from '../files/files.module';
import { CreateUploadPolicyUseCase } from './application/use-cases/create-upload-policy.usecase';
import { GetChatPresencePreferenceUseCase } from './application/use-cases/get-chat-presence-preference.usecase';
import { ListChatMessagesUseCase } from './application/use-cases/list-chat-messages.usecase';
import { ListCoachChatInboxUseCase } from './application/use-cases/list-coach-chat-inbox.usecase';
import { RecordChatPresenceUseCase } from './application/use-cases/record-chat-presence.usecase';
import { ResolveChatThreadUseCase } from './application/use-cases/resolve-chat-thread.usecase';
import { SendChatMessageUseCase } from './application/use-cases/send-chat-message.usecase';
import { SetChatPresencePreferenceUseCase } from './application/use-cases/set-chat-presence-preference.usecase';
import { UploadChatFileUseCase } from './application/use-cases/upload-chat-file.usecase';
import { CHAT_REPOSITORY } from './domain/chat.repository.port';
import { ChatMessagePolicy } from './domain/policies/chat-message.policy';
import { ChatRepositoryPrisma } from './infra/prisma/chat.repository.prisma';
import { ChatThreadAccessService } from './infra/prisma/chat-thread-access.service';
import { CoachDisplayNameResolver } from './infra/supabase/coach-display-name.resolver';
import { ChatUploadPolicyController } from './presentation/controllers/chat-upload-policy.controller';
import { ChatController } from './presentation/controllers/chat.controller';

@Module({
  imports: [AuthModule, FilesModule],
  controllers: [ChatController, ChatUploadPolicyController],
  providers: [
    ChatMessagePolicy,
    ChatThreadAccessService,
    CoachDisplayNameResolver,
    CreateUploadPolicyUseCase,
    FileUploadPolicy,
    GetChatPresencePreferenceUseCase,
    ListChatMessagesUseCase,
    ListCoachChatInboxUseCase,
    RecordChatPresenceUseCase,
    ResolveChatThreadUseCase,
    SendChatMessageUseCase,
    SetChatPresencePreferenceUseCase,
    UploadChatFileUseCase,
    ChatRepositoryPrisma,
    {
      provide: CHAT_REPOSITORY,
      useExisting: ChatRepositoryPrisma,
    },
  ],
  exports: [CHAT_REPOSITORY, ChatThreadAccessService, ResolveChatThreadUseCase, SendChatMessageUseCase],
})
export class ChatModule {}
