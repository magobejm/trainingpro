import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { TOKEN_VERIFIER } from '../../src/modules/auth/domain/token-verifier.token';
import { CronSecretGuard } from '../../src/modules/maintenance/presentation/guards/cron-secret.guard';

describe('Cron security', () => {
  beforeEach(() => {
    process.env.CRON_SECRET = 'test-secret';
  });

  async function bootstrap() {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(TOKEN_VERIFIER)
      .useValue({
        verify: async () => ({ email: 'x@x.com', roles: ['coach'], subject: 'user-1' }),
      })
      .compile();

    const app = moduleRef.createNestApplication();
    await app.init();
    return app;
  }

  it('rejects dispatch endpoint without cron header', async () => {
    const app = await bootstrap();

    await request(app.getHttpServer()).post('/maintenance/dispatch').expect(401);

    await app.close();
  });

  it('rejects dispatch endpoint with wrong cron header', async () => {
    const app = await bootstrap();

    await request(app.getHttpServer()).post('/maintenance/dispatch').set('x-cron-secret', 'wrong').expect(403);

    await app.close();
  });
});

describe('CronSecretGuard unit', () => {
  const guard = new CronSecretGuard();
  const originalSecret = process.env.CRON_SECRET;

  afterEach(() => {
    if (originalSecret === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = originalSecret;
  });

  function ctx(header?: string) {
    return {
      switchToHttp: () => ({
        getRequest: () => ({ headers: header === undefined ? {} : { 'x-cron-secret': header } }),
      }),
    } as never;
  }

  it('rejects missing CRON_SECRET env, missing header, and invalid header, and allows valid secret', () => {
    delete process.env.CRON_SECRET;
    expect(() => guard.canActivate(ctx('test-secret'))).toThrow(UnauthorizedException);

    process.env.CRON_SECRET = 'top-secret';
    expect(() => guard.canActivate(ctx(undefined))).toThrow(UnauthorizedException);
    expect(() => guard.canActivate(ctx('wrong-secret'))).toThrow(ForbiddenException);
    expect(guard.canActivate(ctx('top-secret'))).toBe(true);
  });
});
