# Application data schema

Recorded 30 December 2026. This is the data dictionary and logical schema for the current application and the active versioned recognition store and retained migration planner. There is no relational database: content is bundled TypeScript data, learner preferences/progress use AsyncStorage, and activity state lives in memory. The diagrams describe relationships, not database tables or enforced foreign keys.

The linked TypeScript definitions and validators are authoritative for executable behavior. Update this reference when their fields, identity rules or storage formats change. Decisions and rollout history belong in [ADR 0001](adr/0001-share-the-tracer-across-writing-experiences.md), [ADR 0002](adr/0002-learning-set-identity.md) and [ADR 0003](adr/0003-recognition-progress-migration.md).

## Contract evolution policy

The app is currently pre-release; breaking changes are acceptable, with compatibility revisited explicitly during design and release reviews. This does not itself authorize data deletion or a reset. Future persisted formats and internal/external API contracts must be versioned and evolve through non-breaking schema changes; incompatible changes require a new version and an agreed migration/support policy. See [the recorded decision](adr/0003-recognition-progress-migration.md#release-stage-and-contract-policy). No API is introduced by this policy; the active storage contract and retained migration planner are distinguished below.

User-facing progress recovery/reset and pending/failed-save feedback are release backlog scope in [#177](https://github.com/crimplene/alpha-app/issues/177), not pre-release gates. Their behavior remains undecided; no persisted format or reset behavior changes through this deferral.

Automatic import of existing Alphabet progress is excluded from the pre-release #141 slice (user decision, 30 December 2026). The migration planner remains an inactive implementation for future use. The approved new-store direction is empty recognition progress on first use, without importing legacy totals, while leaving the legacy store untouched. Existing valid new-store data must reload; failed reads and invalid/unsupported documents must not be treated as absence. Legacy retention is temporary: eventual removal is allowed once its recovery/support purpose ends and removal timing/affected versions are explicitly agreed. No deletion date is set. The pre-release versioned store is now wired into the application as described below. The legacy key is retained and untouched; it is no longer used by application sessions.

## Implementation status

| Area | Status | Definition / owner |
| --- | --- | --- |
| Languages, scripts and learning sets | Bundled, active | [writingSystems.ts](../writingSystems.ts) |
| Templates, sources and ordered membership | Bundled, active | [characterCatalog.ts](../characterCatalog.ts), [lessonCatalog.ts](../lessonCatalog.ts) |
| Activity eligibility and reviewed-publication validation | Active functions; no publishing UI | [activityPools.ts](../activityPools.ts) |
| Letter-keyed recognition statistics | **Retained legacy format; no live session reads/writes** | [flashcardStats.ts](../flashcardStats.ts), [flashcardScheduling.ts](../flashcardScheduling.ts) |
| Identity-keyed version-2 recognition document | **Active saved format; empty first-use initialization** | [recognitionProgress.ts](../recognitionProgress.ts), [recognitionIdentity.ts](../recognitionIdentity.ts), codec in [recognitionProgressMigration.ts](../recognitionProgressMigration.ts) |
| Appearance and drawing preferences | Saved, active | [appearancePreferences.ts](../appearancePreferences.ts), [drawingPreferences.ts](../drawingPreferences.ts) |
| Selection, questions, scores and learner ink | In memory; not saved attempts/history | Writing/Flashcard hooks and tracer |

## Bundled content relationships

```mermaid
erDiagram
    LANGUAGE ||--o{ LEARNING_SET : identifies_language
    SCRIPT ||--o{ LEARNING_SET : identifies_script
    LEARNING_SET ||--o{ CONTENT_SOURCE : contains
    CONTENT_SOURCE ||--o{ CONTENT_GROUP : orders
    CONTENT_GROUP ||--o{ MEMBERSHIP : orders
    CHARACTER_TEMPLATE ||--o{ MEMBERSHIP : referenced_by
    CHARACTER_TEMPLATE ||--|| GUIDE_ARTWORK : supplies
    CHARACTER_TEMPLATE ||--o| STROKE_ORDER : optionally_supplies
```

`Language`, `Script` and `Learning Set` IDs are registry keys; their values do not contain a second `id` field. The current registry contains Sanskrit, Devanāgarī and `sanskrit-devanagari`. Future candidates are not registered merely because they appear in planning documents.

| Entity | Fields | Identity / constraints |
| --- | --- | --- |
| Language | Registry key; `name: string` | Language differs from script. |
| Script | Registry key; `name: string`, `textDirection: 'ltr'` in the current registry | This is text direction, not stroke direction or app layout. No general RTL/vertical engine is implemented. |
| Learning Set | Registry key; `name`, `languageId`, `scriptId`, `iconText`: strings | Language/script IDs reference the registries. `iconText` is display text, not authored vector artwork. |
| Content Source | Source key; `learningSetId`, `title`, `subtitle`, `hasLessons`, ordered `groups` | Current keys: `alphabet`, `matras`, `virama`, `samyuktakshara`, `words`. Sources are categories within the learning set, not separate languages/scripts. |
| Content Group / Lesson | `id: string`, `title: string`, ordered `templateIds: readonly string[]` | Only a source with `hasLessons: true` exposes these groups as selectable lessons. Other groups are display headings. |
| Membership | Group/lesson ID, template ID, position in `templateIds` | Position is represented by array order, not an independently stored row. One template may be referenced by several lessons; repeated IDs within one lesson are rejected. |
| Character Template | Shape below | Nonempty globally unique `id`; independent of editable glyph/prompt or lesson placement. |

The lesson catalog rejects duplicate/empty template or group IDs, unknown references and duplicate membership within a group. It freezes copied lesson records and membership arrays. Current source declarations still group authored templates for convenience; runtime groups expose ID membership and a resolved `characters` array referencing canonical template objects.

The current startup catalog contains each template once. The generic membership module supports repeated membership; copying the same template into several original authoring arrays would instead create duplicate template definitions and be rejected.

### Character Template and artwork

```ts
type CharacterTemplate = {
  id: string;
  letter: string;           // Displayed written form; may be a word/conjunct.
  transliteration: string;  // Current romanised name/prompt/answer text.
  artwork: GuideArtwork;
  strokeOrder?: StrokeOrder;
  components?: string;     // Display explanation, not composition instructions.
};

type GuideArtwork =
  | { kind: 'vector'; outline: { aspectRatio: number; path: string } }
  | { kind: 'text'; text: string; widthScale: number; heightScale: number };

type StrokeOrder = readonly {
  path: string;
  arrow: string;
  label: { x: number; y: number };
}[];
```

Source: [characterGuideArtwork.ts](../characterGuideArtwork.ts). Vector `path`, stroke `path` and `arrow` are SVG path strings. Stroke coordinates use the outline's viewBox. Artwork and optional stroke order are separate: an outline does not establish that a sequence is authored/reviewed. Text artwork remains a supported type/path; that does not mean current catalog entries require it.

Examples of stable template IDs: `alphabet:a`, `virama:ka`, `samyuktakshara:kṣa`, `words:karma`. Existing IDs are preserved. Future catalog IDs should include learning-set identity. The template itself currently has no `languageId`, `scriptId` or `learningSetId` field: ownership resolves through its catalog source, not by parsing its ID or display text.

### Selection and activity pools

```ts
type ContentSelection = {
  learningSetId: LearningSetId;
  source: CharacterSource;
  lessonId?: string;
};

type Activity = 'practice' | 'quiz' | 'flashcards';
type ActivityItem = {
  template: CharacterTemplate;
  reviewedFor: readonly Activity[];
};
```

`resolveTemplateSelection(templateId, lessonId?)` returns the template, source, learning-set ID, optional stable lesson ID and a legacy numeric `lesson` coordinate. Numeric coordinates are a picker adapter, not durable lesson identity. When membership is repeated, pass the selected lesson ID; unconstrained resolution retains the legacy first-match policy. The writing hook holds selected `{ id, lessonId? }` in memory.

Resolved pools contain separate `practice`, `quiz` and `flashcards` arrays. IDs count once. Current eligibility requires usable guide data; Quiz/Flashcards also require nonempty written form and prompt/answer text. Writing Quiz excludes ambiguous romanised prompts. Flashcards excludes ambiguous same-glyph targets and presents distinct answer choices; different forms can share an answer while retaining independent identity. Display uniqueness uses NFC plus trimming, not inferred linguistic equivalence.

Ordinary reviewed publication requires three distinct eligible reviewed items for every advertised activity, plus three distinct valid Flashcard answers. Runtime subsets may be smaller: Quiz supports one item with Next disabled; Flashcards requires at least two distinct valid answers. Empty/unavailable pools never borrow another selection. See the [operational minimum](agents/lesson-operational-minimum.md).

Existing support is grandfathered separately from `reviewedFor`: Alphabet supports all three activities; other current sources support tracing. The [current pool audit](reviews/evidence/issue-142/catalog-audit.json) does not retrospectively certify linguistic review. There is no stored published-lesson or review-history table, publication timestamp, prompt-alias table or automatic publishing pipeline.

## Current persistent storage

AsyncStorage keys and their exact string value formats:

| Key | Stored string | Reader / writer |
| --- | --- | --- |
| `recognition-progress-v2` | Tagged version-2 JSON document with identity-keyed records | `createRecognitionProgress` through the singleton in `flashcardProgress.ts` |
| `flashcard-character-stats` | Retained legacy JSON object mapping display letters to statistics | Legacy helpers remain in `flashcardStats.ts`; live sessions never read/write this key |
| `drawing-preferences` | JSON object containing drawing preferences | `loadDrawingPreferences` / `saveDrawingPreferences` |
| `app-theme` | Plain string `light` or `dark`, **not JSON-quoted** | `loadAppTheme` / `saveAppTheme` |

There are no other production AsyncStorage keys in the current code. Content registries, lesson membership, selected content, Quiz history, session scores and learner drawings are not stored in these keys.

### Retained legacy recognition statistics

```ts
type CharacterFlashcardStats = {
  attempts: number;
  successes: number;
  reviewLevel?: number;
  dueAt?: string;
  lastReviewedAt?: string;
  consecutiveCorrect?: number;
};
type FlashcardStats = Record<string, CharacterFlashcardStats>;
```

Retained legacy example:

```json
{
  "अ": {
    "attempts": 7,
    "successes": 5,
    "reviewLevel": 3,
    "dueAt": "2027-01-06T10:00:00.000Z",
    "lastReviewedAt": "2026-12-30T10:00:00.000Z",
    "consecutiveCorrect": 2
  }
}
```

The retained legacy helper requires numeric nonnegative counts with `successes <= attempts`. Valid optional review levels are integers from 0 to 5; consecutive-correct counts are nonnegative integers; dates are strings accepted by `Date.parse`. Invalid mandatory records are omitted from the returned view; invalid optional fields and unknown fields are omitted by this legacy reader. Malformed JSON or a non-object root returns an empty view; that read does not overwrite the source. These are the current reader's checks, not a claim that it enforces a stricter database schema. In particular, the migration planner additionally checks that counts are finite and retains extensions/original data rather than applying legacy-reader projection.

The scheduler uses opaque string keys. **Live consumers now supply encoded recognition identity**, including language, learning set and stable template ID; display letters remain answer/feedback content only. A correct answer increments attempts/successes and advances review level, capped at 5; intervals are 1, 3, 7, 14 and 30 days. An incorrect answer resets the level/consecutive-correct count and schedules a retry after ten minutes.

[flashcardProgress.ts](../flashcardProgress.ts) exposes one application-wide coordinator created by [recognitionProgress.ts](../recognitionProgress.ts), which owns the serialized queue, pending attempts and subscribers. Scheduling is pure. Statistics are recognition history, not evidence of writing mastery; per-session Success/Failure totals are separate transient data.

### Drawing and appearance preferences

```ts
type DrawingPreferences = {
  inkColor: string;
  penWidth: number;
  showStrokeOrder: boolean;
};
type AppTheme = 'light' | 'dark';
```

| Field | Accepted values | App default |
| --- | --- | --- |
| `inkColor` | `#27312D`, `#4577A8`, `#C45B4D`, `#548267`, `#C18A35` | `#27312D` (Charcoal) |
| `penWidth` | `2`, `4`, `7` | `4` (Medium) |
| `showStrokeOrder` | Boolean | `true` |
| `appTheme` | `light`, `dark` | `light` |

Drawing-preference reads return valid fields only; missing/invalid fields use the app defaults in [usePreferences.ts](../usePreferences.ts). Theme reads select `dark` only for the exact stored string, otherwise `light`. These preferences do not contain selected tool, content selection or saved ink.

## Active version-2 recognition document

The active key is `recognition-progress-v2`. An absent key gives an empty recognition view without consulting legacy storage; the first answer writes the document. An existing supported document reloads its counts and scheduling. Invalid JSON, invalid identity/statistics, unsupported versions, failed reads and unresolved migration diagnostics reject loading/saving rather than becoming empty progress. Existing UI error/retry handling is preserved; expanded recovery and save-status presentation remain release backlog #177.

`legacy` is retained in the version-2 contract for compatibility with the earlier planner. Fresh pre-release documents use `{ raw: null, unresolved: [] }`; this is not a claim that legacy storage is absent or that it was inspected. No automatic import or downgrade reconciliation runs. If an existing valid document carries retained legacy bytes, writes preserve them. The old store remains untouched until a separately agreed retirement.

The coordinator validates encoded data before writing and checks exact read-back bytes. During the running process it retains pending answers after failures. If a write committed but its confirmation failed, a subsequent operation recognizes that exact candidate before replaying pending answers. A conflicting document during an unconfirmed write blocks overwrite. A new process reloads committed records once; in-memory attempts that never reached storage are not crash-durable. The queue serializes mounted sessions in this JavaScript process; it is not a cross-process transaction or synchronization protocol.

```ts
type RecognitionIdentity = {
  languageId: string;
  learningSetId: string;
  templateId: string;
};

// Exact opaque IDs; exclude lesson, glyph, romanisation and app layout.
const recordKey = JSON.stringify([
  'recognition', identity.languageId, identity.learningSetId, identity.templateId,
]);

type RecognitionProgressDocument = {
  format: 'alphappa-recognition-progress';
  version: 2;
  records: Record<string, {
    identity: RecognitionIdentity;
    stats: CharacterFlashcardStats & Record<string, unknown>;
  }>;
  legacy: {
    raw: string | null;
    unresolved: {
      legacyKey: string;
      reason: 'unmapped-key' | 'ambiguous-source' |
              'target-collision' | 'invalid-statistics';
    }[];
  };
};
```

Each identity field must be a nonempty string; IDs are not normalized. A record's object key must match its encoded identity. Different languages/learning sets remain independent even when glyphs or answers coincide. Moving a template between lessons does not change its key.

Illustrative active document:

```json
{
  "format": "alphappa-recognition-progress",
  "version": 2,
  "records": {
    "[\"recognition\",\"sanskrit\",\"sanskrit-devanagari\",\"alphabet:a\"]": {
      "identity": {
        "languageId": "sanskrit",
        "learningSetId": "sanskrit-devanagari",
        "templateId": "alphabet:a"
      },
      "stats": { "attempts": 7, "successes": 5 }
    }
  },
  "legacy": {
    "raw": null,
    "unresolved": []
  }
}
```

The shared decoder requires finite valid counts and valid optional schedule fields. Active writes preserve unknown document, identity, record and statistic fields, including when the scheduler updates an existing record. In an explicitly generated migration preview, `legacy.raw` retains the complete original string, including formatting, extensions and unresolved records. The fixed [historical alias table](../legacyAlphabetProgressIds.ts) maps 48 exact legacy Alphabet letters to their existing Sanskrit/Devanāgarī IDs. It must not be regenerated from editable glyphs, or extended to copy Sanskrit history into another language/set by inference.

### Retained migration planner — inactive

`planRecognitionMigration` remains a pure future-migration tool. The live store uses its strict versioned decoder, never its legacy-import path. The planner returns one of:

| Status | Payload | Meaning |
| --- | --- | --- |
| `ready` | `document` | Proposal has no unresolved source records; **not proof that storage activation occurred**. |
| `needs-review` | `document` | Original data retained with unresolved diagnostics; no guessing/automatic merging. |
| `blocked` | Original `raw`, explanatory `reason` | Malformed/unsupported input or invalid mapping; no replacement empty document. |

Replanning a recognized valid version-2 document preserves its canonical records and imported snapshot. Unsupported versions or identity/key mismatches are blocked. `compareLegacySnapshot` reports `unchanged` or `conflict` with both imported/current snapshots. It does not reconcile old/new histories or write a rollback.

[ADR 0003](adr/0003-recognition-progress-migration.md) records the reviewed pre-release contract and deferred release decisions. The planner has no storage I/O and is not invoked for live initialization or automatic migration. See [the store implementation report](reviews/issue-141-versioned-store.md) for automated and actual native evidence and their limits.

## Transient runtime data and absent models

| Data | Current owner | Lifetime / meaning |
| --- | --- | --- |
| Content selection and attempt ID | `useWritingAttempt` | Selected template/lesson; fresh attempts on relevant transitions. No persisted last selection. |
| Quiz session | `useWritingQuiz` | Ordered prompt history, current index and answer visibility; no saved Quiz attempts or mastery score. |
| Flashcard session | `flashcardSession` / `useFlashcardSession` | Eligible pool, current question/options/answer, session score, review/mixed mode, review snapshot/time. Saving an answer updates statistics, not a stored session. |
| Learner ink | `useTracerInk` | Stroke IDs, colour/width, dot/path geometry and source frame for reprojection. Marks are not saved to AsyncStorage. |
| Native layout/ink captures | `test-support/native-layout` | Opt-in development evidence, not a learner history model; see the [native run guide](agents/native-layout-tests.md). |

No separate persisted form/composition entity, lesson completion record, writing-mastery record, cross-set correspondence table, account/sync model or saved drawing history is implemented. Those concepts must not be inferred from the schema diagrams or future-content backlog.
