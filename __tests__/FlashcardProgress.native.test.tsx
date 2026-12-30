import { beforeEach, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { alphabetIdentity, alphabetStats } from '../test-support/recognitionProgress';
import { loadFlashcardProgress, recordFlashcardProgress } from '../flashcardProgress';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

beforeEach(async () => {
  jest.restoreAllMocks();
  await AsyncStorage.clear();
});

it('merges answers submitted by separate sessions', async () => {
  const now = new Date('2026-01-10T12:00:00Z');
  await Promise.all([
    recordFlashcardProgress(alphabetIdentity('अ'), true, now),
    recordFlashcardProgress(alphabetIdentity('आ'), false, now),
    recordFlashcardProgress(alphabetIdentity('अ'), true, now),
  ]);
  expect(await loadFlashcardProgress()).toMatchObject(alphabetStats({
    अ: { attempts: 2, successes: 2 },
    आ: { attempts: 1, successes: 0 },
  }));
});

it('retains a failed answer and saves it with the next answer', async () => {
  const now = new Date('2026-01-10T12:00:00Z');
  jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('Offline'));
  await expect(recordFlashcardProgress(alphabetIdentity('अ'), true, now)).rejects.toThrow('Offline');
  expect(await loadFlashcardProgress()).toMatchObject(alphabetStats({ अ: { attempts: 1 } }));
  await recordFlashcardProgress(alphabetIdentity('आ'), true, now);
  expect(await loadFlashcardProgress()).toMatchObject(alphabetStats({
    अ: { attempts: 1, successes: 1 },
    आ: { attempts: 1, successes: 1 },
  }));
});
