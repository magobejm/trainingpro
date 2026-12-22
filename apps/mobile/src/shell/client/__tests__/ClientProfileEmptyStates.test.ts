import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ClientMe } from '../../../data/hooks/useClientMeQuery';
import { MeasuresGrid } from '../../../screens/client/ClientMeasuresGrid';
import { MeasuresPhotos } from '../../../screens/client/ClientMeasuresPhotos';
import { ProfilePanel } from '../ClientShellPanels';

const ES_STRINGS: Record<string, string> = {
  'client.measures.fields.fcMax': 'FC máx.',
  'client.measures.fields.fcRest': 'FC reposo',
  'client.measures.fields.height': 'Altura',
  'client.measures.fields.hip': 'Cadera',
  'client.measures.fields.sex': 'Sexo',
  'client.measures.fields.waist': 'Cintura',
  'client.measures.fields.weight': 'Peso',
  'client.measures.photos.empty': 'Aún no hay fotos',
  'client.measures.photos.pose.back': 'Espalda',
  'client.measures.photos.pose.front': 'Frente',
  'client.measures.photos.pose.other': 'Otras',
  'client.measures.photos.pose.side': 'Perfil',
  'client.measures.photos.title': 'Fotos de progreso',
  'mobile.client.profile.active': 'Cliente Activo',
  'mobile.client.profile.addHeight': 'Añadir altura',
  'mobile.client.profile.allergies': 'Alergias',
  'mobile.client.profile.considerations': 'Consideraciones',
  'mobile.client.profile.edit': 'Editar',
  'mobile.client.profile.email': 'Email',
  'mobile.client.profile.firstName': 'Nombre',
  'mobile.client.profile.height': 'Altura',
  'mobile.client.profile.heightMissing': 'Sin altura registrada',
  'mobile.client.profile.hip': 'Cadera',
  'mobile.client.profile.injuries': 'Lesiones',
  'mobile.client.profile.lastName': 'Apellidos',
  'mobile.client.profile.objective': 'Objetivo',
  'mobile.client.profile.phone': 'Teléfono',
  'mobile.client.profile.photo': 'Foto de perfil',
  'mobile.client.profile.photos': 'Fotos de progreso',
  'mobile.client.profile.photosEmpty': 'Aún no hay fotos',
  'mobile.client.profile.uploadFirstPhoto': 'Subir primera foto',
  'mobile.client.profile.waist': 'Cintura',
  'mobile.client.profile.weight': 'Peso',
  'mobile.shell.logout': 'Cerrar sesión',
};

let mockClient: ClientMe;
const mockImages: string[] = [];

jest.mock('react-native', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  const el =
    (tag: string) =>
    ({ children, testID }: { children?: React.ReactNode; testID?: string }) =>
      react.createElement(tag, { 'data-testid': testID }, children);
  return {
    ActivityIndicator: () => null,
    Platform: { OS: 'ios' },
    Pressable: el('button'),
    ScrollView: el('div'),
    StyleSheet: { create: (s: unknown) => s },
    Text: el('span'),
    TextInput: () => null,
    View: el('div'),
  };
});

jest.mock('expo-image', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  return {
    Image: ({ source }: { source?: { uri?: string } }) => {
      if (source?.uri) mockImages.push(source.uri);
      return react.createElement('img', { src: source?.uri });
    },
  };
});

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => ES_STRINGS[key] ?? key }),
}));

jest.mock('../../../i18n', () => ({}));
jest.mock('../../../data/hooks/useAuthMutations', () => ({ useLogout: () => jest.fn() }));
jest.mock('../../../data/hooks/useClientMeQuery', () => ({
  useClientMeQuery: () => ({ data: mockClient, isLoading: false, refetch: jest.fn() }),
}));
jest.mock('../../../screens/client/MealPhotoButton', () => ({ pickMealPhoto: jest.fn() }));
jest.mock('../../../screens/client/use-client-progress', () => ({
  useRecordMeasurementMutation: () => ({ mutateAsync: jest.fn() }),
}));
jest.mock('../../../store/client-preferences.store', () => ({
  useUnitPreferences: () => ({ weightUnit: 'kg' }),
}));
jest.mock('../../../theme/theme', () => ({
  useMobileTheme: () => ({ theme: { accent: '#2563eb', accentText: '#1d4ed8', orange: '#f97316', red: '#dc2626' } }),
  useThemedStyles: (factory: (t: Record<string, unknown>) => unknown) => factory({}),
}));
jest.mock('../../../theme/primitives', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  return {
    InfoButton: ({ label }: { label: string }) => react.createElement('button', null, label),
    StatSquare: ({ label, value }: { label: string; value: number | null }) =>
      react.createElement('div', null, `${label}:${value ?? '–'}`),
  };
});
jest.mock('../client-shell.primitives', () => ({
  AvatarImage: () => null,
  OverlayBackHeader: () => null,
}));
jest.mock('../ClientProfileNoteSheet', () => ({ ClientProfileNoteSheet: () => null }));
jest.mock('../client-shell.styles', () => ({ useClientShellStyles: () => ({}) }));
jest.mock('../use-client-profile', () => ({
  useUpdateOwnProfileMutation: () => ({ mutateAsync: jest.fn() }),
  useUploadOwnAvatarMutation: () => ({ isPending: false, mutateAsync: jest.fn() }),
}));

beforeEach(() => {
  mockImages.length = 0;
  mockClient = {
    allergies: null,
    avatarUrl: null,
    birthDate: null,
    considerations: null,
    email: 'ana@example.com',
    fcMax: null,
    fcRest: null,
    firstName: 'Ana',
    fitnessLevel: null,
    heightCm: null,
    hipCm: null,
    id: 'c1',
    injuries: null,
    lastName: 'QA',
    notes: null,
    objective: 'Fuerza',
    objectiveId: 'o1',
    phone: null,
    progressPhotos: [
      {
        archived: false,
        clientId: 'c1',
        createdAt: '2026-10-01T00:00:00.000Z',
        id: 'p1',
        imagePath: 'clients/progress/c1/sample-1.png',
        imageUrl: 'https://storage.example.com/sample-1.png?token=abc',
        pose: 'front',
        updatedAt: '2026-10-01T00:00:00.000Z',
      },
    ],
    secondaryObjectives: [],
    sex: null,
    trainingPlanId: null,
    waistCm: null,
    weightKg: 70,
  };
});

describe('client profile empty states (#289)', () => {
  it('shows clear empty height and photo states in ProfilePanel without filler images', () => {
    const html = renderToStaticMarkup(React.createElement(ProfilePanel, { onClose: jest.fn(), onOpenMeasures: jest.fn() }));
    expect(html).toContain('data-testid="profile-height-empty"');
    expect(html).toContain('Sin altura registrada');
    expect(html).toContain('Añadir altura');
    expect(html).toContain('data-testid="profile-photos-empty"');
    expect(html).toContain('Aún no hay fotos');
    expect(html).toContain('Subir primera foto');
    expect(mockImages).toHaveLength(0);
  });

  it('shows explicit height empty state and photo upload CTA in measures views', () => {
    const gridHtml = renderToStaticMarkup(React.createElement(MeasuresGrid, { client: mockClient, onAddHeight: jest.fn() }));
    expect(gridHtml).toContain('data-testid="measures-height-empty"');
    expect(gridHtml).toContain('Sin altura registrada');
    expect(gridHtml).toContain('Añadir altura');

    const photosHtml = renderToStaticMarkup(React.createElement(MeasuresPhotos, { onUpload: jest.fn(), photos: [] }));
    expect(photosHtml).toContain('data-testid="measures-photos-empty"');
    expect(photosHtml).toContain('Aún no hay fotos');
    expect(photosHtml).toContain('Subir primera foto');
  });
});
