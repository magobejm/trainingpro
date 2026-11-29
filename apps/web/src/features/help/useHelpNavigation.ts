import { useLocation, useNavigate } from 'react-router';
import { approveNextLeave, isUnsavedDirty, requestUnsavedLeave } from '../../layout/unsaved-leave';

export function useHelpNavigation(onNavigate?: () => void) {
  const navigate = useNavigate();
  const location = useLocation();
  return (path: string) =>
    requestUnsavedLeave(() => {
      if (`${location.pathname}${location.search}` !== path && isUnsavedDirty()) approveNextLeave();
      onNavigate?.();
      navigate(path);
    });
}
