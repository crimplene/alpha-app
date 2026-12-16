import { expect, it } from '@jest/globals';
import { getFlashcardOptions, getNextFlashcardCharacter } from '../characterQuestions';

it('creates three distinct choices with exactly one correct answer', () => {
  const target = getNextFlashcardCharacter(undefined, () => 0);
  const options = getFlashcardOptions(target, () => 0);

  expect(options).toHaveLength(3);
  expect(new Set(options.map(({ letter }) => letter)).size).toBe(3);
  expect(options.filter(({ letter }) => letter === target.letter)).toHaveLength(1);
});
