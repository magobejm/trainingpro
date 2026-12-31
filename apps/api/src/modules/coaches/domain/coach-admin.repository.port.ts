export type CoachAdminView = {
  activeClientCount: number;
  archivedAt: null | string;
  coachMembershipId: string;
  email: string;
  firstName: null | string;
  isActive: boolean;
  lastName: null | string;
  name: string;
  userId: string;
};

export type CoachName = {
  firstName?: string;
  lastName?: string;
};

export type CreateCoachInput = CoachName & {
  email: string;
  supabaseUid: string;
};

export type CreateCoachOutput = {
  coach: CoachAdminView;
  credentials: {
    temporaryPassword: null | string;
    userCreated: boolean;
  };
};

export type CoachAdminRepositoryPort = {
  activateCoach: (adminSupabaseUid: string, coachMembershipId: string) => Promise<CoachAdminView>;
  archiveCoach: (adminSupabaseUid: string, coachMembershipId: string) => Promise<CoachAdminView>;
  createCoach: (adminSupabaseUid: string, input: CreateCoachInput) => Promise<CoachAdminView>;
  deactivateCoach: (adminSupabaseUid: string, coachMembershipId: string) => Promise<CoachAdminView>;
  findCoachEmail: (adminSupabaseUid: string, coachMembershipId: string) => Promise<string>;
  listArchivedCoaches: (adminSupabaseUid: string) => Promise<CoachAdminView[]>;
  listClientEmails: (adminSupabaseUid: string, coachMembershipId: string) => Promise<string[]>;
  listCoaches: (adminSupabaseUid: string) => Promise<CoachAdminView[]>;
  restoreCoach: (adminSupabaseUid: string, coachMembershipId: string) => Promise<CoachAdminView>;
};

export const COACH_ADMIN_REPOSITORY = Symbol('COACH_ADMIN_REPOSITORY');
