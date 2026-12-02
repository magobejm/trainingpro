import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  invalidateQueries: vi.fn(),
  mutationOptions: null as null | {
    mutationFn: (input: unknown) => unknown;
    onError?: (error: unknown) => void;
    onSuccess?: () => void;
  },
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock('@tanstack/react-query', () => ({
  useMutation: (options: NonNullable<typeof mocks.mutationOptions>) => {
    mocks.mutationOptions = options;
    return { mutate: vi.fn(), mutateAsync: vi.fn() };
  },
  useQuery: vi.fn(),
  useQueryClient: () => ({ invalidateQueries: mocks.invalidateQueries }),
}));

vi.mock('@trainerpro/ui', () => ({
  useToast: () => ({
    error: mocks.toastError,
    success: mocks.toastSuccess,
  }),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock('../../store/auth.store', () => ({
  useAuthStore: (selector: (state: unknown) => unknown) => selector({ accessToken: 'token', activeRole: 'coach' }),
}));

import { useSendChatMessageMutation, useUploadPolicyMutation } from './useChat';

function SendProbe({ threadId }: { threadId: string }) {
  useSendChatMessageMutation(threadId);
  return null;
}

function UploadPolicyProbe() {
  useUploadPolicyMutation();
  return null;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.mutationOptions = null;
});

describe('useChat mutations', () => {
  it('invalidates messages without showing toast.success when sending a chat message succeeds', () => {
    renderToStaticMarkup(React.createElement(SendProbe, { threadId: 'thread-1' }));
    expect(mocks.mutationOptions).not.toBeNull();

    mocks.mutationOptions!.onSuccess?.();

    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    expect(mocks.toastError).not.toHaveBeenCalled();
    expect(mocks.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['chat-messages', 'coach', 'thread-1'],
    });
  });

  it('shows toast.error with common.mutationError when sending a chat message fails', () => {
    renderToStaticMarkup(React.createElement(SendProbe, { threadId: 'thread-1' }));
    expect(mocks.mutationOptions).not.toBeNull();

    mocks.mutationOptions!.onError?.(new Error('network error'));

    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    expect(mocks.toastError).toHaveBeenCalledWith('common.mutationError');
  });

  it('does not show toast.success and shows toast.error on upload policy failure', () => {
    renderToStaticMarkup(React.createElement(UploadPolicyProbe));
    expect(mocks.mutationOptions).not.toBeNull();
    expect(mocks.mutationOptions!.onSuccess).toBeUndefined();

    mocks.mutationOptions!.onError?.(new Error('upload policy failed'));

    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    expect(mocks.toastError).toHaveBeenCalledWith('common.mutationError');
  });
});
