import { describe, expect, it } from 'vitest';
import { adminSidebarIdentity } from './sidebar-identity';

describe('adminSidebarIdentity', () => {
  it('uses the saved name and keeps the email as a second line', () => {
    expect(adminSidebarIdentity({ firstName: 'Ana', lastName: 'Pérez', roleLabel: 'Administrador' })).toEqual({
      emailVisible: true,
      name: 'Ana Pérez',
    });
  });

  it('shows the role instead of a truncated email when there is no name', () => {
    expect(adminSidebarIdentity({ firstName: '  ', lastName: '', roleLabel: 'Administrador' })).toEqual({
      emailVisible: false,
      name: 'Administrador',
    });
  });
});
