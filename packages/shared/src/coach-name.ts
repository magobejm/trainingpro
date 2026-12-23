export type CoachNameSource = {
  email: string;
  firstName?: null | string;
  lastName?: null | string;
};

export type CreateCoachPayload = {
  email: string;
  firstName: string;
  lastName?: string;
};

/** Cuentas sin nombre guardado: el correo se lee como nombre. */
export function coachDisplayName(email: string): string {
  const local = email.split('@')[0]?.trim() ?? '';
  const words = local
    .split(/[._-]+/)
    .filter((word) => word.length > 0)
    .map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1).toLowerCase()}`);
  return words.join(' ') || email;
}

export function coachName(coach: CoachNameSource): string {
  const stored = [coach.firstName, coach.lastName]
    .map((part) => part?.trim() ?? '')
    .filter(Boolean)
    .join(' ');
  return stored || coachDisplayName(coach.email);
}

export function buildCreateCoachPayload(draft: {
  email: string;
  firstName: string;
  lastName: string;
}): CreateCoachPayload | null {
  const email = draft.email.trim();
  const firstName = draft.firstName.trim();
  const lastName = draft.lastName.trim();
  if (!email || !firstName) return null;
  return lastName ? { email, firstName, lastName } : { email, firstName };
}
