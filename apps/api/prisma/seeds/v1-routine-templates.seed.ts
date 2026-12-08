import { TemplateKind } from '@prisma/client';

export const ROUTINE_TEMPLATES_V1 = [
  {
    id: '00000072-0001-0000-0000-000000000001',
    name: 'Sample Routine: Full Body',
    kind: TemplateKind.ROUTINE,
    days: [
      {
        title: 'Day 1: Upper Focus',
        dayIndex: 1,
        exercises: [
          {
            displayName: 'Flexiones de brazos',
            exerciseLibraryId: 'ca93ff6d-927b-496b-9097-bfacccdc2b6a',
            sortOrder: 0,
            fieldModes: [{ fieldKey: 'reps', mode: 'COACH_INPUT' }],
          },
        ],
        cardioBlocks: [
          {
            cardioMethodLibraryId: '27204d4f-5264-4b6c-bc2e-b8a790376667',
            displayName: 'Cinta de correr',
            sortOrder: 1,
            methodType: 'constant',
            roundsPlanned: 1,
            workSeconds: 600,
            restSeconds: 0,
          },
        ],
        plioBlocks: [
          {
            displayName: 'Approach Box Jump',
            plioExerciseLibraryId: 'c30b1f8d-b91d-4fbd-9ba5-e01b104771bc',
            sortOrder: 2,
            roundsPlanned: 3,
            workSeconds: 30,
            restSeconds: 60,
          },
        ],
        mobilityBlocks: [
          {
            displayName: "World's greatest stretch",
            mobilityExerciseLibraryId: 'b2c3d4e5-0002-4000-8000-000000000009',
            sortOrder: 0,
            roundsPlanned: 1,
            workSeconds: 300,
            restSeconds: 0,
          },
        ],
        sportBlocks: [
          {
            displayName: 'Baloncesto',
            durationMinutes: 20,
            sortOrder: 3,
            sportLibraryId: 'c3d4e5f6-0003-4000-8000-000000000002',
          },
        ],
      },
      {
        title: 'Day 2: Lower Focus',
        dayIndex: 2,
        exercises: [
          {
            displayName: 'Sentadilla Goblet',
            exerciseLibraryId: 'f466f9fe-0bb6-4e85-b88a-f6b23d32ed90',
            sortOrder: 0,
            fieldModes: [{ fieldKey: 'reps', mode: 'COACH_INPUT' }],
          },
          {
            displayName: 'Peso muerto rumano',
            exerciseLibraryId: '8376c8ce-1c0f-46fd-ac26-889766a17f39',
            sortOrder: 1,
            fieldModes: [{ fieldKey: 'reps', mode: 'COACH_INPUT' }],
          },
        ],
        cardioBlocks: [
          {
            cardioMethodLibraryId: '2f450bdd-6271-464f-8ceb-cb8f0d04fcc6',
            displayName: 'Bicicleta estática',
            sortOrder: 2,
            methodType: 'constant',
            roundsPlanned: 4,
            workSeconds: 120,
            restSeconds: 60,
          },
        ],
        plioBlocks: [],
        mobilityBlocks: [
          {
            displayName: 'Rotaciones de cadera',
            mobilityExerciseLibraryId: 'b2c3d4e5-0002-4000-8000-000000000004',
            sortOrder: 0,
            roundsPlanned: 1,
            workSeconds: 420,
            restSeconds: 0,
          },
        ],
        sportBlocks: [],
      },
    ],
  },
  {
    id: '00000072-0002-0000-0000-000000000002',
    name: 'Sample Routine: Active Recovery',
    kind: TemplateKind.ROUTINE,
    days: [
      {
        title: 'Recovery Day',
        dayIndex: 1,
        exercises: [],
        cardioBlocks: [],
        plioBlocks: [],
        mobilityBlocks: [
          {
            displayName: 'Foam roller (columna / cadera)',
            mobilityExerciseLibraryId: 'b2c3d4e5-0002-4000-8000-000000000014',
            sortOrder: 0,
            roundsPlanned: 1,
            workSeconds: 1200,
            restSeconds: 0,
          },
        ],
        sportBlocks: [
          {
            displayName: 'Natación',
            durationMinutes: 30,
            sortOrder: 1,
            sportLibraryId: 'c3d4e5f6-0003-4000-8000-000000000004',
          },
        ],
      },
    ],
  },
];
