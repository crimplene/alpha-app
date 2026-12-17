import { loadFlashcardStats, saveFlashcardStats } from './flashcardStats';
import { recordFlashcardAttempt, type FlashcardStats } from './flashcardScheduling';

let operations: Promise<unknown> = Promise.resolve();
const pending: { letter: string; correct: boolean; reviewedAt: Date }[] = [];
let snapshot: FlashcardStats | null = null;
const listeners = new Set<(stats: FlashcardStats) => void>();

function publish(stats: FlashcardStats) {
  snapshot = stats;
  for (const listener of listeners) listener(stats);
}

export function subscribeFlashcardProgress(listener: (stats: FlashcardStats) => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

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
export const loadFlashcardProgress = () => enqueue(async () => {
  const stats = await readProgress();
  publish(stats);
  return stats;
});

export function recordFlashcardProgress(letter: string, correct: boolean, reviewedAt: Date) {
  pending.push({ letter, correct, reviewedAt });
  if (snapshot) publish(recordFlashcardAttempt(snapshot, letter, correct, reviewedAt));
  return enqueue(async () => {
    const stats = await readProgress();
    const savedCount = pending.length;
    await saveFlashcardStats(stats);
    pending.splice(0, savedCount);
    let current = stats;
    for (const attempt of pending) {
      current = recordFlashcardAttempt(current, attempt.letter, attempt.correct, attempt.reviewedAt);
    }
    publish(current);
    return current;
  });
}
