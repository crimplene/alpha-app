import { beforeEach, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadFlashcardProgress, recordFlashcardProgress } from '../flashcardProgress';
import { createRecognitionProgress } from '../recognitionProgress';
import { recognitionProgressKey } from '../recognitionProgressMigration';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
const key = 'recognition-progress-v2';
const identity = { languageId: 'sanskrit', learningSetId: 'sanskrit-devanagari', templateId: 'alphabet:a' };
const now = new Date('2026-12-30T12:00:00Z');

beforeEach(async () => {
  jest.restoreAllMocks();
  await AsyncStorage.clear();
});

it('starts empty without reading or changing legacy progress, then persists an identity-keyed answer', async () => {
  const legacy = ' {"अ":{"attempts":9,"successes":8}} ';
  await AsyncStorage.setItem('flashcard-character-stats', legacy);
  const read = jest.spyOn(AsyncStorage, 'getItem');
  expect(await loadFlashcardProgress()).toEqual({});
  expect(read).not.toHaveBeenCalledWith('flashcard-character-stats');
  await recordFlashcardProgress(identity, true, now);
  const saved = JSON.parse((await AsyncStorage.getItem(key))!);
  expect(saved).toMatchObject({ format: 'alphappa-recognition-progress', version: 2,
    records: { [recognitionProgressKey(identity)]: { identity, stats: { attempts: 1, successes: 1 } } },
  });
  expect(await AsyncStorage.getItem('flashcard-character-stats')).toBe(legacy);
});

it('rejects an unsupported new store instead of resetting or overwriting it', async () => {
  const raw = JSON.stringify({ format: 'alphappa-recognition-progress', version: 999, records: {} });
  await AsyncStorage.setItem(key, raw);
  await expect(loadFlashcardProgress()).rejects.toThrow();
  expect(await AsyncStorage.getItem(key)).toBe(raw);
});

// Fresh coordinators model a process restart while retaining the same storage adapter.
it('reloads saved counts and scheduling after restart without importing later legacy changes', async () => {
  const first = createRecognitionProgress(AsyncStorage);
  await first.record(identity, false, now);
  await AsyncStorage.setItem('flashcard-character-stats', '{"अ":{"attempts":100,"successes":99}}');
  const restarted = createRecognitionProgress(AsyncStorage);
  expect(await restarted.load()).toMatchObject({ [recognitionProgressKey(identity)]: {
    attempts: 1, successes: 0, reviewLevel: 0, consecutiveCorrect: 0,
    dueAt: '2026-12-30T12:10:00.000Z', lastReviewedAt: now.toISOString(),
  } });
  await restarted.record(identity, true, now);
  expect((await createRecognitionProgress(AsyncStorage).load())[recognitionProgressKey(identity)])
    .toMatchObject({ attempts: 2, successes: 1, reviewLevel: 1, dueAt: '2026-12-31T12:00:00.000Z' });
});

it('keeps language, set and variant identities independent through concurrent answers and restart', async () => {
  const progress = createRecognitionProgress(AsyncStorage);
  const identities = [identity, { ...identity, languageId: 'pali' },
    { ...identity, learningSetId: 'other-set' }, { ...identity, templateId: 'variant' }];
  await Promise.all(identities.map((target, index) => progress.record(target, index === 0, now)));
  const reloaded = await createRecognitionProgress(AsyncStorage).load();
  expect(Object.keys(reloaded)).toHaveLength(4);
  identities.forEach((target, index) => expect(reloaded[recognitionProgressKey(target)])
    .toMatchObject({ attempts: 1, successes: Number(index === 0) }));
});

it.each(['write', 'read-back', 'write-committed-but-rejected'] as const)(
  'retains queued attempts and retries without duplication after %s failure', async (failure) => {
      const progress = createRecognitionProgress(AsyncStorage);
    const originalSet = jest.mocked(AsyncStorage.setItem).getMockImplementation()!;
    const originalGet = jest.mocked(AsyncStorage.getItem).getMockImplementation()!;
    if (failure === 'write') jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('Write failed'));
    if (failure === 'read-back') {
      jest.spyOn(AsyncStorage, 'getItem').mockImplementationOnce(originalGet)
        .mockRejectedValueOnce(new Error('Read-back failed'));
    }
    if (failure === 'write-committed-but-rejected') {
      jest.spyOn(AsyncStorage, 'setItem').mockImplementationOnce(async (storageKey, raw) => {
        await originalSet(storageKey, raw);
        throw new Error('Acknowledgement lost');
      });
    }
    await expect(progress.record(identity, true, now)).rejects.toThrow();
    const second = { ...identity, templateId: 'alphabet:ā' };
    await progress.record(second, false, now);
    const stats = await createRecognitionProgress(AsyncStorage).load();
    expect(stats[recognitionProgressKey(identity)]).toMatchObject({ attempts: 1, successes: 1 });
    expect(stats[recognitionProgressKey(second)]).toMatchObject({ attempts: 1, successes: 0 });
  },
);

it('does not publish empty progress or overwrite the store after a failed read', async () => {
  const progress = createRecognitionProgress(AsyncStorage);
  await progress.record(identity, true, now);
  const raw = await AsyncStorage.getItem(key);
  const listener = jest.fn();
  progress.subscribe(listener);
  jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('Unavailable'));
  await expect(progress.load()).rejects.toThrow('Unavailable');
  expect(listener).not.toHaveBeenCalled();
  expect(await AsyncStorage.getItem(key)).toBe(raw);
  expect((await progress.load())[recognitionProgressKey(identity)].attempts).toBe(1);
});

it.each(['{', '[]', '{}', JSON.stringify({ format: 'alphappa-recognition-progress', version: 2,
  records: { wrong: { identity, stats: { attempts: 1, successes: 1 } } }, legacy: { raw: null, unresolved: [] } })])(
  'refuses invalid new-store data without replacing it: %s', async (raw) => {
      const progress = createRecognitionProgress(AsyncStorage);
    await AsyncStorage.setItem(key, raw);
    await expect(progress.load()).rejects.toThrow();
    await expect(progress.record(identity, true, now)).rejects.toThrow();
    expect(await AsyncStorage.getItem(key)).toBe(raw);
  },
);

it('preserves additive document, record and statistics fields when updating a supported contract', async () => {
  const progress = createRecognitionProgress(AsyncStorage);
  await progress.record(identity, true, now);
  const document = JSON.parse((await AsyncStorage.getItem(key))!);
  document.extension = { retained: true };
  document.records[recognitionProgressKey(identity)].annotation = 'retained';
  document.records[recognitionProgressKey(identity)].identity.extension = 'retained';
  document.records[recognitionProgressKey(identity)].stats.extra = 42;
  await AsyncStorage.setItem(key, JSON.stringify(document));
  await progress.record(identity, false, now);
  expect(JSON.parse((await AsyncStorage.getItem(key))!)).toMatchObject({ extension: { retained: true }, records: {
    [recognitionProgressKey(identity)]: { annotation: 'retained', identity: { extension: 'retained' }, stats: { attempts: 2, extra: 42 } },
  } });
});

it('retains an answer submitted during a delayed write and synchronizes subscribers', async () => {
  const progress = createRecognitionProgress(AsyncStorage);
  await progress.load();
  const listener = jest.fn();
  const unsubscribe = progress.subscribe(listener);
  const originalSet = jest.mocked(AsyncStorage.setItem).getMockImplementation()!;
  let finish!: () => Promise<void>;
  let markStarted!: () => void;
  const started = new Promise<void>((resolve) => { markStarted = resolve; });
  jest.spyOn(AsyncStorage, 'setItem').mockImplementationOnce((storageKey, raw) =>
    new Promise<void>((resolve) => {
      finish = async () => { await originalSet(storageKey, raw); resolve(); };
      markStarted();
    }));
  const first = progress.record(identity, true, now);
  await started;
  const second = progress.record(identity, false, now);
  expect(listener).toHaveBeenLastCalledWith(expect.objectContaining({
    [recognitionProgressKey(identity)]: expect.objectContaining({ attempts: 2 }),
  }));
  await finish();
  await Promise.all([first, second]);
  expect((await createRecognitionProgress(AsyncStorage).load())[recognitionProgressKey(identity)])
    .toMatchObject({ attempts: 2, successes: 1 });
  unsubscribe();
});

it('detects a mismatched read-back and retains the unsaved answer for retry', async () => {
  const progress = createRecognitionProgress(AsyncStorage);
  jest.spyOn(AsyncStorage, 'setItem').mockResolvedValueOnce();
  await expect(progress.record(identity, true, now)).rejects.toThrow('could not be verified');
  expect(await AsyncStorage.getItem(key)).toBeNull();
  await progress.record(identity, false, now);
  expect((await createRecognitionProgress(AsyncStorage).load())[recognitionProgressKey(identity)])
    .toMatchObject({ attempts: 2, successes: 1 });
});


it('reloads a committed answer exactly once after interruption before save acknowledgement', async () => {
  const progress = createRecognitionProgress(AsyncStorage);
  const originalGet = jest.mocked(AsyncStorage.getItem).getMockImplementation()!;
  jest.spyOn(AsyncStorage, 'getItem').mockImplementationOnce(originalGet)
    .mockRejectedValueOnce(new Error('Process interrupted before read-back'));
  await expect(progress.record(identity, true, now)).rejects.toThrow();
  const restarted = createRecognitionProgress(AsyncStorage);
  expect((await restarted.load())[recognitionProgressKey(identity)].attempts).toBe(1);
  await restarted.record(identity, false, now);
  expect((await createRecognitionProgress(AsyncStorage).load())[recognitionProgressKey(identity)])
    .toMatchObject({ attempts: 2, successes: 1 });
});

it('does not overwrite a competing document after an unconfirmed save', async () => {
  const progress = createRecognitionProgress(AsyncStorage);
  const originalGet = jest.mocked(AsyncStorage.getItem).getMockImplementation()!;
  jest.spyOn(AsyncStorage, 'getItem').mockImplementationOnce(originalGet)
    .mockRejectedValueOnce(new Error('Read-back interrupted'));
  await expect(progress.record(identity, true, now)).rejects.toThrow();
  const document = JSON.parse((await AsyncStorage.getItem(key))!);
  document.records[recognitionProgressKey(identity)].stats.attempts = 9;
  const changed = JSON.stringify(document);
  await AsyncStorage.setItem(key, changed);
  await expect(progress.record(identity, false, now)).rejects.toThrow('changed during an unconfirmed save');
  expect(await AsyncStorage.getItem(key)).toBe(changed);
});
