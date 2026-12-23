import { describe, expect, it, vi } from 'vitest';

const invalidate = vi.fn();
const captured = vi.hoisted(() => ({ onSuccess: undefined as undefined | (() => void) }));

vi.mock('@tanstack/react-query', () => ({
  useQuery: vi.fn(),
  useQueryClient: () => ({ invalidateQueries: invalidate }),
}));
vi.mock('./use-api-auth', () => ({ useAuth: () => null }));
vi.mock('./useFeedbackMutation', () => ({
  useFeedbackMutation: (options: { onSuccess: () => void }) => {
    captured.onSuccess = options.onSuccess;
    return {};
  },
}));

import { useReviewIncidentMutation } from './useIncidents';

describe('incident mutations', () => {
  it('refreshes the home queues and menu badges after handling an incident', () => {
    useReviewIncidentMutation();
    captured.onSuccess?.();
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['coach', 'triage'] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['incidents'] });
  });
});
