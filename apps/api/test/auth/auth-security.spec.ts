import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { TOKEN_VERIFIER } from '../../src/modules/auth/domain/token-verifier.token';
import type { TokenVerifierPort } from '../../src/modules/auth/domain/token-verifier.port';

describe('Auth security', () => {
  async function bootstrap(verifier: TokenVerifierPort) {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(TOKEN_VERIFIER)
      .useValue(verifier)
      .compile();

    const app = moduleRef.createNestApplication();
    await app.init();
    return app;
  }

  it('rejects /users/me without token', async () => {
    const app = await bootstrap({
      verify: async () => ({ email: 'x@x.com', roles: ['coach'], subject: 'user-1' }),
    });

    await request(app.getHttpServer()).get('/users/me').expect(401);

    await app.close();
  });

  it('returns 401 on /users/me when token verifier fails', async () => {
    const app = await bootstrap({
      verify: async () => {
        throw new UnauthorizedException('Invalid');
      },
    });

    await request(app.getHttpServer()).get('/users/me').set('Authorization', 'Bearer invalid-token').expect(401);

    await app.close();
  });

  it('allows /users/me without x-active-role header', async () => {
    const app = await bootstrap({
      verify: async () => ({ email: 'x@x.com', roles: ['coach', 'client'], subject: 'user-1' }),
    });

    await request(app.getHttpServer())
      .get('/users/me')
      .set('Authorization', 'Bearer valid-token')
      .expect(200)
      .expect(({ body }) => {
        expect(body).toEqual({
          email: 'x@x.com',
          roles: ['coach', 'client'],
        });
      });

    await app.close();
  });

  it('allows /users/me even when client sends a legacy x-active-role header', async () => {
    const app = await bootstrap({
      verify: async () => ({ email: 'x@x.com', roles: ['coach'], subject: 'user-1' }),
    });

    await request(app.getHttpServer())
      .get('/users/me')
      .set('Authorization', 'Bearer valid-token')
      .set('x-active-role', 'admin')
      .expect(200)
      .expect(({ body }) => {
        expect(body).toEqual({
          email: 'x@x.com',
          roles: ['coach'],
        });
      });

    await app.close();
  });

  it('returns 403 on role-protected endpoint when active role is not part of user roles', async () => {
    const app = await bootstrap({
      verify: async () => ({ email: 'x@x.com', roles: ['coach'], subject: 'user-1' }),
    });

    await request(app.getHttpServer())
      .get('/clients')
      .set('Authorization', 'Bearer valid-token')
      .set('x-active-role', 'admin')
      .expect(403);

    await app.close();
  });

  it('returns 401 on role-protected endpoint when x-active-role header is missing', async () => {
    const app = await bootstrap({
      verify: async () => ({ email: 'x@x.com', roles: ['coach'], subject: 'user-1' }),
    });

    await request(app.getHttpServer()).get('/clients').set('Authorization', 'Bearer valid-token').expect(401);

    await app.close();
  });
});
