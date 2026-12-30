import { expect, it } from '@jest/globals';
import { ALPHABET_CHARACTERS } from '../characterCatalog';
import { createActivityPools, getSelectedActivityPools, validateLessonPublication, type ActivityItem } from '../activityPools';
import { getFlashcardOptions } from '../characterQuestions';

const reviewed = ALPHABET_CHARACTERS.slice(0, 4).map((template): ActivityItem => ({
  template, reviewedFor: ['practice', 'quiz', 'flashcards'],
}));

it('validates actual reviewed eligibility for every advertised activity at the publication minimum', () => {
  expect(validateLessonPublication(reviewed.slice(0, 3), ['practice', 'quiz', 'flashcards'])).toEqual([]);
  expect(validateLessonPublication(reviewed.slice(0, 2), ['practice', 'quiz', 'flashcards'])).toHaveLength(3);
  const partialReview = [reviewed[0], reviewed[1], { ...reviewed[2], reviewedFor: ['practice'] as const }];
  expect(validateLessonPublication(partialReview, ['practice'])).toEqual([]);
  expect(validateLessonPublication(partialReview, ['quiz', 'flashcards'])).toHaveLength(2);
  expect(validateLessonPublication([reviewed[0], reviewed[1], reviewed[1]], ['flashcards'])).toHaveLength(1);
});

it('rejects ambiguous writing prompts and same-glyph recognition targets', () => {
  const ambiguousPrompt = { ...reviewed[2], template: { ...reviewed[2].template, transliteration: 'a' } };
  const pools = createActivityPools([reviewed[0], reviewed[1], ambiguousPrompt]);
  expect(pools.practice).toHaveLength(3);
  expect(pools.quiz.map(({ id }) => id)).toEqual(['alphabet:ā']);
  expect(pools.flashcards.map(({ id }) => id)).toEqual(['alphabet:a', 'alphabet:ā', 'alphabet:i']);
  expect(validateLessonPublication([reviewed[0], reviewed[1], ambiguousPrompt], ['flashcards'])).toHaveLength(1);
  const sameGlyph = { ...reviewed[2], template: { ...reviewed[2].template, letter: 'अ' } };
  expect(createActivityPools([reviewed[0], reviewed[1], sameGlyph]).flashcards.map(({ id }) => id)).toEqual(['alphabet:ā']);
  const noPrompt = { ...reviewed[2], template: { ...reviewed[2].template, transliteration: ' ' } };
  expect(validateLessonPublication([reviewed[0], reviewed[1], noPrompt], ['practice'])).toEqual([]);
  expect(validateLessonPublication([reviewed[0], reviewed[1], noPrompt], ['quiz', 'flashcards'])).toHaveLength(2);
  const noGuide = { ...reviewed[2], template: { ...reviewed[2].template, artwork: { kind: 'vector' as const, outline: { path: '', aspectRatio: 1 } } } };
  expect(validateLessonPublication([reviewed[0], reviewed[1], noGuide], ['practice'])).toHaveLength(1);
});

it.each([0, 1, 2, 3, 4])('limits runtime choices to a distinct reviewed pool of %i items', (count) => {
  const pool = createActivityPools(reviewed.slice(0, count)).flashcards;
  expect(pool).toHaveLength(count);
  if (!pool[0]) return;
  const options = getFlashcardOptions(pool[0], () => 0, pool);
  expect(options).toHaveLength(count < 2 ? 0 : Math.min(3, count));
  expect(new Set(options.map(({ transliteration }) => transliteration)).size).toBe(options.length);
  expect(options.every(({ id }) => pool.some((item) => item.id === id))).toBe(true);
});

it('resolves only the selected learning set and lesson and preserves current supported activities', () => {
  const alphabet = getSelectedActivityPools({ learningSetId: 'sanskrit-devanagari', source: 'alphabet' });
  expect(alphabet.quiz).toEqual(ALPHABET_CHARACTERS);
  expect(alphabet.flashcards).toEqual(ALPHABET_CHARACTERS);
  const words = getSelectedActivityPools({ learningSetId: 'sanskrit-devanagari', source: 'words', lessonId: 'words:group-2' });
  expect(words.practice.map(({ id }) => id)).toEqual(['words:dhana', 'words:karma', 'words:mantra', 'words:mudrā', 'words:niyama']);
  expect(words.quiz).toEqual([]);
  expect(words.flashcards).toEqual([]);
  expect(getSelectedActivityPools({ learningSetId: 'sanskrit-devanagari', source: 'words', lessonId: 'unknown' }).practice).toEqual([]);
  expect(getSelectedActivityPools({ learningSetId: 'sanskrit-devanagari', source: 'words' }).practice).toEqual([]);
  // @ts-expect-error Deliberately exercise unsupported runtime learning-set metadata.
  expect(getSelectedActivityPools({ learningSetId: 'japanese-hiragana', source: 'alphabet' }).flashcards).toEqual([]);
});

it('counts distinct recognition answers separately from independently learned forms', () => {
  const sameAnswer = { ...reviewed[3], template: { ...reviewed[3].template, transliteration: 'a' } };
  const items = [reviewed[0], reviewed[1], reviewed[2], sameAnswer];
  const pool = createActivityPools(items).flashcards;
  expect(pool).toHaveLength(4);
  expect(validateLessonPublication(items, ['flashcards'])).toEqual([]);
  const choices = getFlashcardOptions(sameAnswer.template, () => 0, pool);
  expect(choices.map(({ transliteration }) => transliteration).sort()).toEqual(['a', 'i', 'ā'].sort());
  expect(choices.filter(({ id }) => id === sameAnswer.template.id)).toHaveLength(1);
});
