import { ListCoachClientEmailsUseCase } from '../../src/modules/coaches/application/list-coach-client-emails.usecase';

const repository = { listClientEmails: jest.fn() };

let useCase: ListCoachClientEmailsUseCase;

beforeEach(() => {
  repository.listClientEmails.mockReset();
  useCase = new ListCoachClientEmailsUseCase(repository as never);
});

it('returns only the email addresses of the coach clients', async () => {
  repository.listClientEmails.mockResolvedValue(['ada@example.com', 'bea@example.com']);

  await expect(useCase.execute('admin-uid', 'membership-1')).resolves.toEqual({
    emails: ['ada@example.com', 'bea@example.com'],
  });
  expect(repository.listClientEmails).toHaveBeenCalledWith('admin-uid', 'membership-1');
});

it('returns an empty list when the coach has no active clients', async () => {
  repository.listClientEmails.mockResolvedValue([]);

  await expect(useCase.execute('admin-uid', 'membership-1')).resolves.toEqual({ emails: [] });
});
