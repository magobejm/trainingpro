import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { registerUnsavedGuard, consumeLeaveApproval } from '../../layout/unsaved-leave';
import { useHelpNavigation } from './useHelpNavigation';

const mocks = vi.hoisted(() => ({ navigate: vi.fn() }));
vi.mock('react-router', () => ({
  useNavigate: () => mocks.navigate,
  useLocation: () => ({ pathname: '/coach/planner/routine', search: '' }),
}));
beforeEach(() => {
  vi.clearAllMocks();
  consumeLeaveApproval();
});
afterEach(() => {
  registerUnsavedGuard(null);
  consumeLeaveApproval();
});

it('closes help without leaving or asking for confirmation on the current screen', () => {
  const close = vi.fn();
  const confirm = vi.fn();
  registerUnsavedGuard({ isDirty: () => true, confirmLeave: confirm });
  useHelpNavigation(close)('/coach/planner/routine');
  expect(close).toHaveBeenCalledOnce();
  expect(confirm).not.toHaveBeenCalled();
  expect(mocks.navigate).not.toHaveBeenCalled();
  expect(consumeLeaveApproval()).toBe(false);
});

it('keeps the guide and draft in place when leaving is cancelled', () => {
  const close = vi.fn();
  const confirm = vi.fn();
  registerUnsavedGuard({ isDirty: () => true, confirmLeave: confirm });
  useHelpNavigation(close)('/coach/help?topic=routines');
  expect(confirm).toHaveBeenCalledOnce();
  expect(close).not.toHaveBeenCalled();
  expect(mocks.navigate).not.toHaveBeenCalled();
  expect(consumeLeaveApproval()).toBe(false);
});

it('closes and navigates only after the person confirms leaving', () => {
  const close = vi.fn();
  let proceed = () => {};
  registerUnsavedGuard({
    isDirty: () => true,
    confirmLeave: (action) => {
      proceed = action;
    },
  });
  useHelpNavigation(close)('/coach/glossary?term=rir');
  proceed();
  expect(close).toHaveBeenCalledOnce();
  expect(mocks.navigate).toHaveBeenCalledWith('/coach/glossary?term=rir');
  expect(consumeLeaveApproval()).toBe(true);
});
