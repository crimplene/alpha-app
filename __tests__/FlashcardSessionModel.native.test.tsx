import { expect, it } from '@jest/globals';
import { defaultRecognitionKey } from '../recognitionIdentity';
import { alphabetKey } from '../test-support/recognitionFixtures';
import { FLASHCARD_CHARACTERS } from '../characterCatalog';
import { startFlashcardSession, transitionFlashcardSession, flashcardSessionView } from '../flashcardSession';

const [first, second] = FLASHCARD_CHARACTERS;
const questions = {
  characters: FLASHCARD_CHARACTERS,
  next: () => second,
  options: () => [first, second],
};
const now = new Date('2026-01-10T12:00:00Z').getTime();

it('freezes review exhaustion during feedback until advance', () => {
  const stats = {
    [defaultRecognitionKey(first)]: { attempts: 1, successes: 0 },
    [defaultRecognitionKey(second)]: { attempts: 1, successes: 0, dueAt: new Date(now + 60_000).toISOString() },
  };
  const session = startFlashcardSession(stats, now, questions);
  const answered = transitionFlashcardSession(session, stats, { type: 'answer', letter: first.letter }, now, questions);
  const later = now + 120_000;
  expect(transitionFlashcardSession(answered.session, answered.stats, { type: 'refresh' }, later, questions).session).toBe(answered.session);
  expect(flashcardSessionView(answered.session, answered.stats).nextAction).toBe('continueMixed');
  const advanced = transitionFlashcardSession(answered.session, answered.stats, { type: 'advance' }, later, questions);
  expect(advanced.session).toMatchObject({ mode: 'mixed', reviewComplete: true });
  expect(flashcardSessionView(advanced.session, advanced.stats).canReview).toBe(true);
});

it('refreshes due reviews before answering without changing the question', () => {
  const stats = { [defaultRecognitionKey(first)]: { attempts: 1, successes: 0, dueAt: new Date(now + 60_000).toISOString() } };
  const session = startFlashcardSession(stats, now, questions);
  const refreshed = transitionFlashcardSession(session, stats, { type: 'refresh' }, now + 60_000, questions);
  expect(refreshed.session.question).toBe(session.question);
  expect(flashcardSessionView(refreshed.session, stats).canReview).toBe(true);
  const review = transitionFlashcardSession(refreshed.session, stats, { type: 'changeMode', mode: 'review' }, now + 60_000, questions);
  expect(review.session.question.character).toBe(first);
});

it('ignores advance before answering and repeated answers and mode changes during feedback', () => {
  const session = startFlashcardSession({}, now, questions);
  expect(transitionFlashcardSession(session, {}, { type: 'advance' }, now, questions).session).toBe(session);
  const answered = transitionFlashcardSession(session, {}, { type: 'answer', letter: second.letter }, now, questions);
  for (const action of [{ type: 'answer', letter: first.letter }, { type: 'changeMode', mode: 'review' }] as const) {
    expect(transitionFlashcardSession(answered.session, answered.stats, action, now, questions)).toEqual(answered);
  }
  expect(answered.session.score).toEqual({ successes: 1, failures: 0 });
});

it('keeps due review, feedback, mixed practice and deadlines inside the explicit pool (#142)', () => {
  const scoped = { ...questions, characters: [first, second] };
  const stats = {
    [alphabetKey('श')]: { attempts: 7, successes: 1 },
    [defaultRecognitionKey(second)]: { attempts: 2, successes: 0 },
    [defaultRecognitionKey(first)]: { attempts: 1, successes: 0, dueAt: new Date(now + 60_000).toISOString() },
  };
  const session = startFlashcardSession(stats, now, scoped);
  expect(session.question.character.id).toBe(second.id);
  expect(flashcardSessionView(session, stats).dueCount).toBe(1);
  const answered = transitionFlashcardSession(session, stats, { type: 'answer', letter: second.letter }, now, scoped);
  expect(flashcardSessionView(answered.session, answered.stats).nextAction).toBe('continueMixed');
  const advanced = transitionFlashcardSession(answered.session, answered.stats, { type: 'advance' }, now, scoped);
  expect([first.id, second.id]).toContain(advanced.session.question.character.id);
  const refreshed = transitionFlashcardSession(advanced.session, advanced.stats, { type: 'refresh' }, now + 60_000, scoped);
  expect(flashcardSessionView(refreshed.session, refreshed.stats).dueCount).toBe(1);
  expect(refreshed.stats[alphabetKey('श')]).toEqual(stats[alphabetKey('श')]);
});
