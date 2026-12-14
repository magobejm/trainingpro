import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import {
  completePasswordRecovery,
  loginWithPassword,
  logout,
  requestPasswordReset,
  type PasswordRecoveryInput,
} from '../auth-service';

export type LoginInput = {
  captchaToken?: string;
  email: string;
  password: string;
};

export function useLoginMutation(): UseMutationResult<void, Error, LoginInput> {
  return useMutation({
    mutationFn: runLogin,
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

export function useLogout(): () => void {
  return () => {
    void logout().catch(() => undefined);
  };
}

async function runLogin(input: LoginInput): Promise<void> {
  await loginWithPassword(input.email, input.password, input.captchaToken);
}
