import { Controller, Get, Post, Patch, Param, ParseUUIDPipe, Body, Query, UseGuards, Req } from '@nestjs/common';
import { Roles } from '../../../auth/presentation/decorators/roles.decorator';
import { AuthGuard } from '../../../auth/presentation/guards/auth.guard';
import { RolesGuard } from '../../../auth/presentation/guards/roles.guard';
import { readAuthContext } from '../../../../common/auth-context/read-auth-context';
import { HttpAuthRequest } from '../../../auth/presentation/http-auth-request';
import { LibraryCopyService } from '../../application/library-copy.service';
import { LibraryUnifiedService, UnifiedCategory, UnifiedExerciseDto } from '../../application/library-unified.service';
import { ListUnifiedExercisesQueryDto } from '../dto/list-unified-exercises-query.dto';

@Controller('library')
@UseGuards(AuthGuard, RolesGuard)
@Roles('coach')
export class LibraryUnifiedController {
  constructor(
    private readonly service: LibraryUnifiedService,
    private readonly copyService: LibraryCopyService,
  ) {}

  @Post('exercises/unified/:category/:id/copy')
  async copyUnifiedItem(
    @Param('category') category: UnifiedCategory,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Req() req: HttpAuthRequest,
  ) {
    return this.copyService.copyExercise(category, id, body, readAuthContext(req).subject);
  }

  @Get('catalogs')
  async listAllCatalogs() {
    return this.service.listAllCatalogs();
  }

  @Get('exercises/all')
  async listAllExercises(@Query() filters: ListUnifiedExercisesQueryDto, @Req() req: HttpAuthRequest) {
    const parsed = ListUnifiedExercisesQueryDto.schema.parse(filters);
    return this.service.listAllExercises(readAuthContext(req).subject, toFilterRecord(parsed));
  }

  @Post('exercises/unified')
  async createUnifiedItem(@Body() dto: UnifiedExerciseDto, @Req() req: HttpAuthRequest) {
    return this.service.createUnifiedItem(dto, readAuthContext(req).subject);
  }

  @Patch('exercises/unified/:id')
  async updateUnifiedItem(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UnifiedExerciseDto,
    @Req() req: HttpAuthRequest,
  ) {
    return this.service.updateUnifiedItem(id, dto, readAuthContext(req).subject);
  }

  @Post('seed-biomechanics')
  async seedBiomechanics() {
    return this.service.seedBiomechanics();
  }

  @Post('seed-mobility-library')
  async seedMobilityLibrary() {
    return this.service.seedMobilityLibrary();
  }

  @Post('seed-sports-library')
  async seedSportsLibrary() {
    return this.service.seedSportsLibrary();
  }
}

function toFilterRecord(query: { [key: string]: string | number | undefined }): Record<string, string> {
  return Object.fromEntries(
    Object.entries(query).flatMap(([key, value]) => (value === undefined ? [] : [[key, String(value)]])),
  );
}
