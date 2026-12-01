import { BadRequestException } from '@nestjs/common';
import { UpdateClientUseCase } from '../../../src/modules/clients/application/use-cases/update-client.usecase';

const mockRepository = {
  updateClient: jest.fn(),
};

describe('UpdateClientUseCase', () => {
  let useCase: UpdateClientUseCase;
  const originalSupabaseUrl = process.env.SUPABASE_URL;

  beforeEach(() => {
    mockRepository.updateClient.mockReset();
    useCase = new UpdateClientUseCase(mockRepository as never);
    process.env.SUPABASE_URL = 'https://project.supabase.co';
  });

  afterAll(() => {
    if (originalSupabaseUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = originalSupabaseUrl;
  });

  it('should delegate update to repository and return updated client', async () => {
    const context = { subject: 'coach-1', role: 'coach' } as never;
    const input = { firstName: 'Ana', weightKg: 65 };
    const updated = { id: 'client-123', firstName: 'Ana', weightKg: 65 };
    mockRepository.updateClient.mockResolvedValue(updated);

    const result = await useCase.execute(context, 'client-123', input as never);

    expect(mockRepository.updateClient).toHaveBeenCalledWith(context, 'client-123', input);
    expect(result).toBe(updated);
  });

  it.each([
    'clients/avatars/client-123/avatar.jpg',
    'https://project.supabase.co/storage/v1/object/public/bucket/clients/avatars/client-123/avatar.jpg',
    'https://cdn.example.com/avatars/avatar.png',
  ])('accepts valid avatarUrl %s', async (avatarUrl) => {
    const context = { subject: 'coach-1', role: 'coach' } as never;
    mockRepository.updateClient.mockResolvedValue({ id: 'client-123', avatarUrl });

    await useCase.execute(context, 'client-123', { avatarUrl });

    expect(mockRepository.updateClient).toHaveBeenCalledWith(context, 'client-123', { avatarUrl });
  });

  it.each([
    'clients/avatars/other-client/avatar.jpg',
    'clients/progress/client-123/photo.jpg',
    'clients/avatars/client-123/../other-client/avatar.jpg',
    'https://evil.supabase.co/storage/v1/object/public/bucket/clients/avatars/client-123/avatar.jpg',
    'https://project.supabase.co/storage/v1/object/public/bucket/clients/avatars/other-client/avatar.jpg',
  ])('rejects invalid or cross-tenant avatarUrl %s', async (avatarUrl) => {
    const context = { subject: 'coach-1', role: 'coach' } as never;

    await expect(useCase.execute(context, 'client-123', { avatarUrl })).rejects.toThrow(
      new BadRequestException('Invalid avatar URL'),
    );
    expect(mockRepository.updateClient).not.toHaveBeenCalled();
  });

  it('should propagate repository errors (e.g. client not found)', async () => {
    const context = { subject: 'coach-1', role: 'coach' } as never;
    mockRepository.updateClient.mockRejectedValue(new Error('Not found'));

    await expect(useCase.execute(context, 'client-999', {} as never)).rejects.toThrow('Not found');
  });
});
