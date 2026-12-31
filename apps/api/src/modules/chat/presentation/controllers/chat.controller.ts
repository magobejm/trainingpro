import { Body, Controller, Get, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { readAuthContext } from '../../../../common/auth-context/read-auth-context';
import { Roles } from '../../../auth/presentation/decorators/roles.decorator';
import { AuthGuard } from '../../../auth/presentation/guards/auth.guard';
import { RolesGuard } from '../../../auth/presentation/guards/roles.guard';
import type { HttpAuthRequest } from '../../../auth/presentation/http-auth-request';
import { GetChatPresencePreferenceUseCase } from '../../application/use-cases/get-chat-presence-preference.usecase';
import { ListChatMessagesUseCase } from '../../application/use-cases/list-chat-messages.usecase';
import { ListCoachChatInboxUseCase } from '../../application/use-cases/list-coach-chat-inbox.usecase';
import { RecordChatPresenceUseCase } from '../../application/use-cases/record-chat-presence.usecase';
import { ResolveChatThreadUseCase } from '../../application/use-cases/resolve-chat-thread.usecase';
import { SendChatMessageUseCase } from '../../application/use-cases/send-chat-message.usecase';
import { SetChatPresencePreferenceUseCase } from '../../application/use-cases/set-chat-presence-preference.usecase';
import { ListChatMessagesQueryDto } from '../dto/list-chat-messages-query.dto';
import { ResolveChatThreadQueryDto } from '../dto/resolve-chat-thread-query.dto';
import { SendChatMessageDto } from '../dto/send-chat-message.dto';
import { UpdateChatPresencePreferenceDto } from '../dto/update-chat-presence-preference.dto';

@Controller('chat')
@UseGuards(AuthGuard, RolesGuard)
@Roles('coach', 'client')
export class ChatController {
  constructor(
    private readonly getPresencePreferenceUseCase: GetChatPresencePreferenceUseCase,
    private readonly listInboxUseCase: ListCoachChatInboxUseCase,
    private readonly listMessagesUseCase: ListChatMessagesUseCase,
    private readonly recordPresenceUseCase: RecordChatPresenceUseCase,
    private readonly resolveThreadUseCase: ResolveChatThreadUseCase,
    private readonly sendMessageUseCase: SendChatMessageUseCase,
    private readonly setPresencePreferenceUseCase: SetChatPresencePreferenceUseCase,
  ) {}

  @Get('threads')
  @Roles('coach')
  listInbox(@Req() request: HttpAuthRequest) {
    const auth = readAuthContext(request);
    return this.listInboxUseCase.execute(auth);
  }

  @Get('thread')
  resolveThread(@Query() query: ResolveChatThreadQueryDto, @Req() request: HttpAuthRequest) {
    const auth = readAuthContext(request);
    return this.resolveThreadUseCase.execute(auth, query);
  }

  @Get('messages')
  listMessages(@Query() query: ListChatMessagesQueryDto, @Req() request: HttpAuthRequest) {
    const auth = readAuthContext(request);
    const parsed = ListChatMessagesQueryDto.schema.parse(query);
    return this.listMessagesUseCase.execute(
      auth,
      parsed.threadId,
      parsed.before ? new Date(parsed.before) : undefined,
      parsed.beforeId,
    );
  }

  @Post('messages')
  sendMessage(@Body() body: SendChatMessageDto, @Req() request: HttpAuthRequest) {
    const auth = readAuthContext(request);
    return this.sendMessageUseCase.execute(auth, body);
  }

  @Post('presence')
  recordPresence(@Req() request: HttpAuthRequest) {
    const auth = readAuthContext(request);
    return this.recordPresenceUseCase.execute(auth);
  }

  @Get('presence/preference')
  getPresencePreference(@Req() request: HttpAuthRequest) {
    const auth = readAuthContext(request);
    return this.getPresencePreferenceUseCase.execute(auth);
  }

  @Patch('presence/preference')
  setPresencePreference(@Body() body: UpdateChatPresencePreferenceDto, @Req() request: HttpAuthRequest) {
    const auth = readAuthContext(request);
    const parsed = UpdateChatPresencePreferenceDto.schema.parse(body);
    return this.setPresencePreferenceUseCase.execute(auth, parsed.showOnlineStatus);
  }
}
