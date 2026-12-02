import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { readAuthContext } from '../../../../common/auth-context/read-auth-context';
import { withNextCursor, type PageSlice } from '../../../../common/pagination/page-query';
import type { Client } from '../../domain/client';
import { Roles } from '../../../auth/presentation/decorators/roles.decorator';
import { AuthGuard } from '../../../auth/presentation/guards/auth.guard';
import { RolesGuard } from '../../../auth/presentation/guards/roles.guard';
import type { HttpAuthRequest } from '../../../auth/presentation/http-auth-request';
import { FILE_STORAGE, type FileStoragePort } from '../../../files/domain/file-storage.port';
import { PrivateMediaUrlSigner } from '../../../files/domain/private-media-url-signer';
import { toStoredFileUrls, type StoredFileUrls } from '../../../files/domain/resolve-stored-file-url';
import { ArchiveClientUseCase } from '../../application/use-cases/archive-client.usecase';
import { CreateClientProgressPhotoUseCase } from '../../application/use-cases/create-client-progress-photo.usecase';
import { CreateClientUseCase } from '../../application/use-cases/create-client.usecase';
import { DeleteClientProgressPhotoUseCase } from '../../application/use-cases/delete-client-progress-photo.usecase';
import { GetClientUseCase } from '../../application/use-cases/get-client.usecase';
import { GetClientManagementSectionsUseCase } from '../../application/use-cases/get-client-management-sections.usecase';
import { ListClientMeasurementsUseCase } from '../../application/use-cases/list-client-measurements.usecase';
import { ListClientProgressPhotosUseCase } from '../../application/use-cases/list-client-progress-photos.usecase';
import { ListClientsUseCase } from '../../application/use-cases/list-clients.usecase';
import { ListClientTimelineUseCase } from '../../application/use-cases/list-client-timeline.usecase';
import { ListClientWellnessUseCase } from '../../application/use-cases/list-client-wellness.usecase';
import { ListClientObjectivesUseCase } from '../../application/use-cases/list-client-objectives.usecase';
import { ResetClientPasswordUseCase } from '../../application/use-cases/reset-client-password.usecase';
import { RestoreClientUseCase } from '../../application/use-cases/restore-client.usecase';
import { SaveClientManagementSectionsUseCase } from '../../application/use-cases/save-client-management-sections.usecase';
import { SetClientProgressPhotoArchivedUseCase } from '../../application/use-cases/set-client-progress-photo-archived.usecase';
import { UpdateClientUseCase } from '../../application/use-cases/update-client.usecase';
import { UploadClientAvatarUseCase } from '../../application/use-cases/upload-client-avatar.usecase';
import { UploadClientProgressPhotoUseCase } from '../../application/use-cases/upload-client-progress-photo.usecase';
import { parseProgressPose } from '../../application/services/parse-progress-pose';
import { ClientTimelineQueryDto, timelineQuery } from '../dto/client-timeline-query.dto';
import { ClientWellnessQueryDto } from '../dto/client-calendar-query.dto';
import { ClientProgressPhotoIdParamDto } from '../dto/client-progress-photo-id-param.dto';
import { ClientIdParamDto } from '../dto/client-id-param.dto';
import { ListClientsQueryDto } from '../dto/list-clients-query.dto';
import { CreateClientProgressPhotoDto } from '../dto/create-client-progress-photo.dto';
import { CreateClientDto } from '../dto/create-client.dto';
import { UpdateClientProgressPhotoStatusDto } from '../dto/update-client-progress-photo-status.dto';
import { UpdateClientManagementSectionsDto } from '../dto/update-client-management-sections.dto';
import { UpdateClientDto } from '../dto/update-client.dto';
import { ClientOwnershipGuard } from '../guards/client-ownership.guard';
import {
  mapClientOutput,
  mapCreateDto,
  mapManagementSection,
  mapMeasurementOutput,
  mapProgressPhotoOutput,
  mapUpdateDto,
} from './clients.controller.mappers';

type UploadedAvatarFile = {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
};

@Controller('clients')
@UseGuards(AuthGuard, RolesGuard)
@Roles('coach')
export class ClientsController {
  constructor(
    private readonly archiveClientUseCase: ArchiveClientUseCase,
    private readonly createClientProgressPhotoUseCase: CreateClientProgressPhotoUseCase,
    private readonly createClientUseCase: CreateClientUseCase,
    private readonly deleteClientProgressPhotoUseCase: DeleteClientProgressPhotoUseCase,
    private readonly getClientUseCase: GetClientUseCase,
    private readonly getClientManagementSectionsUseCase: GetClientManagementSectionsUseCase,
    private readonly listClientMeasurementsUseCase: ListClientMeasurementsUseCase,
    private readonly listClientProgressPhotosUseCase: ListClientProgressPhotosUseCase,
    private readonly listClientsUseCase: ListClientsUseCase,
    private readonly listClientTimelineUseCase: ListClientTimelineUseCase,
    private readonly listClientWellnessUseCase: ListClientWellnessUseCase,
    private readonly listClientObjectivesUseCase: ListClientObjectivesUseCase,
    private readonly resetClientPasswordUseCase: ResetClientPasswordUseCase,
    private readonly restoreClientUseCase: RestoreClientUseCase,
    private readonly saveClientManagementSectionsUseCase: SaveClientManagementSectionsUseCase,
    private readonly setClientProgressPhotoArchivedUseCase: SetClientProgressPhotoArchivedUseCase,
    private readonly updateClientUseCase: UpdateClientUseCase,
    private readonly uploadClientAvatarUseCase: UploadClientAvatarUseCase,
    private readonly uploadClientProgressPhotoUseCase: UploadClientProgressPhotoUseCase,
    @Inject(FILE_STORAGE)
    private readonly storage: FileStoragePort,
    private readonly mediaUrls: PrivateMediaUrlSigner,
  ) {}

  private storedFiles(): StoredFileUrls {
    return toStoredFileUrls(this.storage, this.mediaUrls);
  }

  @Post()
  async create(@Body() body: CreateClientDto, @Req() request: HttpAuthRequest) {
    const auth = readAuthContext(request);
    const result = await this.createClientUseCase.execute(auth, mapCreateDto(body));
    return {
      client: mapClientOutput(result.client, this.storedFiles()),
      credentials: result.credentials,
    };
  }

  @Get()
  async list(@Query() query: ListClientsQueryDto, @Req() request: HttpAuthRequest) {
    const auth = readAuthContext(request);
    const parsed = ListClientsQueryDto.schema.parse(query);
    const page: PageSlice<Client> = parsed.limit
      ? await this.listClientsUseCase.executePage(auth, { ...parsed, limit: parsed.limit })
      : { items: await this.listClientsUseCase.execute(auth, parsed), nextCursor: undefined };
    return {
      ...withNextCursor({ items: page.items.map((client) => mapClientOutput(client, this.storedFiles())) }, page.nextCursor),
      ...(page.total !== undefined ? { total: page.total } : {}),
    };
  }

  @Get('archived')
  async listArchived(@Query() query: ListClientsQueryDto, @Req() request: HttpAuthRequest) {
    const auth = readAuthContext(request);
    const parsed = ListClientsQueryDto.schema.pick({ cursor: true, limit: true, search: true }).parse(query);
    const page = await this.listClientsUseCase.executeArchivedPage(auth, { ...parsed, limit: parsed.limit ?? 20 });
    return withNextCursor(
      {
        items: page.items.map((client) => ({
          ...mapClientOutput(client, this.storedFiles()),
          archivedAt: client.archivedAt.toISOString(),
        })),
      },
      page.nextCursor,
    );
  }

  @Get('catalog/objectives')
  async listObjectives() {
    const items = await this.listClientObjectivesUseCase.execute();
    return { items };
  }

  @Get(':clientId/timeline')
  @UseGuards(ClientOwnershipGuard)
  async timeline(
    @Param() params: ClientIdParamDto,
    @Query() query: ClientTimelineQueryDto,
    @Req() request: HttpAuthRequest,
  ) {
    const auth = readAuthContext(request);
    return this.listClientTimelineUseCase.execute(auth, params.clientId, timelineQuery(query));
  }

  @Get(':clientId')
  @UseGuards(ClientOwnershipGuard)
  async getOne(@Param() params: ClientIdParamDto, @Req() request: HttpAuthRequest) {
    const auth = readAuthContext(request);
    const client = await this.getClientUseCase.execute(auth, params.clientId);
    const objectiveOptions = await this.listClientObjectivesUseCase.execute();
    return {
      ...mapClientOutput(client, this.storedFiles()),
      objectiveOptions,
    };
  }

  @Get(':clientId/management-sections')
  @UseGuards(ClientOwnershipGuard)
  async getManagementSections(@Param() params: ClientIdParamDto, @Req() request: HttpAuthRequest) {
    const auth = readAuthContext(request);
    const items = await this.getClientManagementSectionsUseCase.execute(auth, params.clientId);
    return { items: items.map(mapManagementSection) };
  }

  @Get(':clientId/wellness')
  @UseGuards(ClientOwnershipGuard)
  async getWellness(
    @Param() params: ClientIdParamDto,
    @Query() query: ClientWellnessQueryDto,
    @Req() request: HttpAuthRequest,
  ) {
    const auth = readAuthContext(request);
    const { dateFrom, dateTo } = ClientWellnessQueryDto.schema.parse(query);
    return this.listClientWellnessUseCase.execute(auth, {
      clientId: params.clientId,
      dateFrom: new Date(dateFrom),
      dateTo: new Date(dateTo),
    });
  }

  @Patch(':clientId')
  @UseGuards(ClientOwnershipGuard)
  async update(@Param() params: ClientIdParamDto, @Body() body: UpdateClientDto, @Req() request: HttpAuthRequest) {
    const auth = readAuthContext(request);
    const updated = await this.updateClientUseCase.execute(auth, params.clientId, mapUpdateDto(body));
    return mapClientOutput(updated, this.storedFiles());
  }

  @Patch(':clientId/management-sections')
  @UseGuards(ClientOwnershipGuard)
  async updateManagementSections(
    @Param() params: ClientIdParamDto,
    @Body() body: UpdateClientManagementSectionsDto,
    @Req() request: HttpAuthRequest,
  ) {
    const auth = readAuthContext(request);
    const items = await this.saveClientManagementSectionsUseCase.execute(auth, params.clientId, body.items);
    return { items: items.map(mapManagementSection) };
  }

  @Get(':clientId/measurements')
  @UseGuards(ClientOwnershipGuard)
  async listMeasurements(@Param() params: ClientIdParamDto, @Req() request: HttpAuthRequest) {
    const items = await this.listClientMeasurementsUseCase.execute(readAuthContext(request), params.clientId);
    return { items: items.map(mapMeasurementOutput) };
  }

  @Get(':clientId/progress-photos')
  @UseGuards(ClientOwnershipGuard)
  async listProgressPhotos(@Param() params: ClientIdParamDto, @Req() request: HttpAuthRequest) {
    const auth = readAuthContext(request);
    const items = await this.listClientProgressPhotosUseCase.execute(auth, params.clientId);
    return { items: items.map((item) => mapProgressPhotoOutput(item, this.storedFiles())) };
  }

  @Post(':clientId/progress-photos')
  @UseGuards(ClientOwnershipGuard)
  async createProgressPhoto(
    @Param() params: ClientIdParamDto,
    @Body() body: CreateClientProgressPhotoDto,
    @Req() request: HttpAuthRequest,
  ) {
    const auth = readAuthContext(request);
    const created = await this.createClientProgressPhotoUseCase.execute(auth, params.clientId, body.imageUrl);
    return mapProgressPhotoOutput(created, this.storedFiles());
  }

  @Post(':clientId/progress-photos/upload')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @UseGuards(ClientOwnershipGuard)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 4_000_000, files: 1 } }))
  async uploadProgressPhoto(
    @Param() params: ClientIdParamDto,
    @UploadedFile() file: UploadedAvatarFile | undefined,
    @Body('pose') pose: unknown,
    @Req() request: HttpAuthRequest,
  ) {
    if (!file) {
      throw new BadRequestException('Missing progress photo file');
    }
    const auth = readAuthContext(request);
    const parsedPose = parseProgressPose(pose, false);
    const uploaded = await this.uploadClientProgressPhotoUseCase.execute(
      auth,
      params.clientId,
      file,
      parsedPose ? { pose: parsedPose, uploadedBy: 'coach' } : undefined,
    );
    return mapProgressPhotoOutput(uploaded, this.storedFiles());
  }

  @Patch(':clientId/progress-photos/:photoId')
  @UseGuards(ClientOwnershipGuard)
  async updateProgressPhotoStatus(
    @Param() params: ClientProgressPhotoIdParamDto,
    @Body() body: UpdateClientProgressPhotoStatusDto,
    @Req() request: HttpAuthRequest,
  ) {
    const auth = readAuthContext(request);
    const updated = await this.setClientProgressPhotoArchivedUseCase.execute(
      auth,
      params.clientId,
      params.photoId,
      body.archived,
    );
    return mapProgressPhotoOutput(updated, this.storedFiles());
  }

  @Delete(':clientId/progress-photos/:photoId')
  @UseGuards(ClientOwnershipGuard)
  async deleteProgressPhoto(@Param() params: ClientProgressPhotoIdParamDto, @Req() request: HttpAuthRequest) {
    const auth = readAuthContext(request);
    await this.deleteClientProgressPhotoUseCase.execute(auth, params.clientId, params.photoId);
    return { status: 'deleted' };
  }

  @Post(':clientId/avatar')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @UseGuards(ClientOwnershipGuard)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 2_000_000, files: 1 } }))
  async uploadAvatar(
    @Param() params: ClientIdParamDto,
    @UploadedFile() file: UploadedAvatarFile | undefined,
    @Req() request: HttpAuthRequest,
  ) {
    if (!file) {
      throw new BadRequestException('Missing avatar file');
    }
    const auth = readAuthContext(request);
    return this.uploadClientAvatarUseCase.execute(auth, params.clientId, file);
  }

  @Post(':clientId/reset-password')
  @UseGuards(ClientOwnershipGuard)
  async resetPassword(@Param() params: ClientIdParamDto, @Req() request: HttpAuthRequest) {
    const auth = readAuthContext(request);
    return this.resetClientPasswordUseCase.execute(auth, params.clientId);
  }

  @Delete(':clientId')
  @UseGuards(ClientOwnershipGuard)
  async archive(@Param() params: ClientIdParamDto, @Req() request: HttpAuthRequest) {
    const auth = readAuthContext(request);
    await this.archiveClientUseCase.execute(auth, params.clientId);
    return { status: 'archived' };
  }

  @Post(':clientId/restore')
  async restore(@Param() params: ClientIdParamDto, @Req() request: HttpAuthRequest) {
    const auth = readAuthContext(request);
    await this.restoreClientUseCase.execute(auth, params.clientId);
    return { status: 'restored' };
  }
}
