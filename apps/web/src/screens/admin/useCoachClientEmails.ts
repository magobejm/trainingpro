import { useState } from 'react';
import { useCoachClientEmailsQuery, type CoachView } from '../../data/hooks/useCoachesQuery';

export function useCoachClientEmails() {
  const [pendingEmails, setPendingEmails] = useState<CoachView | null>(null);
  const query = useCoachClientEmailsQuery(pendingEmails?.coachMembershipId ?? null);
  return {
    clientEmails: query.data?.emails ?? [],
    clientEmailsError: query.error ?? null,
    clientEmailsIsError: query.isError,
    clientEmailsLoading: query.isLoading,
    onRetryClientEmails: () => {
      void query.refetch();
    },
    pendingEmails,
    setPendingEmails,
  };
}
