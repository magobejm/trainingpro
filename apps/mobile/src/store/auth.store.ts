import { create } from 'zustand';
import { createJSONStorage, persist, type PersistOptions } from 'zustand/middleware';
import { createAuthStateStorage } from '../data/auth-storage';
import type { ActiveRole } from '../data/api-client';

export type AuthStatus = 'restoring' | 'signedIn' | 'signedOut';

type ApplySessionOptions = {
  resetRoles?: boolean;
};

type AuthState = {
  accessToken: null | string;
  activeRole: ActiveRole | null;
  applySession: (accessToken: string, userId: string, options?: ApplySessionOptions) => void;
  availableRoles: ActiveRole[];
  lastRoleHint: ActiveRole | null;
  resetSession: () => void;
  setActiveRole: (role: ActiveRole) => void;
  setAvailableRoles: (roles: ActiveRole[]) => void;
  status: AuthStatus;
  userId: null | string;
};

type PersistedAuth = {
  activeRole: ActiveRole | null;
  availableRoles: ActiveRole[];
  lastRoleHint: ActiveRole | null;
  userId: null | string;
};

const STORAGE_KEY = 'trainerpro.mobile.auth';
// No role is chosen until the person picks one (or has a single usable role).
const DEFAULT_ROLE: ActiveRole | null = null;
const KNOWN_ROLES: ActiveRole[] = ['admin', 'coach', 'client'];

const authPersistOptions: PersistOptions<AuthState, PersistedAuth> = {
  migrate: (persisted) => readPersistedAuth(persisted),
  name: STORAGE_KEY,
  partialize: selectPersistedState,
  storage: createJSONStorage(createAuthStateStorage),
  version: 1,
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      activeRole: DEFAULT_ROLE,
      availableRoles: [],
      lastRoleHint: null,
      status: 'restoring',
      userId: null,
      applySession: (accessToken, userId, options) =>
        set((state) => ({
          accessToken,
          activeRole: options?.resetRoles ? DEFAULT_ROLE : state.activeRole,
          availableRoles: options?.resetRoles ? [] : state.availableRoles,
          status: 'signedIn',
          userId,
        })),
      resetSession: () => set((state) => ({ ...signedOutState(), lastRoleHint: state.lastRoleHint })),
      setActiveRole: (role) => set({ activeRole: role, lastRoleHint: role }),
      setAvailableRoles: (roles) =>
        set((state) => {
          const nextRole = selectActiveRole(state.activeRole, roles);
          return {
            activeRole: nextRole,
            availableRoles: roles,
            lastRoleHint: nextRole ?? state.lastRoleHint,
          };
        }),
    }),
    authPersistOptions,
  ),
);

function signedOutState(): Pick<AuthState, 'accessToken' | 'activeRole' | 'availableRoles' | 'status' | 'userId'> {
  return {
    accessToken: null,
    activeRole: DEFAULT_ROLE,
    availableRoles: [],
    status: 'signedOut',
    userId: null,
  };
}

function selectPersistedState(state: AuthState): PersistedAuth {
  return {
    activeRole: state.activeRole,
    availableRoles: state.availableRoles,
    lastRoleHint: state.lastRoleHint,
    userId: state.userId,
  };
}

function readPersistedAuth(persisted: unknown): PersistedAuth {
  if (!persisted || typeof persisted !== 'object') {
    return { activeRole: DEFAULT_ROLE, availableRoles: [], lastRoleHint: null, userId: null };
  }
  const record = persisted as {
    activeRole?: unknown;
    availableRoles?: unknown;
    lastRoleHint?: unknown;
    userId?: unknown;
  };
  return {
    activeRole: isActiveRole(record.activeRole) ? record.activeRole : DEFAULT_ROLE,
    availableRoles: readRoles(record.availableRoles),
    lastRoleHint: isActiveRole(record.lastRoleHint) ? record.lastRoleHint : null,
    userId: typeof record.userId === 'string' ? record.userId : null,
  };
}

function readRoles(value: unknown): ActiveRole[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter(isActiveRole);
}

function selectActiveRole(currentRole: ActiveRole | null, roles: ActiveRole[]): ActiveRole | null {
  if (currentRole && roles.includes(currentRole)) {
    return currentRole;
  }
  // With several roles the person chooses; with a single one there is nothing to ask.
  return roles.length === 1 ? (roles[0] ?? null) : null;
}

function isActiveRole(role: unknown): role is ActiveRole {
  return KNOWN_ROLES.includes(role as ActiveRole);
}
