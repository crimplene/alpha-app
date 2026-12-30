import { expect, it } from '@jest/globals';
import { alphabetStats, alphabetIdentity } from '../test-support/recognitionFixtures';
import { getFlashcardReview } from '../flashcardReview';

it('selects only due attempted characters, prioritizing the oldest due card', () => {
  const now = Date.parse('2026-01-10T00:00:00.000Z');
  const stats = {
    अ: { attempts: 1, successes: 0 },
    आ: {
      attempts: 3,
      successes: 2,
      reviewLevel: 2,
      dueAt: '2026-01-08T00:00:00.000Z',
    },
    इ: {
      attempts: 2,
      successes: 1,
      reviewLevel: 1,
      dueAt: '2026-01-12T00:00:00.000Z',
    },
    ई: {
      attempts: 2,
      successes: 1,
      reviewLevel: 0,
      dueAt: '2026-01-08T00:00:00.000Z',
    },
  };

  const review = getFlashcardReview(alphabetStats(stats), now, alphabetIdentity('अ').templateId);
  expect(review.count).toBe(3);
  expect(review.first?.letter).toBe('अ');
  expect(review.next?.letter).toBe('ई');
  expect(review.nextDueAt).toBe(Date.parse('2026-01-12T00:00:00.000Z'));
});
