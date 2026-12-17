import { loadFlashcardStats, recordFlashcardAttempt, saveFlashcardStats } from './flashcardStats';

let operations: Promise<unknown> = Promise.resolve();
const pending: { letter: string; correct: boolean; reviewedAt: Date }[] = [];

function enqueue<T>(operation: () => Promise<T>): Promise<T> {
  const result = operations.then(operation);
  operations = result.catch(() => {});
  return result;
}

async function readProgress() {
  let stats = await loadFlashcardStats();
  for (const attempt of pending) {
    stats = recordFlashcardAttempt(stats, attempt.letter, attempt.correct, attempt.reviewedAt);
  }
  return stats;
}

// Reads and answers share one queue across all screen lifetimes.
export const loadFlashcardProgress = () => enqueue(readProgress);

export function recordFlashcardProgress(letter: string, correct: boolean, reviewedAt: Date) {
  return enqueue(async () => {
    pending.push({ letter, correct, reviewedAt });
    const stats = await readProgress();
    await saveFlashcardStats(stats);
    pending.length = 0;
    return stats;
  });
}
