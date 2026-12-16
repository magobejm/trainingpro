import { ResetCoachPasswordUseCase } from '../../src/modules/coaches/application/reset-coach-password.usecase';

const repository = { findCoachEmail: jest.fn() };
const provisioner = { rotateCoachAuthPassword: jest.fn() };

let useCase: ResetCoachPasswordUseCase;

beforeEach(() => {
  repository.findCoachEmail.mockReset();
  provisioner.rotateCoachAuthPassword.mockReset();
  useCase = new ResetCoachPasswordUseCase(repository as never, provisioner as never);
});

it('rotates the coach password and returns the temporary password once', async () => {
  repository.findCoachEmail.mockResolvedValue('coach@example.com');
  provisioner.rotateCoachAuthPassword.mockResolvedValue({ temporaryPassword: 'Tp!once9', userId: 'user-1' });

  const result = await useCase.execute('admin-uid', 'membership-1');

  expect(repository.findCoachEmail).toHaveBeenCalledWith('admin-uid', 'membership-1');
  expect(provisioner.rotateCoachAuthPassword).toHaveBeenCalledWith('coach@example.com');
  expect(result).toEqual({ temporaryPassword: 'Tp!once9' });
});

it('does not rotate a password when the coach is not in the admin organization', async () => {
  repository.findCoachEmail.mockRejectedValue(new Error('Coach membership not found'));

  await expect(useCase.execute('admin-uid', 'missing')).rejects.toThrow('Coach membership not found');
  expect(provisioner.rotateCoachAuthPassword).not.toHaveBeenCalled();
});
