import { Inject, Injectable } from '@nestjs/common';
import { COACH_ADMIN_REPOSITORY, type CoachAdminRepositoryPort } from '../domain/coach-admin.repository.port';

@Injectable()
export class ListCoachClientEmailsUseCase {
  constructor(
    @Inject(COACH_ADMIN_REPOSITORY)
    private readonly repository: CoachAdminRepositoryPort,
  ) {}

  async execute(adminSupabaseUid: string, coachMembershipId: string): Promise<{ emails: string[] }> {
    const emails = await this.repository.listClientEmails(adminSupabaseUid, coachMembershipId);
    return { emails };
  }
}
