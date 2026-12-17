import { useMutation, useQueryClient, type UseMutationResult } from '@tanstack/react-query';
import {
  completePasswordRecovery,
  loginWithPassword,
  requestPasswordReset,
  type LoginResult,
  type PasswordRecoveryInput,
} from '../auth-service';
import { clearSessionExpired } from '../session-end';
import { useAuthStore } from '../../store/auth.store';

export type LoginInput = {
  captchaToken?: string;
  email: string;
  ephemeral?: boolean;
  password: string;
};

export function useLoginMutation(): UseMutationResult<LoginResult, Error, LoginInput> {
  const queryClient = useQueryClient();
  const setSession = useAuthStore((state) => state.setSession);
  return useMutation({
    mutationFn: runLogin,
    onSuccess: (result) => {
      clearSessionExpired();
      queryClient.clear();
      setSession(result.accessToken);
    },
  });
}

export type PasswordResetInput = {
  captchaToken?: string;
  email: string;
};

export function usePasswordResetMutation(): UseMutationResult<void, Error, PasswordResetInput> {
  return useMutation({ mutationFn: (input) => requestPasswordReset(input.email, input.captchaToken) });
}

export function useCompleteRecoveryMutation(): UseMutationResult<void, Error, PasswordRecoveryInput> {
  return useMutation({ mutationFn: completePasswordRecovery });
}

async function runLogin(input: LoginInput): Promise<LoginResult> {
  return loginWithPassword(input.email, input.password, input.captchaToken, { ephemeral: input.ephemeral });
}
