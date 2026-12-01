import { Inject, Injectable } from '@nestjs/common';
import type { AuthContext } from '../../../../common/auth-context/auth-context';
import { validateClientMediaPath } from '../../../files/domain/validate-client-media-path';
import type { ClientProgressPhoto, ProgressPhotoMeta } from '../../domain/client-progress-photo';
import { CLIENTS_REPOSITORY, type ClientsRepositoryPort } from '../../domain/clients-repository.port';

@Injectable()
export class CreateClientProgressPhotoUseCase {
  constructor(
    @Inject(CLIENTS_REPOSITORY)
    private readonly repository: ClientsRepositoryPort,
  ) {}

  async execute(
    context: AuthContext,
    clientId: string,
    imageUrl: string,
    meta?: ProgressPhotoMeta,
  ): Promise<ClientProgressPhoto> {
    const validatedImageUrl = validateClientMediaPath(imageUrl, {
      allowedPrefix: `clients/progress/${clientId}/`,
      errorMessage: 'Invalid progress photo path',
    });
    if (!meta) return this.repository.createProgressPhoto(context, clientId, validatedImageUrl);
    return this.repository.createProgressPhoto(context, clientId, validatedImageUrl, meta);
  }
}
