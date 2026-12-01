import { Controller, Get, Optional, ServiceUnavailableException } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { PrismaService } from '../../../common/prisma/prisma.service';

@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(@Optional() private readonly prisma?: PrismaService) {}

  @Get()
  getHealth(): { status: string; capabilities: { routineHandoffPreview: boolean; routineVersions: boolean } } {
    return { status: 'ok', capabilities: { routineHandoffPreview: true, routineVersions: true } };
  }

  @Get('ready')
  async getReady(): Promise<{ status: string }> {
    if (!this.prisma) {
      throw new ServiceUnavailableException('Database unavailable');
    }
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'ready' };
    } catch {
      throw new ServiceUnavailableException('Database unavailable');
    }
  }
}
