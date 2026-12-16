import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type { ActiveRole } from '../data/api-client';
import { clearAllWebAuthStorage, scrubLegacyPersistedAccessToken, webAuthStorage } from '../data/auth-storage';
import { decodeUserKey } from '../theme/appearance.logic';

export type AuthState = {
  accessToken: null | string;
  activeRole: ActiveRole | null;
  availableRoles: ActiveRole[];
  clearSession: () => void;
  hydrateSession: (accessToken: null | string) => void;
  refreshToken: (accessToken: string) => void;
  sessionHydrated: boolean;
  setActiveRole: (role: ActiveRole) => void;
  setAvailableRoles: (roles: ActiveRole[]) => void;
  setSession: (accessToken: string) => void;
  userId: null | string;
};

const STORAGE_KEY = 'trainerpro.web.auth';
const DEFAULT_ROLE: ActiveRole = 'coach';

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      activeRole: DEFAULT_ROLE,
      availableRoles: [],
      sessionHydrated: false,
      userId: null,
      clearSession: () => {
        set({ ...resetAuthState(), sessionHydrated: true });
        clearAllWebAuthStorage(STORAGE_KEY);
      },
      hydrateSession: (accessToken) =>
        set((state) => {
          if (!accessToken) {
            return { ...resetAuthState(), sessionHydrated: true };
          }
          const nextUserId = decodeUserKey(accessToken);
          const sameUser = !state.userId || !nextUserId || state.userId === nextUserId;
          return {
            accessToken,
            activeRole: sameUser ? state.activeRole : null,
            availableRoles: sameUser ? state.availableRoles : [],
            sessionHydrated: true,
            userId: nextUserId ?? state.userId,
          };
        }),
      refreshToken: (accessToken) =>
        set((state) => ({
          accessToken,
          sessionHydrated: true,
          userId: decodeUserKey(accessToken) ?? state.userId,
        })),
      setActiveRole: (role) => set({ activeRole: role }),
      setAvailableRoles: (roles) =>
        set((state) => ({
          activeRole: selectActiveRole(state.activeRole, roles),
          availableRoles: roles,
        })),
      setSession: (accessToken) =>
        set(() => ({
          accessToken,
          activeRole: null,
          availableRoles: [],
          sessionHydrated: true,
          userId: decodeUserKey(accessToken),
        })),
    }),
    {
      name: STORAGE_KEY,
      partialize: selectPersistedState,
      storage: createJSONStorage(createStateStorage),
    },
  ),
);

function resetAuthState(): Pick<AuthState, 'accessToken' | 'activeRole' | 'availableRoles' | 'userId'> {
  return {
    accessToken: null,
    activeRole: DEFAULT_ROLE,
    availableRoles: [],
    userId: null,
  };
}

function selectPersistedState(state: AuthState) {
  return {
    activeRole: state.activeRole,
    availableRoles: state.availableRoles,
    userId: state.userId,
  };
}

function selectActiveRole(currentRole: ActiveRole | null, roles: ActiveRole[]): ActiveRole | null {
  if (currentRole && roles.includes(currentRole)) {
    return currentRole;
  }
  // With several roles the person chooses; with a single one there is nothing to ask.
  return roles.length === 1 ? (roles[0] ?? null) : null;
}

function createStateStorage(): StateStorage {
  scrubLegacyPersistedAccessToken(STORAGE_KEY);
  return webAuthStorage;
}
