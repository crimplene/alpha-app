import AsyncStorage from '@react-native-async-storage/async-storage';

export type CharacterFlashcardStats = {
  attempts: number;
  successes: number;
};

export type FlashcardStats = Record<string, CharacterFlashcardStats>;

const STORAGE_KEY = 'flashcard-character-stats';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const loadFlashcardStats = async (): Promise<FlashcardStats> => {
  const storedValue = await AsyncStorage.getItem(STORAGE_KEY);
  if (storedValue === null) return {};

  const parsed: unknown = JSON.parse(storedValue);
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
): FlashcardStats => {
  const previous = stats[letter] ?? { attempts: 0, successes: 0 };
  return {
    ...stats,
    [letter]: {
      attempts: previous.attempts + 1,
      successes: previous.successes + (success ? 1 : 0),
    },
  };
};
