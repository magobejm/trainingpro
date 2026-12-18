const initializeMock = jest.fn<Promise<boolean>, []>();
const readRecordsMock = jest.fn<Promise<{ records: Array<Record<string, unknown>> }>, [string, unknown]>();
const getGrantedPermissionsMock = jest.fn();
const requestPermissionMock = jest.fn();
const revokeAllPermissionsMock = jest.fn();

jest.mock(
  'react-native-health-connect',
  () => ({
    getGrantedPermissions: getGrantedPermissionsMock,
    initialize: initializeMock,
    readRecords: readRecordsMock,
    requestPermission: requestPermissionMock,
    revokeAllPermissions: revokeAllPermissionsMock,
  }),
  { virtual: true },
);

import { readHealthSnapshot, requestHealthAccess } from '../provider.android';

describe('provider.android readHealthSnapshot', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    initializeMock.mockResolvedValue(true);
  });

  it('queries all 8 record types and returns a complete HealthSnapshot', async () => {
    const fixtures: Record<string, Array<Record<string, unknown>>> = {
      ActiveCaloriesBurned: [{ energy: { inKilocalories: 340.4 } }, { energy: { inKilocalories: 110.2 } }],
      ExerciseSession: [
        {
          endTime: '2026-12-03T08:40:00.000Z',
          exerciseType: 56,
          metadata: { id: 'run-1' },
          startTime: '2026-12-03T08:00:00.000Z',
        },
      ],
      HeartRate: [{ samples: [{ beatsPerMinute: 120 }, { beatsPerMinute: 160 }] }],
      HeartRateVariabilityRmssd: [{ time: '2026-12-03T06:00:00Z', heartRateVariabilityMillis: 54.6 }],
      RestingHeartRate: [{ time: '2026-12-03T06:00:00Z', beatsPerMinute: 51.8 }],
      SleepSession: [{ startTime: '2026-12-03T00:00:00Z', endTime: '2026-12-03T07:30:00Z' }],
      Steps: [{ count: 4200 }, { count: 3800 }],
      Weight: [{ weight: { inKilograms: 74.5 } }],
    };

    readRecordsMock.mockImplementation(async (recordType) => ({
      records: fixtures[recordType] ?? [],
    }));

    const snapshot = await readHealthSnapshot();

    expect(readRecordsMock.mock.calls.map(([type]) => type)).toEqual([
      'Steps',
      'SleepSession',
      'Weight',
      'HeartRate',
      'RestingHeartRate',
      'HeartRateVariabilityRmssd',
      'ActiveCaloriesBurned',
      'ExerciseSession',
    ]);
    expect(snapshot).toEqual({
      activeKcal: 451,
      activities: [
        {
          durationS: 2400,
          externalId: 'run-1',
          sportType: 'running',
          startAt: '2026-12-03T08:00:00.000Z',
        },
      ],
      heartRate: { average: 140, max: 160 },
      hrvMs: 55,
      restingHr: 52,
      sleepHours: 7.5,
      steps: 8000,
      weightKg: 74.5,
    });
  });

  it('degrades gracefully when some record types reject due to partial permissions', async () => {
    readRecordsMock.mockImplementation(async (recordType) => {
      if (recordType === 'RestingHeartRate' || recordType === 'ExerciseSession') {
        throw new Error('SecurityException: permission denied');
      }
      if (recordType === 'Steps') return { records: [{ count: 5000 }] };
      if (recordType === 'ActiveCaloriesBurned') return { records: [{ energy: { inKilocalories: 215 } }] };
      return { records: [] };
    });

    const snapshot = await readHealthSnapshot();

    expect(snapshot).toEqual({
      activeKcal: 215,
      activities: [],
      heartRate: null,
      hrvMs: null,
      restingHr: null,
      sleepHours: null,
      steps: 5000,
      weightKg: null,
    });
  });

  it('returns null when Health Connect fails to initialize', async () => {
    initializeMock.mockResolvedValue(false);

    await expect(readHealthSnapshot()).resolves.toBeNull();
    expect(readRecordsMock).not.toHaveBeenCalled();
  });

  it('returns null when Health Connect initialize rejects with Service not available', async () => {
    initializeMock.mockRejectedValue(new Error('Service not available'));

    await expect(readHealthSnapshot()).resolves.toBeNull();
    expect(readRecordsMock).not.toHaveBeenCalled();
  });
});

describe('provider.android requestHealthAccess', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns false when Health Connect initialize rejects with Service not available', async () => {
    initializeMock.mockRejectedValue(new Error('Service not available'));

    await expect(requestHealthAccess()).resolves.toBe(false);
    expect(requestPermissionMock).not.toHaveBeenCalled();
  });
});
