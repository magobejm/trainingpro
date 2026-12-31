import { Inject, Injectable } from '@nestjs/common';
import {
  COACH_ADMIN_REPOSITORY,
  type CoachAdminRepositoryPort,
  type CoachName,
  type CreateCoachOutput,
} from '../domain/coach-admin.repository.port';
import { CoachAuthProvisionerService } from './services/coach-auth-provisioner.service';

@Injectable()
export class CreateCoachUseCase {
  constructor(
    @Inject(COACH_ADMIN_REPOSITORY)
    private readonly repository: CoachAdminRepositoryPort,
    private readonly provisioner: CoachAuthProvisionerService,
  ) {}

  async execute(adminSupabaseUid: string, input: CoachName & { email: string }): Promise<CreateCoachOutput> {
    const name = { firstName: input.firstName, lastName: input.lastName };
    const authUser = await this.provisioner.ensureCoachAuthUser(input.email, name);
    const coach = await this.repository.createCoach(adminSupabaseUid, {
      ...name,
      email: input.email,
      supabaseUid: authUser.userId,
    });
    return {
      coach,
      credentials: {
        temporaryPassword: authUser.temporaryPassword,
        userCreated: authUser.created,
      },
    };
  }
}
