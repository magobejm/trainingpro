import { CreatePlioExerciseDto } from './create-plio-exercise.dto';

export class UpdatePlioExerciseDto {
  static schema = CreatePlioExerciseDto.schema.partial();

  description?: null | string;
  equipment?: null | string;
  mediaType?: null | string;
  mediaUrl?: null | string;
  name?: string;
  notes?: null | string;
  plioType?: null | string;
  youtubeUrl?: null | string;
}
