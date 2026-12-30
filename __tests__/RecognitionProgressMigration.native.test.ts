import { ALPHABET_CHARACTERS } from '../characterCatalog';
import { HISTORICAL_ALPHABET_PROGRESS_IDS } from '../legacyAlphabetProgressIds';
import { expect, it } from '@jest/globals';
import { recordFlashcardAttempt } from '../flashcardScheduling';
import { compareLegacySnapshot, planRecognitionMigration, recognitionProgressKey, type RecognitionIdentity } from '../recognitionProgressMigration';

const sanskrit: RecognitionIdentity = {
  languageId: 'sanskrit', learningSetId: 'sanskrit-devanagari', templateId: 'alphabet:a',
};

it('keeps recognition separate across languages and learning sets while retaining identity across lesson and display changes', () => {
  const hindi = { ...sanskrit, languageId: 'hindi', learningSetId: 'hindi-devanagari' };
  const revised = { ...sanskrit, lessonId: 'moved-lesson', letter: 'revised display', transliteration: 'revised prompt' };
  expect(recognitionProgressKey(revised)).toBe(recognitionProgressKey(sanskrit));
  expect(recognitionProgressKey(hindi)).not.toBe(recognitionProgressKey(sanskrit));
  const hiragana = { languageId: 'japanese', learningSetId: 'hiragana', templateId: 'hiragana:a' };
  const katakana = { ...hiragana, learningSetId: 'katakana', templateId: 'katakana:a' };
  expect(recognitionProgressKey(hiragana)).not.toBe(recognitionProgressKey(katakana));
  const now = new Date('2026-12-30T10:00:00Z');
  const stats = recordFlashcardAttempt({}, recognitionProgressKey(sanskrit), true, now);
  const independent = recordFlashcardAttempt(stats, recognitionProgressKey(hindi), false, now);
  expect(independent[recognitionProgressKey(revised)]).toMatchObject({ attempts: 1, successes: 1 });
  expect(independent[recognitionProgressKey(hindi)]).toMatchObject({ attempts: 1, successes: 0 });
  expect(recognitionProgressKey({ ...sanskrit, templateId: 'x:y' })).not.toBe(recognitionProgressKey({ ...sanskrit, learningSetId: 'sanskrit-devanagari:x', templateId: 'y' }));
});

it('plans a lossless historical Alphabet migration and reloads it without reimporting', () => {
  const raw = ' { "अ": { "attempts": 7, "successes": 5, "reviewLevel": 3, "dueAt": "2027-01-06T10:00:00Z", "lastReviewedAt": "2026-12-30T10:00:00Z", "consecutiveCorrect": 2, "extension": { "keep": true } } } ';
  const planned = planRecognitionMigration(raw);
  expect(planned.status).toBe('ready');
  if (planned.status === 'blocked') throw new Error('Expected a migration document');
  expect(planned.document.legacy.raw).toBe(raw);
  expect(planned.document.records[recognitionProgressKey(sanskrit)]).toEqual({
    identity: sanskrit, stats: JSON.parse(raw)['अ'],
  });
  expect(planRecognitionMigration(JSON.stringify(planned.document))).toEqual(planned);
  expect(planRecognitionMigration(raw)).toEqual(planned);
});

it('retains unknown keys and malformed statistics for explicit review rather than discarding or guessing', () => {
  const raw = '{"अ":{"attempts":1,"successes":0},"आ":{"attempts":1,"successes":2},"अ️":{"attempts":3,"successes":1},"future":{"extension":42}}';
  const plan = planRecognitionMigration(raw);
  expect(plan.status).toBe('needs-review');
  if (plan.status === 'blocked') throw new Error('Expected a reviewable document');
  expect(Object.keys(plan.document.records)).toEqual([recognitionProgressKey(sanskrit)]);
  expect(plan.document.legacy).toEqual({ raw, unresolved: [
    { legacyKey: 'आ', reason: 'invalid-statistics' },
    { legacyKey: 'अ️', reason: 'unmapped-key' },
    { legacyKey: 'future', reason: 'unmapped-key' },
  ] });
  expect(planRecognitionMigration(JSON.stringify(plan.document))).toEqual(plan);
});

it('requires review for one-to-many and many-to-one mappings and never merges or duplicates a record', () => {
  const a = { legacyKey: 'अ', identity: sanskrit };
  const hindi = { ...sanskrit, languageId: 'hindi', learningSetId: 'hindi-devanagari' };
  const ambiguous = planRecognitionMigration('{"अ":{"attempts":7,"successes":3}}', [a, { ...a, identity: hindi }]);
  expect(ambiguous.status).toBe('needs-review');
  if (ambiguous.status === 'blocked') throw new Error('Expected a reviewable document');
  expect(ambiguous.document.records).toEqual({});
  expect(ambiguous.document.legacy.unresolved).toEqual([{ legacyKey: 'अ', reason: 'ambiguous-source' }]);
  const collision = planRecognitionMigration('{"अ":{"attempts":7,"successes":3},"variant":{"attempts":2,"successes":1}}', [a, { legacyKey: 'variant', identity: sanskrit }]);
  expect(collision.status).toBe('needs-review');
  if (collision.status === 'blocked') throw new Error('Expected a reviewable document');
  expect(collision.document.records).toEqual({});
  expect(collision.document.legacy.unresolved).toEqual([
    { legacyKey: 'अ', reason: 'target-collision' }, { legacyKey: 'variant', reason: 'target-collision' },
  ]);
  const repeatedMapping = planRecognitionMigration('{"अ":{"attempts":7,"successes":3}}', [a, a]);
  expect(repeatedMapping.status).toBe('ready');
  if (repeatedMapping.status === 'blocked') throw new Error('Expected a ready document');
  expect(Object.values(repeatedMapping.document.records)).toHaveLength(1);
  expect(repeatedMapping.document.records[recognitionProgressKey(sanskrit)].stats.attempts).toBe(7);
});

it.each(['{', '[]', 'null', '42'])('blocks malformed/unsupported legacy roots while retaining the exact source: %s', (raw) => {
  expect(planRecognitionMigration(raw)).toMatchObject({ status: 'blocked', raw });
});

it.each([
  '{"attempts":-1,"successes":0}',
  '{"attempts":1e309,"successes":0}',
  '{"attempts":1,"successes":0,"reviewLevel":6}',
  '{"attempts":1,"successes":0,"consecutiveCorrect":-1}',
  '{"attempts":1,"successes":0,"dueAt":"not-a-date"}',
  '{"attempts":1,"successes":0,"lastReviewedAt":42}',
])('retains invalid statistics as unresolved: %s', (record) => {
  const raw = `{"अ":${record}}`;
  const plan = planRecognitionMigration(raw);
  expect(plan.status).toBe('needs-review');
  if (plan.status === 'blocked') throw new Error('Expected a reviewable document');
  expect(plan.document.records).toEqual({});
  expect(plan.document.legacy).toEqual({ raw, unresolved: [{ legacyKey: 'अ', reason: 'invalid-statistics' }] });
});

it('handles absent storage and preserves updated canonical records across serialization/reload', () => {
  const empty = planRecognitionMigration(null);
  expect(empty.status).toBe('ready');
  if (empty.status === 'blocked') throw new Error('Expected an empty document');
  expect(empty.document.records).toEqual({});
  expect(empty.document.legacy.raw).toBeNull();
  const plan = planRecognitionMigration('{"अ":{"attempts":7,"successes":5}}');
  if (plan.status === 'blocked') throw new Error('Expected a ready document');
  const key = recognitionProgressKey(sanskrit);
  const updated = recordFlashcardAttempt({ [key]: plan.document.records[key].stats }, key, true, new Date('2026-12-30T10:00:00Z'));
  const document = { ...plan.document, records: { [key]: { identity: sanskrit, stats: updated[key] } } };
  const loaded = planRecognitionMigration(JSON.stringify(document));
  expect(loaded).toEqual({ status: 'ready', document });
  if (loaded.status === 'blocked') throw new Error('Expected a ready document');
  expect(loaded.document.records[key].stats).toMatchObject({ attempts: 8, successes: 6 });
  expect(loaded.document.legacy.raw).toBe('{"अ":{"attempts":7,"successes":5}}');
  const newer = JSON.stringify({ ...document, version: 3 });
  expect(planRecognitionMigration(newer)).toMatchObject({ status: 'blocked', raw: newer });
  const mismatched = JSON.stringify({ ...document, records: { wrongKey: document.records[key] } });
  expect(planRecognitionMigration(mismatched)).toMatchObject({ status: 'blocked', raw: mismatched });
});

it('maps all 48 historical Alphabet records to canonical template IDs independently of catalog grouping', () => {
  expect(Object.keys(HISTORICAL_ALPHABET_PROGRESS_IDS)).toHaveLength(48);
  expect(new Set(Object.values(HISTORICAL_ALPHABET_PROGRESS_IDS)).size).toBe(48);
  for (const template of ALPHABET_CHARACTERS) {
    const raw = JSON.stringify({ [template.letter]: { attempts: 3, successes: 2 } });
    const plan = planRecognitionMigration(raw);
    if (plan.status === 'blocked') throw new Error('Expected a ready migration');
    expect(Object.keys(plan.document.records)).toEqual([recognitionProgressKey({ ...sanskrit, templateId: template.id })]);
  }
});

it('detects older-client snapshot changes without overwriting either copy', () => {
  const original = ' {"अ":{"attempts":7,"successes":5}} ';
  const changed = '{"अ":{"attempts":8,"successes":6}}';
  const plan = planRecognitionMigration(original);
  if (plan.status === 'blocked') throw new Error('Expected a ready document');
  const before = JSON.stringify(plan.document);
  expect(compareLegacySnapshot(plan.document, original)).toEqual({ status: 'unchanged' });
  expect(compareLegacySnapshot(plan.document, changed)).toEqual({ status: 'conflict', importedRaw: original, currentRaw: changed });
  expect(compareLegacySnapshot(plan.document, null)).toEqual({ status: 'conflict', importedRaw: original, currentRaw: null });
  expect(JSON.stringify(plan.document)).toBe(before);
});
