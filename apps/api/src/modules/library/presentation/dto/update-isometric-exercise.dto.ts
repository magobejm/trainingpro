import { CreateIsometricExerciseDto } from './create-isometric-exercise.dto';

export class UpdateIsometricExerciseDto {
  static schema = CreateIsometricExerciseDto.schema.partial();

  description?: null | string;
  equipment?: null | string;
  isometricType?: null | string;
  mediaType?: null | string;
  mediaUrl?: null | string;
  name?: string;
  notes?: null | string;
  youtubeUrl?: null | string;
}
