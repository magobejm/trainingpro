/** La cuenta no guarda nombre y apellidos. El correo se lee como nombre. */
export function coachDisplayName(email: string): string {
  const local = email.split('@')[0]?.trim() ?? '';
  const words = local
    .split(/[._-]+/)
    .filter((word) => word.length > 0)
    .map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1).toLowerCase()}`);
  return words.join(' ') || email;
}
