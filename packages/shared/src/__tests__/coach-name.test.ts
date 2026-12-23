import { buildCreateCoachPayload, coachDisplayName, coachName } from '../coach-name';

describe('coachName', () => {
  it('uses the stored first and last name', () => {
    expect(coachName({ email: 'a@b.co', firstName: 'Ana', lastName: 'Ruiz' })).toBe('Ana Ruiz');
    expect(coachName({ email: 'a@b.co', firstName: 'Ana', lastName: null })).toBe('Ana');
  });

  it('falls back to the name read from the email', () => {
    expect(coachName({ email: 'qa.coach@example.com', firstName: null, lastName: null })).toBe('Qa Coach');
    expect(coachName({ email: 'qa.coach@example.com', firstName: '  ' })).toBe('Qa Coach');
    expect(coachDisplayName('@example.com')).toBe('@example.com');
  });
});

describe('buildCreateCoachPayload', () => {
  it('trims the values and omits an empty last name', () => {
    expect(buildCreateCoachPayload({ email: ' a@b.co ', firstName: ' Ana ', lastName: '  ' })).toEqual({
      email: 'a@b.co',
      firstName: 'Ana',
    });
    expect(buildCreateCoachPayload({ email: 'a@b.co', firstName: 'Ana', lastName: ' Ruiz ' })).toEqual({
      email: 'a@b.co',
      firstName: 'Ana',
      lastName: 'Ruiz',
    });
  });

  it('requires first name and email', () => {
    expect(buildCreateCoachPayload({ email: 'a@b.co', firstName: ' ', lastName: 'Ruiz' })).toBeNull();
    expect(buildCreateCoachPayload({ email: '', firstName: 'Ana', lastName: '' })).toBeNull();
  });
});
