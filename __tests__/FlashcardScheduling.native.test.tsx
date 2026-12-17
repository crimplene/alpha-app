import { expect, it } from '@jest/globals';
import { recordFlashcardAttempt, INCORRECT_RETRY_DELAY_MS } from '../flashcardScheduling';

it('increases correct-answer intervals and delays missed cards', () => {
  const firstReviewAt = new Date('2026-01-01T00:00:00.000Z');
  const firstSuccess = recordFlashcardAttempt({}, 'अ', true, firstReviewAt);
  expect(firstSuccess['अ']).toMatchObject({
    reviewLevel: 1,
    dueAt: '2026-01-02T00:00:00.000Z',
    consecutiveCorrect: 1,
  });

  const secondSuccess = recordFlashcardAttempt(
    firstSuccess,
    'अ',
    true,
    new Date('2026-01-02T00:00:00.000Z'),
  );
  expect(secondSuccess['अ']).toMatchObject({
    reviewLevel: 2,
    dueAt: '2026-01-05T00:00:00.000Z',
    consecutiveCorrect: 2,
  });

  const missed = recordFlashcardAttempt(
    secondSuccess,
    'अ',
    false,
    new Date('2026-01-05T00:00:00.000Z'),
  );
  expect(missed['अ']).toMatchObject({
    reviewLevel: 0,
    dueAt: new Date(
      new Date('2026-01-05T00:00:00.000Z').getTime() +
        INCORRECT_RETRY_DELAY_MS,
    ).toISOString(),
    consecutiveCorrect: 0,
  });
});
