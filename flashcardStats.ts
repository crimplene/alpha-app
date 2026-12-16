import AsyncStorage from '@react-native-async-storage/async-storage';

export type CharacterFlashcardStats = {
  attempts: number;
  successes: number;
  reviewLevel?: number;
  dueAt?: string;
  lastReviewedAt?: string;
  consecutiveCorrect?: number;
};

export type FlashcardStats = Record<string, CharacterFlashcardStats>;

const STORAGE_KEY = 'flashcard-character-stats';
export const REVIEW_INTERVAL_DAYS = [1, 3, 7, 14, 30] as const;
export const INCORRECT_RETRY_DELAY_MS = 10 * 60 * 1000;
const DAY_IN_MS = 24 * 60 * 60 * 1000;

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

export const recordFlashcardAttempt = (
  stats: FlashcardStats,
  letter: string,
  success: boolean,
  reviewedAt: Date = new Date(),
): FlashcardStats => {
  const previous = stats[letter] ?? { attempts: 0, successes: 0 };
  const reviewLevel = success
    ? Math.min(
        (previous.reviewLevel ?? 0) + 1,
        REVIEW_INTERVAL_DAYS.length,
      )
    : 0;
  const dueAt = new Date(
    reviewedAt.getTime() +
      (success
        ? REVIEW_INTERVAL_DAYS[reviewLevel - 1] * DAY_IN_MS
        : INCORRECT_RETRY_DELAY_MS),
  ).toISOString();

  return {
    ...stats,
    [letter]: {
      attempts: previous.attempts + 1,
      successes: previous.successes + (success ? 1 : 0),
      reviewLevel,
      dueAt,
      lastReviewedAt: reviewedAt.toISOString(),
      consecutiveCorrect: success ? (previous.consecutiveCorrect ?? 0) + 1 : 0,
    },
  };
};

export const getDueFlashcardCharacters = <Character extends { letter: string }>(
  characters: readonly Character[],
  stats: FlashcardStats,
  now: Date = new Date(),
): Character[] =>
  characters
    .filter(({ letter }) => {
      const characterStats = stats[letter];
      const dueAt = characterStats?.dueAt ? Date.parse(characterStats.dueAt) : NaN;
      return (
        characterStats !== undefined &&
        (!Number.isFinite(dueAt) || dueAt <= now.getTime())
      );
    })
    .sort((left, right) => {
      const leftDueAt = stats[left.letter].dueAt;
      const rightDueAt = stats[right.letter].dueAt;
      if (!leftDueAt) return rightDueAt ? -1 : 0;
      if (!rightDueAt) return 1;
      const dueDateOrder = Date.parse(leftDueAt) - Date.parse(rightDueAt);
      if (dueDateOrder !== 0) return dueDateOrder;
      return (stats[left.letter].reviewLevel ?? 0) -
        (stats[right.letter].reviewLevel ?? 0);
    });
