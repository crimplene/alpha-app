import { recordFlashcardAttempt, type FlashcardStats } from './flashcardScheduling';
import { recognitionProgressKey, type RecognitionIdentity } from './recognitionIdentity';
import { decodeRecognitionProgress, type RecognitionProgressDocument } from './recognitionProgressMigration';

export const RECOGNITION_PROGRESS_STORAGE_KEY = 'recognition-progress-v2';
type Storage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<unknown>;
};
type Attempt = { identity: RecognitionIdentity; key: string; correct: boolean; reviewedAt: Date };

const emptyDocument = (): RecognitionProgressDocument => ({
  format: 'alphappa-recognition-progress', version: 2, records: {},
  legacy: { raw: null, unresolved: [] },
});
const statistics = (document: RecognitionProgressDocument): FlashcardStats =>
  Object.fromEntries(Object.entries(document.records).map(([key, record]) => [key, record.stats]));

/** One instance owns writes across all mounted sessions. Storage is the restart-test seam. */
export function createRecognitionProgress(storage: Storage) {
  let operations: Promise<unknown> = Promise.resolve();
  const pending: Attempt[] = [];
  let snapshot: FlashcardStats | null = null;
  // A rejected write/read-back may nevertheless have committed. Recognize its exact
  // bytes before replaying any pending attempt, including when another answer queues.
  let unconfirmed: { raw: string; previousRaw: string | null; count: number } | null = null;
  const listeners = new Set<(stats: FlashcardStats) => void>();

  function publish(stats: FlashcardStats) {
    snapshot = stats;
    for (const listener of listeners) listener(stats);
  }
  function enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const result = operations.then(operation);
    operations = result.catch(() => {});
    return result;
  }
  async function read() {
    const raw = await storage.getItem(RECOGNITION_PROGRESS_STORAGE_KEY);
    const document = raw === null ? emptyDocument() : decodeRecognitionProgress(raw);
    if (document.legacy.unresolved.length) throw new Error('Recognition progress requires review.');
    if (unconfirmed) {
      if (raw === unconfirmed.raw) pending.splice(0, unconfirmed.count);
      else if (raw !== unconfirmed.previousRaw) throw new Error('Recognition progress changed during an unconfirmed save.');
      unconfirmed = null;
    }
    return { raw, document };
  }
  function withPending(stats: FlashcardStats) {
    return pending.reduce((current, attempt) =>
      recordFlashcardAttempt(current, attempt.key, attempt.correct, attempt.reviewedAt), stats);
  }

  return {
    subscribe(listener: (stats: FlashcardStats) => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    load: () => enqueue(async () => {
      const { document } = await read();
      const stats = withPending(statistics(document));
      publish(stats);
      return stats;
    }),
    record(identity: RecognitionIdentity, correct: boolean, reviewedAt: Date) {
      const key = recognitionProgressKey(identity);
      if (typeof correct !== 'boolean' || !Number.isFinite(reviewedAt.getTime())) {
        throw new Error('A recognition attempt requires a valid result and review date.');
      }
      pending.push({ identity: { ...identity }, key, correct, reviewedAt: new Date(reviewedAt) });
      if (snapshot) publish(recordFlashcardAttempt(snapshot, key, correct, reviewedAt));
      return enqueue(async () => {
        const { raw: previousRaw, document } = await read();
        if (!pending.length) {
          const stats = statistics(document);
          publish(stats);
          return stats;
        }
        const stats = withPending(statistics(document));
        const count = pending.length;
        const records = { ...document.records };
        for (const attempt of pending) {
          records[attempt.key] = { ...records[attempt.key], identity: { ...records[attempt.key]?.identity, ...attempt.identity }, stats: stats[attempt.key] };
        }
        const raw = JSON.stringify({ ...document, records });
        // Validate the encoded contract before writing; never fall back to the legacy reader.
        decodeRecognitionProgress(raw);
        unconfirmed = { raw, previousRaw, count };
        await storage.setItem(RECOGNITION_PROGRESS_STORAGE_KEY, raw);
        const verified = await read();
        if (verified.raw !== raw) throw new Error('Recognition progress save could not be verified.');
        const current = withPending(statistics(verified.document));
        publish(current);
        return current;
      });
    },
  };
}
