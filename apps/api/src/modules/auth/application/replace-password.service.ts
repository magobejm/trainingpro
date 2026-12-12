import { BadRequestException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { validateNewPassword } from '@trainerpro/shared';
import type { AuthenticatedUser } from '../domain/authenticated-user';

@Injectable()
export class ReplacePasswordService {
  async replace(user: AuthenticatedUser, body: unknown): Promise<{ updated: true }> {
    const password = readPassword(body);
    const issue = validateNewPassword(password, password, { email: user.email });
    if (issue) {
      throw new BadRequestException(issue);
    }
    await this.writePassword(user.subject, password);
    return { updated: true };
  }

  private async writePassword(userId: string, password: string): Promise<void> {
    const current = await this.readUser(userId);
    const response = await this.callSupabase(userId, 'PUT', {
      app_metadata: { ...(current.app_metadata ?? {}), must_change_password: false },
      password,
    });
    if (!response.ok) {
      throw new InternalServerErrorException('Unable to update password');
    }
  }

  private async readUser(userId: string): Promise<{ app_metadata?: Record<string, unknown> }> {
    const response = await this.callSupabase(userId, 'GET');
    if (!response.ok) {
      throw new InternalServerErrorException('Unable to read auth user');
    }
    return (await response.json()) as { app_metadata?: Record<string, unknown> };
  }

  private callSupabase(userId: string, method: 'GET' | 'PUT', body?: unknown): Promise<Response> {
    return fetch(`${this.readSupabaseUrl()}/auth/v1/admin/users/${userId}`, {
      body: body === undefined ? undefined : JSON.stringify(body),
      headers: {
        apikey: this.readServiceRoleKey(),
        Authorization: `Bearer ${this.readServiceRoleKey()}`,
        'Content-Type': 'application/json',
      },
      method,
    });
  }

  private readServiceRoleKey(): string {
    const value = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!value) {
      throw new InternalServerErrorException('Missing SUPABASE_SERVICE_ROLE_KEY');
    }
    return value;
  }

  private readSupabaseUrl(): string {
    const value = process.env.SUPABASE_URL?.trim();
    if (!value) {
      throw new InternalServerErrorException('Missing SUPABASE_URL');
    }
    return value.replace(/\/+$/, '');
  }
}

function readPassword(body: unknown): string {
  const password = body && typeof body === 'object' && 'password' in body ? body.password : undefined;
  if (typeof password !== 'string' || password.length === 0) {
    throw new BadRequestException('password');
  }
  return password;
}
