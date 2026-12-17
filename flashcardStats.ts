import AsyncStorage from '@react-native-async-storage/async-storage';

import { REVIEW_INTERVAL_DAYS, type FlashcardStats } from './flashcardScheduling';

// Preserve existing imports while consumers move to the scheduling module.
export {
  recordFlashcardAttempt,
  REVIEW_INTERVAL_DAYS,
  INCORRECT_RETRY_DELAY_MS,
  type CharacterFlashcardStats,
  type FlashcardStats,
} from './flashcardScheduling';

const STORAGE_KEY = 'flashcard-character-stats';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const loadFlashcardStats = async (): Promise<FlashcardStats> => {
  const storedValue = await AsyncStorage.getItem(STORAGE_KEY);
  if (storedValue === null) return {};

  let parsed: unknown;
  try {
    parsed = JSON.parse(storedValue);
  } catch (error) {
    if (error instanceof SyntaxError) return {};
    throw error;
  }
  if (!isRecord(parsed)) return {};

  const stats: FlashcardStats = {};
  for (const [letter, value] of Object.entries(parsed)) {
    if (!isRecord(value)) continue;
    if (
      typeof value.attempts === 'number' &&
      typeof value.successes === 'number' &&
      value.attempts >= 0 &&
      value.successes >= 0 &&
      value.successes <= value.attempts
    ) {
      stats[letter] = {
        attempts: value.attempts,
        successes: value.successes,
      };
      if (
        Number.isInteger(value.reviewLevel) &&
        Number(value.reviewLevel) >= 0 &&
        Number(value.reviewLevel) <= REVIEW_INTERVAL_DAYS.length
      ) {
        stats[letter].reviewLevel = Number(value.reviewLevel);
      }
      if (typeof value.dueAt === 'string' && !Number.isNaN(Date.parse(value.dueAt))) {
        stats[letter].dueAt = value.dueAt;
      }
      if (
        typeof value.lastReviewedAt === 'string' &&
        !Number.isNaN(Date.parse(value.lastReviewedAt))
      ) {
        stats[letter].lastReviewedAt = value.lastReviewedAt;
      }
      if (
        Number.isInteger(value.consecutiveCorrect) &&
        Number(value.consecutiveCorrect) >= 0
      ) {
        stats[letter].consecutiveCorrect = Number(value.consecutiveCorrect);
      }
    }
  }
  return stats;
};

export const saveFlashcardStats = (stats: FlashcardStats) =>
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
