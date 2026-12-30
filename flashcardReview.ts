import { FLASHCARD_CHARACTERS, type CharacterTemplate } from './characterCatalog';
import { defaultRecognitionKey } from './recognitionIdentity';
import { type FlashcardStats } from './flashcardScheduling';

export function getFlashcardReview(stats: FlashcardStats, now: number, currentId?: string, characters: readonly CharacterTemplate[] = FLASHCARD_CHARACTERS, progressKey: (character: CharacterTemplate) => string = defaultRecognitionKey) {
  const due: { character: CharacterTemplate; deadline: number; level: number }[] = [];
  let nextDueAt: number | null = null;

  for (const character of characters) {
    const progress = stats[progressKey(character)];
    if (!progress) continue;

    const parsedDeadline = progress.dueAt ? Date.parse(progress.dueAt) : NaN;
    // Attempted progress without a deadline is immediately due.
    const deadline = Number.isFinite(parsedDeadline) ? parsedDeadline : -Infinity;
    if (deadline <= now) {
      due.push({ character, deadline, level: progress.reviewLevel ?? 0 });
    } else if (nextDueAt === null || deadline < nextDueAt) {
      nextDueAt = deadline;
    }
  }

  due.sort((left, right) => {
    if (left.deadline !== right.deadline) return left.deadline - right.deadline;
    return left.deadline === -Infinity ? 0 : left.level - right.level;
  });

  const first = due[0]?.character;
  const next = due.find(({ character }) => character.id !== currentId)?.character ?? first;
  return { first, next, count: due.length, nextDueAt };
}
