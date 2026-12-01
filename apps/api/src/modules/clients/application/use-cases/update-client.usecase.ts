import { Inject, Injectable } from '@nestjs/common';
import type { AuthContext } from '../../../../common/auth-context/auth-context';
import { validateClientMediaPath } from '../../../files/domain/validate-client-media-path';
import type { Client } from '../../domain/client';
import type { ClientUpdateInput } from '../../domain/client-update.input';
import { CLIENTS_REPOSITORY, type ClientsRepositoryPort } from '../../domain/clients-repository.port';

@Injectable()
export class UpdateClientUseCase {
  constructor(
    @Inject(CLIENTS_REPOSITORY)
    private readonly repository: ClientsRepositoryPort,
  ) {}

  async execute(context: AuthContext, clientId: string, input: ClientUpdateInput): Promise<Client> {
    const validatedInput =
      input.avatarUrl != null && input.avatarUrl !== ''
        ? {
            ...input,
            avatarUrl: validateClientMediaPath(input.avatarUrl, {
              allowedPrefix: `clients/avatars/${clientId}/`,
              errorMessage: 'Invalid avatar URL',
            }),
          }
        : input;
    return this.repository.updateClient(context, clientId, validatedInput);
  }
}
