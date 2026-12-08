import type { BlockType } from '../../RoutinePlanner.types';
import { readFrontEnv } from '../../../../data/env';
import type {
  ExerciseLibraryItem,
  CardioMethodLibraryItem,
  IsometricExerciseLibraryItem,
  PlioExerciseLibraryItem,
  MobilityExerciseLibraryItem,
  SportLibraryItem,
} from '../../../../data/hooks/useLibraryQuery';
import type { LibraryItem } from './ExercisePickerModal.types';
import { normalizeSearch } from '../../../../utils/normalize-search';

function resolveApiBaseUrl(): string {
  const env = readFrontEnv();
  const url = env.EXPO_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:8080';
  return url.endsWith('/') ? url.slice(0, -1) : url;
}

export const API_BASE_URL = resolveApiBaseUrl();

const PLACEHOLDERS: Record<BlockType, string> = {
  strength: `${API_BASE_URL}/assets/placeholders/routine-placeholder.jpg`,
  cardio: `${API_BASE_URL}/assets/placeholders/cardio-bg.jpg`,
  isometric: `${API_BASE_URL}/assets/placeholders/isometric-placeholder.png`,
  plio: `${API_BASE_URL}/assets/placeholders/plio-placeholder.png`,
  mobility: `${API_BASE_URL}/assets/placeholders/warmup-placeholder.png`,
  sport: `${API_BASE_URL}/assets/placeholders/sports-placeholder.png`,
};

export function resolvePlaceholder(blockType: BlockType): string {
  return PLACEHOLDERS[blockType] ?? PLACEHOLDERS.strength;
}

export function getFullUrl(blockType: BlockType, url: string | null | undefined): string {
  const placeholder = resolvePlaceholder(blockType);
  if (!url || typeof url !== 'string' || url.trim() === '') return placeholder;
  if (url.startsWith('http') || url.startsWith('data:')) return url;
  const cleanPath = url.startsWith('/') ? url : `/${url}`;
  return `${API_BASE_URL}${cleanPath}`;
}

export function mapExercises(items: ExerciseLibraryItem[]): LibraryItem[] {
  return items.map((item) => ({
    id: item.id,
    name: item.name,
    description: item.instructions ?? null,
    notes: null,
    imageUrl: item.media?.url ?? null,
    youtubeUrl: item.youtubeUrl ?? null,
    muscleGroup: item.muscleGroup,
    equipment: item.equipment,
  }));
}

export function mapCardio(items: CardioMethodLibraryItem[]): LibraryItem[] {
  return items.map((item) => ({
    id: item.id,
    name: item.name,
    description: item.description ?? null,
    notes: null,
    imageUrl: item.media?.url ?? null,
    youtubeUrl: item.youtubeUrl ?? null,
    methodType: item.methodType,
    equipment: item.equipment,
  }));
}

export function mapIsometric(items: IsometricExerciseLibraryItem[]): LibraryItem[] {
  return items.map((item) => ({
    id: item.id,
    name: item.name,
    description: item.description ?? null,
    notes: item.notes ?? null,
    imageUrl: item.media?.url ?? null,
    youtubeUrl: item.youtubeUrl ?? null,
    methodType: item.isometricType ?? undefined,
  }));
}

export function mapPlio(items: PlioExerciseLibraryItem[]): LibraryItem[] {
  return items.map((item) => ({
    id: item.id,
    name: item.name,
    description: item.description ?? null,
    notes: item.notes ?? null,
    imageUrl: item.media?.url ?? null,
    youtubeUrl: item.youtubeUrl ?? null,
    methodType: item.plioType ?? undefined,
    equipment: item.equipment,
  }));
}

export function mapWarmup(items: MobilityExerciseLibraryItem[]): LibraryItem[] {
  return items.map((item) => ({
    id: item.id,
    name: item.name,
    description: item.description ?? null,
    notes: null,
    imageUrl: item.media?.url ?? null,
    youtubeUrl: item.youtubeUrl ?? null,
    methodType: item.mobilityType ?? undefined,
  }));
}

export function mapSports(items: SportLibraryItem[]): LibraryItem[] {
  return items.map((item) => ({
    id: item.id,
    name: item.name,
    description: item.description ?? null,
    notes: null,
    imageUrl: item.mediaUrl ?? null,
    youtubeUrl: item.youtubeUrl ?? null,
  }));
}

export function tokenizeNormalized(value: string): string[] {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

export function scoreExerciseMatch(name: string, queryWords: string[], queryPhrase: string, compactQuery: string): number {
  const nameWords = tokenizeNormalized(name);
  const namePhrase = nameWords.join(' ');
  const compactName = normalizeSearch(name);

  if (namePhrase === queryPhrase) return 0;
  if (namePhrase.startsWith(`${queryPhrase} `)) return 1;
  if (namePhrase.startsWith(queryPhrase) || compactName.startsWith(compactQuery)) return 2;
  if (` ${namePhrase} `.includes(` ${queryPhrase} `)) return 3;
  if (queryWords.every((qw) => nameWords.includes(qw))) return 4;
  if (queryWords.every((qw) => nameWords.some((nw) => nw.startsWith(qw)))) return 5;
  return 6;
}

export function rankByQuery(items: LibraryItem[], query: string): LibraryItem[] {
  const queryWords = tokenizeNormalized(query);
  if (queryWords.length === 0) return items;

  const queryPhrase = queryWords.join(' ');
  const compactQuery = normalizeSearch(query);

  return items
    .filter((item) => {
      const compactName = normalizeSearch(item.name);
      return queryWords.every((word) => compactName.includes(word));
    })
    .map((item) => ({
      item,
      score: scoreExerciseMatch(item.name, queryWords, queryPhrase, compactQuery),
      namePhrase: tokenizeNormalized(item.name).join(' '),
    }))
    .sort((a, b) => a.score - b.score || a.namePhrase.localeCompare(b.namePhrase))
    .map((entry) => entry.item);
}

export function filterByQuery(items: LibraryItem[], query: string): LibraryItem[] {
  return rankByQuery(items, query);
}
