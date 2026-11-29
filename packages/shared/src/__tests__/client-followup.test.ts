import { createClientFollowupSchema, followupDateSchema, followupLocalDay } from '../client-followup';

it('accepts a real calendar date and a short trimmed note', () => {
  const result = createClientFollowupSchema.parse({
    id: 'c3ccf8c4-f583-49d5-91f7-9244eff331fe',
    dueDate: '2026-12-04',
    note: ' Revisar la rutina ',
  });
  expect(result.note).toBe('Revisar la rutina');
});

it('uses the coach’s local calendar day around midnight', () => {
  const offset = jest.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(-120);
  try {
    expect(followupLocalDay(new Date('2026-12-03T23:30:00Z'))).toBe('2026-12-04');
  } finally {
    offset.mockRestore();
  }
});

it.each(['2026-02-30', '2026-13-01', '04/12/2026', '2026-12-04T00:00:00Z'])('rejects invalid date %s', (value) => {
  expect(followupDateSchema.safeParse(value).success).toBe(false);
});

it('requires a note and a stable request id', () => {
  expect(createClientFollowupSchema.safeParse({ dueDate: '2026-12-04', note: ' ' }).success).toBe(false);
  expect(createClientFollowupSchema.safeParse({ id: 'bad', dueDate: '2026-12-04', note: 'Revisar' }).success).toBe(false);
});
