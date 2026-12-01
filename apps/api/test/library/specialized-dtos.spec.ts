import fs from 'node:fs';
import path from 'node:path';
import { BadRequestException } from '@nestjs/common';
import { ZodValidationPipe } from '../../src/common/zod-validation.pipe';
import { CreateIsometricExerciseDto } from '../../src/modules/library/presentation/dto/create-isometric-exercise.dto';
import { CreateMobilityExerciseDto } from '../../src/modules/library/presentation/dto/create-mobility-exercise.dto';
import { CreatePlioExerciseDto } from '../../src/modules/library/presentation/dto/create-plio-exercise.dto';
import { CreateSportDto } from '../../src/modules/library/presentation/dto/create-sport.dto';
import { UpdateIsometricExerciseDto } from '../../src/modules/library/presentation/dto/update-isometric-exercise.dto';
import { UpdateMobilityExerciseDto } from '../../src/modules/library/presentation/dto/update-mobility-exercise.dto';
import { UpdatePlioExerciseDto } from '../../src/modules/library/presentation/dto/update-plio-exercise.dto';
import { UpdateSportDto } from '../../src/modules/library/presentation/dto/update-sport.dto';

function parseWithPipe<T>(dto: new () => T, payload: unknown): T {
  const pipe = new ZodValidationPipe();
  return pipe.transform(payload, { metatype: dto, type: 'body' }) as T;
}

describe('specialized library Zod DTOs', () => {
  it('validates CreateIsometricExerciseDto and UpdateIsometricExerciseDto', () => {
    expect(
      parseWithPipe(CreateIsometricExerciseDto, {
        isometricType: 'maxima',
        name: '  Wall Sit  ',
        youtubeUrl: 'https://youtube.com/watch?v=abc',
      }),
    ).toEqual({
      isometricType: 'maxima',
      name: 'Wall Sit',
      youtubeUrl: 'https://youtube.com/watch?v=abc',
    });
    expect(() => parseWithPipe(CreateIsometricExerciseDto, { name: '   ' })).toThrow(BadRequestException);
    expect(() => parseWithPipe(CreateIsometricExerciseDto, { isometricType: 'invalid', name: 'Wall Sit' })).toThrow(
      BadRequestException,
    );
    expect(() => parseWithPipe(CreateIsometricExerciseDto, { name: 'Wall Sit', youtubeUrl: 'not-a-url' })).toThrow(
      BadRequestException,
    );
    expect(parseWithPipe(UpdateIsometricExerciseDto, { equipment: null })).toEqual({ equipment: null });
    expect(() => parseWithPipe(UpdateIsometricExerciseDto, { isometricType: 'bad' })).toThrow(BadRequestException);
  });

  it('validates CreateMobilityExerciseDto and UpdateMobilityExerciseDto', () => {
    expect(parseWithPipe(CreateMobilityExerciseDto, { mobilityType: 'completo', name: 'Hip 90/90' })).toEqual({
      mobilityType: 'completo',
      name: 'Hip 90/90',
    });
    expect(() => parseWithPipe(CreateMobilityExerciseDto, { mobilityType: 'other', name: 'Hip 90/90' })).toThrow(
      BadRequestException,
    );
    expect(parseWithPipe(UpdateMobilityExerciseDto, { description: 'Slow' })).toEqual({ description: 'Slow' });
  });

  it('validates CreatePlioExerciseDto and UpdatePlioExerciseDto', () => {
    expect(parseWithPipe(CreatePlioExerciseDto, { name: 'Box Jump', plioType: 'explosivo' })).toEqual({
      name: 'Box Jump',
      plioType: 'explosivo',
    });
    expect(() => parseWithPipe(CreatePlioExerciseDto, { name: 'Box Jump', plioType: 'slow' })).toThrow(BadRequestException);
    expect(parseWithPipe(UpdatePlioExerciseDto, { notes: null })).toEqual({ notes: null });
  });

  it('validates CreateSportDto and UpdateSportDto', () => {
    expect(parseWithPipe(CreateSportDto, { icon: '⚽', name: 'Fútbol' })).toEqual({ icon: '⚽', name: 'Fútbol' });
    expect(() => parseWithPipe(CreateSportDto, { icon: '', name: 'Fútbol' })).toThrow(BadRequestException);
    expect(() => parseWithPipe(CreateSportDto, { icon: '12345678901', name: 'Fútbol' })).toThrow(BadRequestException);
    expect(parseWithPipe(UpdateSportDto, { name: 'Tenis' })).toEqual({ name: 'Tenis' });
  });

  it('contains zero class-validator or @nestjs/mapped-types imports in apps/api/src', () => {
    const files = walkTsFiles(path.resolve('src'));
    for (const filePath of files) {
      const source = fs.readFileSync(filePath, 'utf8');
      expect(source).not.toMatch(/class-validator/);
      expect(source).not.toMatch(/@nestjs\/mapped-types/);
    }
  });
});

function walkTsFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) return walkTsFiles(fullPath);
    return fullPath.endsWith('.ts') ? [fullPath] : [];
  });
}
