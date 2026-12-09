import { useQuery } from '@tanstack/react-query';
import { useAuth } from './use-api-auth';
import { createApiClient } from '../api-client';

export type ClientLibraryExercise = {
  coachInstructions: null | string;
  equipment: null | string;
  id: string;
  instructions: null | string;
  mediaType: null | string;
  mediaUrl: null | string;
  muscleGroups: Array<{ id: string; label: string }>;
  name: string;
  scope: string;
  youtubeUrl: null | string;
};

export type ClientLibraryCardio = {
  coachInstructions: null | string;
  description: null | string;
  equipment: null | string;
  id: string;
  mediaType: null | string;
  mediaUrl: null | string;
  methodType: null | string;
  name: string;
  scope: string;
  youtubeUrl: null | string;
};

export type ClientLibraryPlio = {
  coachInstructions: null | string;
  description: null | string;
  equipment: null | string;
  id: string;
  mediaType: null | string;
  mediaUrl: null | string;
  name: string;
  notes: null | string;
  plioType: null | string;
  scope: string;
  youtubeUrl: null | string;
};

export type ClientLibraryMobility = {
  coachInstructions: null | string;
  description: null | string;
  id: string;
  mediaType: null | string;
  mediaUrl: null | string;
  mobilityType: null | string;
  name: string;
  scope: string;
  youtubeUrl: null | string;
};

export type ClientLibraryIsometric = {
  coachInstructions: null | string;
  description: null | string;
  equipment: null | string;
  id: string;
  isometricType: null | string;
  mediaType: null | string;
  mediaUrl: null | string;
  name: string;
  notes: null | string;
  scope: string;
  youtubeUrl: null | string;
};

export type ClientLibrarySport = {
  coachInstructions: null | string;
  description: null | string;
  icon: string;
  id: string;
  mediaUrl: null | string;
  name: string;
  scope: string;
};

export type LibraryItem =
  | ClientLibraryCardio
  | ClientLibraryExercise
  | ClientLibraryIsometric
  | ClientLibraryMobility
  | ClientLibraryPlio
  | ClientLibrarySport;

export function useClientLibraryExercisesQuery(enabled = true) {
  const auth = useAuth();
  return useQuery({
    enabled: enabled && Boolean(auth),
    queryFn: () => fetchLibraryItems<ClientLibraryExercise>(auth, 'exercises'),
    queryKey: ['clients', 'me', 'library', 'exercises'],
  });
}

export function useClientLibraryCardioQuery(enabled = true) {
  const auth = useAuth();
  return useQuery({
    enabled: enabled && Boolean(auth),
    queryFn: () => fetchLibraryItems<ClientLibraryCardio>(auth, 'cardio-methods'),
    queryKey: ['clients', 'me', 'library', 'cardio'],
  });
}

export function useClientLibraryPlioQuery(enabled = true) {
  const auth = useAuth();
  return useQuery({
    enabled: enabled && Boolean(auth),
    queryFn: () => fetchLibraryItems<ClientLibraryPlio>(auth, 'plio-exercises'),
    queryKey: ['clients', 'me', 'library', 'plio'],
  });
}

export function useClientLibraryMobilityQuery(enabled = true) {
  const auth = useAuth();
  return useQuery({
    enabled: enabled && Boolean(auth),
    queryFn: () => fetchLibraryItems<ClientLibraryMobility>(auth, 'mobility-exercises'),
    queryKey: ['clients', 'me', 'library', 'mobility'],
  });
}

export function useClientLibraryIsometricQuery(enabled = true) {
  const auth = useAuth();
  return useQuery({
    enabled: enabled && Boolean(auth),
    queryFn: () => fetchLibraryItems<ClientLibraryIsometric>(auth, 'isometric-exercises'),
    queryKey: ['clients', 'me', 'library', 'isometric'],
  });
}

export function useClientLibrarySportsQuery(enabled = true) {
  const auth = useAuth();
  return useQuery({
    enabled: enabled && Boolean(auth),
    queryFn: () => fetchLibraryItems<ClientLibrarySport>(auth, 'sports'),
    queryKey: ['clients', 'me', 'library', 'sports'],
  });
}

async function fetchLibraryItems<T>(auth: ReturnType<typeof useAuth>, endpoint: string): Promise<T[]> {
  if (!auth) throw new Error('Missing authenticated context');
  return createApiClient(auth).get<T[]>(`/clients/me/library/${endpoint}`);
}
