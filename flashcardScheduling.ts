export type CharacterFlashcardStats = {
  attempts: number;
  successes: number;
  reviewLevel?: number;
  dueAt?: string;
  lastReviewedAt?: string;
  consecutiveCorrect?: number;
};

export type FlashcardStats = Record<string, CharacterFlashcardStats>;

export const REVIEW_INTERVAL_DAYS = [1, 3, 7, 14, 30] as const;
export const INCORRECT_RETRY_DELAY_MS = 10 * 60 * 1000;
const DAY_IN_MS = 24 * 60 * 60 * 1000;

export const recordFlashcardAttempt = (
  stats: FlashcardStats,
  progressKey: string,
  success: boolean,
  reviewedAt: Date = new Date(),
): FlashcardStats => {
  const previous = stats[progressKey] ?? { attempts: 0, successes: 0 };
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
    [progressKey]: {
      ...previous,
      attempts: previous.attempts + 1,
      successes: previous.successes + (success ? 1 : 0),
      reviewLevel,
      dueAt,
      lastReviewedAt: reviewedAt.toISOString(),
      consecutiveCorrect: success ? (previous.consecutiveCorrect ?? 0) + 1 : 0,
    },
  };
};
