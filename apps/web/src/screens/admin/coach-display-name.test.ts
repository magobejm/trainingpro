import { describe, expect, it } from 'vitest';
import { coachDisplayName } from './coach-display-name';

describe('coachDisplayName', () => {
  it('turns the mailbox into a readable name', () => {
    expect(coachDisplayName('jose_manuel_gonzalez_benito@hotmail.com')).toBe('Jose Manuel Gonzalez Benito');
    expect(coachDisplayName('qa.coach.local@example.com')).toBe('Qa Coach Local');
    expect(coachDisplayName('coach1@example.com')).toBe('Coach1');
  });

  it('keeps the address when the mailbox is empty', () => {
    expect(coachDisplayName('@example.com')).toBe('@example.com');
  });
});
