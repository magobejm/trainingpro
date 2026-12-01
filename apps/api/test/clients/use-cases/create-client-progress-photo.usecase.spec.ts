import { BadRequestException } from '@nestjs/common';
import { CreateClientProgressPhotoUseCase } from '../../../src/modules/clients/application/use-cases/create-client-progress-photo.usecase';

const mockRepository = {
  createProgressPhoto: jest.fn(),
};

describe('CreateClientProgressPhotoUseCase', () => {
  let useCase: CreateClientProgressPhotoUseCase;
  const originalSupabaseUrl = process.env.SUPABASE_URL;

  beforeEach(() => {
    mockRepository.createProgressPhoto.mockReset();
    useCase = new CreateClientProgressPhotoUseCase(mockRepository as never);
    process.env.SUPABASE_URL = 'https://project.supabase.co';
  });

  afterAll(() => {
    if (originalSupabaseUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = originalSupabaseUrl;
  });

  it('should delegate to repository with context, clientId and external non-storage imageUrl', async () => {
    const context = { subject: 'coach-1', role: 'coach' } as never;
    const photo = { id: 'photo-1', clientId: 'client-123', imageUrl: 'http://img.url' };
    mockRepository.createProgressPhoto.mockResolvedValue(photo);

    const result = await useCase.execute(context, 'client-123', 'http://img.url');

    expect(mockRepository.createProgressPhoto).toHaveBeenCalledWith(context, 'client-123', 'http://img.url');
    expect(result).toBe(photo);
  });

  it('should forward pose and uploader when provided with own progress path', async () => {
    const context = { subject: 'client-1', activeRole: 'client' } as never;
    const meta = { pose: 'front' as const, uploadedBy: 'client' as const };
    mockRepository.createProgressPhoto.mockResolvedValue({ id: 'photo-2' });

    await useCase.execute(context, 'client-123', 'clients/progress/client-123/photo.jpg', meta);

    expect(mockRepository.createProgressPhoto).toHaveBeenCalledWith(
      context,
      'client-123',
      'clients/progress/client-123/photo.jpg',
      meta,
    );
  });

  it('allows matching-origin Supabase public URL under client progress prefix', async () => {
    const context = { subject: 'coach-1', role: 'coach' } as never;
    const url = 'https://project.supabase.co/storage/v1/object/public/bucket/clients/progress/client-123/photo.jpg';
    mockRepository.createProgressPhoto.mockResolvedValue({ id: 'photo-3' });

    await useCase.execute(context, 'client-123', url);

    expect(mockRepository.createProgressPhoto).toHaveBeenCalledWith(context, 'client-123', url);
  });

  it.each([
    'path',
    '',
    'clients/progress/other-client/photo.jpg',
    'clients/avatars/client-123/photo.jpg',
    'clients/progress/client-123/../other-client/photo.jpg',
    'library/images/coach-1/photo.jpg',
    'https://evil.supabase.co/storage/v1/object/public/bucket/clients/progress/client-123/photo.jpg',
    'https://project.supabase.co/storage/v1/object/public/bucket/clients/progress/other-client/photo.jpg',
  ])('rejects invalid or cross-tenant imageUrl %s', async (badUrl) => {
    const context = { subject: 'coach-1', role: 'coach' } as never;

    await expect(useCase.execute(context, 'client-123', badUrl)).rejects.toThrow(
      new BadRequestException('Invalid progress photo path'),
    );
    expect(mockRepository.createProgressPhoto).not.toHaveBeenCalled();
  });

  it('should propagate repository errors', async () => {
    const context = { subject: 'coach-1', role: 'coach' } as never;
    mockRepository.createProgressPhoto.mockRejectedValue(new Error('DB error'));

    await expect(useCase.execute(context, 'client-123', 'http://img.url')).rejects.toThrow('DB error');
  });
});
