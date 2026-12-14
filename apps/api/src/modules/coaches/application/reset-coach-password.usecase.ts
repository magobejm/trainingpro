import { Inject, Injectable } from '@nestjs/common';
import { COACH_ADMIN_REPOSITORY, type CoachAdminRepositoryPort } from '../domain/coach-admin.repository.port';
import { CoachAuthProvisionerService } from './services/coach-auth-provisioner.service';

@Injectable()
export class ResetCoachPasswordUseCase {
  constructor(
    @Inject(COACH_ADMIN_REPOSITORY)
    private readonly repository: CoachAdminRepositoryPort,
    private readonly provisioner: CoachAuthProvisionerService,
  ) {}

  async execute(adminSupabaseUid: string, coachMembershipId: string): Promise<{ temporaryPassword: string }> {
    const email = await this.repository.findCoachEmail(adminSupabaseUid, coachMembershipId);
    const updated = await this.provisioner.rotateCoachAuthPassword(email);
    return { temporaryPassword: updated.temporaryPassword };
  }
}
