/** Identidad del lateral de admin: el nombre guardado, o el rol si todavía no hay nombre. */
export function adminSidebarIdentity(input: { firstName: string; lastName: string; roleLabel: string }): {
  emailVisible: boolean;
  name: string;
} {
  const name = `${input.firstName} ${input.lastName}`.trim();
  if (name) return { emailVisible: true, name };
  return { emailVisible: false, name: input.roleLabel };
}
