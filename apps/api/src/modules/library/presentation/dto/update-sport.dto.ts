import { CreateSportDto } from './create-sport.dto';

export class UpdateSportDto {
  static schema = CreateSportDto.schema.partial();

  description?: null | string;
  icon?: string;
  mediaUrl?: null | string;
  name?: string;
  youtubeUrl?: null | string;
}
