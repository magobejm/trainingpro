import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ClientFollowupsRepository } from './infra/client-followups.repository';
import { ClientFollowupsController } from './presentation/client-followups.controller';

@Module({ imports: [AuthModule], controllers: [ClientFollowupsController], providers: [ClientFollowupsRepository] })
export class ClientFollowupsModule {}
