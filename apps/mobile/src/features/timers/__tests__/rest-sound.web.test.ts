import { useClientPreferencesStore } from '../../../store/client-preferences.store';
import * as nativeSound from '../rest-sound';
import * as webSound from '../rest-sound.web';

jest.mock('react-native', () => ({
  Platform: { OS: 'web' },
}));

type FakeAudioRig = {
  AudioContext: new () => unknown;
  createOscillator: jest.Mock;
  resume: jest.Mock;
  setValueAtTime: jest.Mock;
  start: jest.Mock;
};

function createFakeAudioRig(): FakeAudioRig {
  const resume = jest.fn(async () => undefined);
  const setValueAtTime = jest.fn();
  const start = jest.fn();
  const createOscillator = jest.fn(() => ({
    connect: jest.fn(),
    frequency: { setValueAtTime },
    start,
    stop: jest.fn(),
    type: 'sine',
  }));
  const createGain = jest.fn(() => ({
    connect: jest.fn(),
    gain: { exponentialRampToValueAtTime: jest.fn(), setValueAtTime: jest.fn() },
  }));
  class FakeAudioContext {
    currentTime = 1.5;
    destination = {};
    state: AudioContextState = 'suspended';
    createGain = createGain;
    createOscillator = createOscillator;
    resume = resume;
  }
  return { AudioContext: FakeAudioContext, createOscillator, resume, setValueAtTime, start };
}

async function withoutJestWorkerId(run: () => Promise<void>): Promise<void> {
  const prev = process.env['JEST_WORKER_ID'];
  delete process.env['JEST_WORKER_ID'];
  try {
    await run();
  } finally {
    if (prev !== undefined) {
      process.env['JEST_WORKER_ID'] = prev;
    }
  }
}

describe('rest-sound web module parity and playback', () => {
  const originalWindow = (globalThis as { window?: unknown }).window;

  beforeEach(() => {
    jest.clearAllMocks();
    useClientPreferencesStore.setState({ restSound: 'bell', restSoundVolume: 0.7 });
  });

  afterEach(() => {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  });

  it('exports the exact same API surface as rest-sound.ts', () => {
    const expected = ['playCountdownTick', 'playRestEndSound', 'previewRestSound', 'unlockRestAudio'];
    expect(Object.keys(nativeSound).sort()).toEqual(expected);
    expect(Object.keys(webSound).sort()).toEqual(expected);
    for (const fnName of expected) {
      expect(typeof (nativeSound as Record<string, unknown>)[fnName]).toBe('function');
      expect(typeof (webSound as Record<string, unknown>)[fnName]).toBe('function');
    }
  });

  it('does not throw when window.AudioContext is absent', async () => {
    (globalThis as { window?: unknown }).window = {};
    await withoutJestWorkerId(async () => {
      expect(() => webSound.unlockRestAudio()).not.toThrow();
      await expect(webSound.previewRestSound('bell', 0.7, true)).resolves.toBeUndefined();
      await expect(webSound.playCountdownTick({ volume: 0.7 })).resolves.toBeUndefined();
    });
  });

  it('unlocks and synthesizes bell, system, countdown tick, and skips none', async () => {
    const rig = createFakeAudioRig();
    (globalThis as { window?: unknown }).window = { AudioContext: rig.AudioContext };

    await withoutJestWorkerId(async () => {
      webSound.unlockRestAudio();
      expect(rig.resume).toHaveBeenCalledTimes(1);

      await webSound.previewRestSound('bell', 0.7, true);
      expect(rig.createOscillator).toHaveBeenCalledTimes(2);
      expect(rig.setValueAtTime).toHaveBeenCalledWith(880, 1.51);
      expect(rig.setValueAtTime).toHaveBeenCalledWith(1760, 1.51);

      await webSound.previewRestSound('system', 0.7, true);
      expect(rig.createOscillator).toHaveBeenCalledTimes(4);
      expect(rig.setValueAtTime).toHaveBeenCalledWith(659.25, 1.51);
      expect(rig.setValueAtTime).toHaveBeenCalledWith(987.77, 1.63);

      await webSound.playCountdownTick({ volume: 0.7 });
      expect(rig.createOscillator).toHaveBeenCalledTimes(5);
      expect(rig.start).toHaveBeenCalledTimes(5);

      await webSound.previewRestSound('none', 0.7, true);
      expect(rig.createOscillator).toHaveBeenCalledTimes(5);
    });
  });
});
