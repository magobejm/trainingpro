import { CreateMobilityExerciseDto } from './create-mobility-exercise.dto';

export class UpdateMobilityExerciseDto {
  static schema = CreateMobilityExerciseDto.schema.partial();

  description?: null | string;
  mediaType?: null | string;
  mediaUrl?: null | string;
  mobilityType?: null | string;
  name?: string;
  youtubeUrl?: null | string;
}
