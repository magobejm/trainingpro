/* eslint-disable @typescript-eslint/no-explicit-any */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { FieldMode } from '@prisma/client';

const EXERCISE_IMAGES_DIR = resolve(__dirname, '../../../storage/exercises');

export function bundledExerciseMedia(id: string): { mediaType: string; mediaUrl: string } | Record<string, never> {
  if (!existsSync(resolve(EXERCISE_IMAGES_DIR, `${id}.webp`))) {
    return {};
  }
  return { mediaType: 'image', mediaUrl: `/assets/exercises/${id}.webp` };
}

export function bundledExerciseUrl(id: string): { mediaUrl: string } | Record<string, never> {
  const media = bundledExerciseMedia(id);
  return 'mediaUrl' in media ? { mediaUrl: media.mediaUrl } : {};
}

export function mapExercisesForSeed(exercises: any[]) {
  return {
    create: (exercises ?? []).map((e) => ({
      displayName: e.displayName,
      ...(e.exerciseLibraryId ? { exerciseLibraryId: e.exerciseLibraryId } : {}),
      sortOrder: e.sortOrder,
      fieldModes: {
        create: e.fieldModes.map((fm: any) => ({
          fieldKey: fm.fieldKey,
          mode: fm.mode as FieldMode,
        })),
      },
    })),
  };
}

export function mapCardioBlocksForSeed(cardioBlocks: any[]) {
  return {
    create: (cardioBlocks ?? []).map((c: any) => ({
      displayName: c.displayName,
      ...(c.cardioMethodLibraryId ? { cardioMethodLibraryId: c.cardioMethodLibraryId } : {}),
      sortOrder: c.sortOrder,
      workSeconds: c.workSeconds,
      restSeconds: c.restSeconds,
      fieldModes: {
        create: (c.fieldModes ?? []).map((fm: any) => ({
          fieldKey: fm.fieldKey,
          mode: fm.mode as FieldMode,
        })),
      },
    })),
  };
}

export function mapTimedBlocksForSeed(blocks: any[]) {
  return {
    create: (blocks ?? []).map((b: any) => ({
      displayName: b.displayName,
      ...(b.plioExerciseLibraryId ? { plioExerciseLibraryId: b.plioExerciseLibraryId } : {}),
      ...(b.mobilityExerciseLibraryId ? { mobilityExerciseLibraryId: b.mobilityExerciseLibraryId } : {}),
      ...(b.isometricExerciseLibraryId ? { isometricExerciseLibraryId: b.isometricExerciseLibraryId } : {}),
      sortOrder: b.sortOrder,
      workSeconds: b.workSeconds,
      restSeconds: b.restSeconds,
    })),
  };
}

export function mapDayForSeed(day: any) {
  return {
    title: day.title,
    dayIndex: day.dayIndex,
    exercises: mapExercisesForSeed(day.exercises as any[]),
    cardioBlocks: mapCardioBlocksForSeed(day.cardioBlocks as any[]),
    plioBlocks: mapTimedBlocksForSeed(day.plioBlocks as any[]),
    mobilityBlocks: mapTimedBlocksForSeed(day.mobilityBlocks as any[]),
    sportBlocks: {
      create: (day.sportBlocks ?? []).map((s: any) => ({
        displayName: s.displayName,
        ...(s.sportLibraryId ? { sportLibraryId: s.sportLibraryId } : {}),
        sortOrder: s.sortOrder,
        durationMinutes: s.durationMinutes,
      })),
    },
  };
}

export function readRequiredId(index: Map<string, string>, code: string): string {
  const id = index.get(code);
  if (id) {
    return id;
  }
  throw new Error(`Missing catalog seed for code: ${code}`);
}
