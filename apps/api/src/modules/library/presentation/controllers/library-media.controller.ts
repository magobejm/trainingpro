import { Controller, HttpCode, Post, Req, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { readAuthContext } from '../../../../common/auth-context/read-auth-context';
import { Roles } from '../../../auth/presentation/decorators/roles.decorator';
import { AuthGuard } from '../../../auth/presentation/guards/auth.guard';
import { RolesGuard } from '../../../auth/presentation/guards/roles.guard';
import type { HttpAuthRequest } from '../../../auth/presentation/http-auth-request';
import { UploadLibraryMediaImageUseCase } from '../../application/use-cases/upload-library-media-image.usecase';

@Controller('library/media-image')
@UseGuards(AuthGuard, RolesGuard)
@Roles('coach')
export class LibraryMediaController {
  constructor(private readonly uploadLibraryMediaImageUseCase: UploadLibraryMediaImageUseCase) {}

  @Post()
  @HttpCode(200)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 1_000_000, files: 1 } }))
  async uploadMediaImage(
    @Req() request: HttpAuthRequest,
    @UploadedFile()
    file?: {
      buffer: Buffer;
      mimetype: string;
      originalname: string;
      size: number;
    },
  ) {
    const auth = readAuthContext(request);
    if (!file) {
      return { imageUrl: null };
    }
    return this.uploadLibraryMediaImageUseCase.execute(auth, file);
  }
}
