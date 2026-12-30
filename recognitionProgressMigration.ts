import { HISTORICAL_ALPHABET_PROGRESS_IDS } from './legacyAlphabetProgressIds';
import { REVIEW_INTERVAL_DAYS, type CharacterFlashcardStats } from './flashcardScheduling';

import { recognitionProgressKey, type RecognitionIdentity } from './recognitionIdentity';
export { recognitionProgressKey, type RecognitionIdentity } from './recognitionIdentity';

export type LegacyProgressMapping = {
  legacyKey: string;
  identity: RecognitionIdentity;
};

type MigrationIssue = {
  legacyKey: string;
  reason: 'unmapped-key' | 'ambiguous-source' | 'target-collision' | 'invalid-statistics';
};
export type RecognitionProgressDocument = {
  format: 'alphappa-recognition-progress';
  version: 2;
  records: Record<string, { identity: RecognitionIdentity; stats: CharacterFlashcardStats & Record<string, unknown> }>;
  legacy: { raw: string | null; unresolved: MigrationIssue[] };
};
export type RecognitionMigrationPlan =
  | { status: 'blocked'; raw: string | null; reason: string }
  | { status: 'ready' | 'needs-review'; document: RecognitionProgressDocument };

const historicalMapping: readonly LegacyProgressMapping[] = Object.entries(HISTORICAL_ALPHABET_PROGRESS_IDS)
  .map(([legacyKey, templateId]) => ({
    legacyKey, identity: { languageId: 'sanskrit', learningSetId: 'sanskrit-devanagari', templateId },
  }));

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function isStatistics(value: unknown): value is CharacterFlashcardStats & Record<string, unknown> {
  if (!isRecord(value)) return false;
  const { attempts, successes } = value;
  if (typeof attempts !== 'number' || !Number.isFinite(attempts) || attempts < 0 ||
      typeof successes !== 'number' || !Number.isFinite(successes) || successes < 0 || successes > attempts) return false;
  if ('reviewLevel' in value && (!Number.isInteger(value.reviewLevel) || Number(value.reviewLevel) < 0 || Number(value.reviewLevel) > REVIEW_INTERVAL_DAYS.length)) return false;
  if ('consecutiveCorrect' in value && (!Number.isInteger(value.consecutiveCorrect) || Number(value.consecutiveCorrect) < 0)) return false;
  return ['dueAt', 'lastReviewedAt'].every((field) => !(field in value) ||
    typeof value[field] === 'string' && !Number.isNaN(Date.parse(value[field])));
}

function isIdentity(value: unknown): value is RecognitionIdentity {
  return isRecord(value) && ['languageId', 'learningSetId', 'templateId'].every((field) =>
    typeof value[field] === 'string' && Boolean(value[field].trim()));
}

function isDocument(value: Record<string, unknown>): value is RecognitionProgressDocument {
  if (value.version !== 2 || !isRecord(value.records) || !isRecord(value.legacy) ||
      !(value.legacy.raw === null || typeof value.legacy.raw === 'string') || !Array.isArray(value.legacy.unresolved)) return false;
  return Object.entries(value.records).every(([key, record]) => isRecord(record) &&
    isIdentity(record.identity) && recognitionProgressKey(record.identity) === key && isStatistics(record.stats)) &&
    value.legacy.unresolved.every((issue) => isRecord(issue) && typeof issue.legacyKey === 'string' &&
      ['unmapped-key', 'ambiguous-source', 'target-collision', 'invalid-statistics'].includes(String(issue.reason)));
}

/** Decode only the versioned contract; never interpret input as legacy progress. */
export function decodeRecognitionProgress(raw: string): RecognitionProgressDocument {
  const parsed: unknown = JSON.parse(raw);
  if (!isRecord(parsed) || parsed.format !== 'alphappa-recognition-progress' || !isDocument(parsed)) {
    throw new Error('Unsupported or invalid recognition progress document.');
  }
  return parsed;
}

/** Pure preview only: callers own storage, activation and recovery decisions. */
export function planRecognitionMigration(
  raw: string | null,
  mapping: readonly LegacyProgressMapping[] = historicalMapping,
): RecognitionMigrationPlan {
  let parsed: unknown;
  try { parsed = raw === null ? {} : JSON.parse(raw); }
  catch { return { status: 'blocked', raw, reason: 'Invalid JSON; original data retained.' }; }
  if (!isRecord(parsed)) return { status: 'blocked', raw, reason: 'Invalid progress document; original data retained.' };
  if (parsed.format === 'alphappa-recognition-progress') {
    if (!isDocument(parsed)) return { status: 'blocked', raw, reason: 'Unsupported or invalid versioned progress; original data retained.' };
    return { status: parsed.legacy.unresolved.length ? 'needs-review' : 'ready', document: parsed };
  }

  const records: RecognitionProgressDocument['records'] = Object.create(null);
  const unresolved: MigrationIssue[] = [];
  const bySource = new Map<string, Map<string, RecognitionIdentity>>();
  for (const target of mapping) {
    if (!isIdentity(target.identity)) return { status: 'blocked', raw, reason: 'Invalid migration mapping; original data retained.' };
    const candidates = bySource.get(target.legacyKey) ?? new Map<string, RecognitionIdentity>();
    candidates.set(recognitionProgressKey(target.identity), { languageId: target.identity.languageId, learningSetId: target.identity.learningSetId, templateId: target.identity.templateId });
    bySource.set(target.legacyKey, candidates);
  }
  const targetSources = new Map<string, string[]>();
  for (const legacyKey of Object.keys(parsed)) {
    const candidates = bySource.get(legacyKey);
    if (candidates?.size !== 1) continue;
    const key = candidates.keys().next().value!;
    targetSources.set(key, [...(targetSources.get(key) ?? []), legacyKey]);
  }
  for (const [legacyKey, stats] of Object.entries(parsed)) {
    const candidates = bySource.get(legacyKey);
    if (!candidates?.size) { unresolved.push({ legacyKey, reason: 'unmapped-key' }); continue; }
    if (candidates.size > 1) { unresolved.push({ legacyKey, reason: 'ambiguous-source' }); continue; }
    const [key, identity] = candidates.entries().next().value!;
    if (targetSources.get(key)!.length > 1) { unresolved.push({ legacyKey, reason: 'target-collision' }); continue; }
    if (!isStatistics(stats)) { unresolved.push({ legacyKey, reason: 'invalid-statistics' }); continue; }
    records[key] = { identity, stats };
  }
  return {
    status: unresolved.length ? 'needs-review' : 'ready',
    document: { format: 'alphappa-recognition-progress', version: 2, records, legacy: { raw, unresolved } },
  };
}

/** Detect downgrade/older-client writes; never reconcile competing snapshots here. */
export function compareLegacySnapshot(document: RecognitionProgressDocument, currentRaw: string | null) {
  return currentRaw === document.legacy.raw
    ? { status: 'unchanged' as const }
    : { status: 'conflict' as const, importedRaw: document.legacy.raw, currentRaw };
}
