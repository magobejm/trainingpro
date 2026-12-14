import type { ClientView } from '@trainerpro/shared';
import { clientNameHint, clientStatusDetail } from '../coach-client-card';

const c = (key: string, values?: Record<string, number | string>) =>
  values ? key + ':' + Object.values(values).join(',') : key;

function person(partial: Partial<ClientView>): ClientView {
  return {
    allergies: null,
    avatarUrl: '',
    birthDate: null,
    coachMembershipId: 'm',
    considerations: null,
    createdAt: '',
    email: 'ana@example.com',
    fcMax: null,
    fcRest: null,
    firstName: 'Ana',
    fitnessLevel: null,
    heightCm: null,
    hipCm: null,
    id: '1',
    injuries: null,
    lastName: 'QA',
    notes: null,
    objective: 'Fuerza',
    objectiveId: 'o',
    organizationId: 'org',
    phone: null,
    progressPhotos: [],
    secondaryObjectives: [],
    sex: null,
    updatedAt: '',
    waistCm: null,
    weightKg: null,
    trainingPlanId: null,
    ...partial,
  };
}

describe('coach client cards', () => {
  it('shows the same status reason the web card uses', () => {
    const detail = clientStatusDetail(
      person({
        status: {
          level: 'red',
          reasons: [
            { code: 'inactive', days: 4 },
            { code: 'adherence_low', adherencePercent: 20 },
          ],
        },
      }),
      c,
    );
    expect(detail).toBe('reasonInactive:4,0,0 · reasonAdherence:0,0,20');
  });

  it('distinguishes a shared name with the mailbox, not the full email', () => {
    const ana = person({ email: 'ana.larga.demasiado@example.com', id: '1' });
    const other = person({ email: 'ana.dos@example.com', id: '2' });
    expect(clientNameHint(ana, [ana, other])).toBe('ana.larga.demasi…');
    expect(clientNameHint(ana, [ana])).toBeUndefined();
  });
});
