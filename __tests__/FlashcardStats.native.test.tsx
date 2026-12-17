import { beforeEach, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadFlashcardStats, recordFlashcardAttempt, saveFlashcardStats } from '../flashcardStats';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

beforeEach(async () => {
  await AsyncStorage.clear();
});

it('persists per-character attempts and validates saved statistics', async () => {
  const reviewedAt = new Date('2026-01-01T00:00:00.000Z');
  const afterSuccess = recordFlashcardAttempt({}, 'अ', true, reviewedAt);
  const afterFailure = recordFlashcardAttempt(
    afterSuccess,
    'अ',
    false,
    new Date('2026-01-02T00:00:00.000Z'),
  );
  await saveFlashcardStats(afterFailure);

  await expect(loadFlashcardStats()).resolves.toMatchObject({
    अ: {
      attempts: 2,
      successes: 1,
      reviewLevel: 0,
      dueAt: '2026-01-02T00:10:00.000Z',
      lastReviewedAt: '2026-01-02T00:00:00.000Z',
      consecutiveCorrect: 0,
    },
  });

  await AsyncStorage.setItem(
    'flashcard-character-stats',
    JSON.stringify({
      अ: { attempts: -1, successes: 0 },
      आ: { attempts: 1, successes: 2 },
      इ: { attempts: 3, successes: 2 },
    }),
  );
  await expect(loadFlashcardStats()).resolves.toEqual({
    इ: { attempts: 3, successes: 2 },
  });
});
