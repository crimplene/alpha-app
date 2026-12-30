# Version recognition progress independently of lesson and display text

Status: reviewed #112 direction and pre-release #141 store implementation, 30 December 2026. Builds on [ADR 0002](0002-learning-set-identity.md). No new writing-system content is published. [The original planner report](../reviews/issue-141-design-and-planner.md) preserves evidence for the earlier pure slice; [the store report](../reviews/issue-141-versioned-store.md) records the subsequent integration and its verification limits.

## Release stage and contract policy

User decisions, 30 December 2026, during the #112 review:

- This app is pre-release; breaking changes are currently acceptable. Keep asking about compatibility in future design/release reviews and revisit the policy before release.
- Future persisted formats and internal/external API contracts must be explicitly versioned and evolve through non-breaking schema changes. Prefer additive optional fields, compatible defaults and unknown-field tolerance. Preserve existing meanings and identity within a supported contract. Incompatible changes require a new version and an explicit migration/support policy. Consider future API consumers without introducing a speculative API.
- Do not automatically migrate existing Alphabet progress for this pre-release slice. Start the new versioned recognition store empty on first use, reload existing valid new-store records, and leave `flashcard-character-stats` untouched. Legacy totals will not appear in the new version. Failed reads and invalid/unsupported new-store data must not silently become empty progress.
- Legacy retention is temporary: the old store may be removed in a future cleanup after its recovery/support purpose ends and removal timing/affected versions are agreed. No removal date is set and no deletion is authorized now.
- Automatic migration, user-facing recovery/reset, downgrade handling and pending/failed-save feedback are release preparation, tracked in [#177](https://github.com/crimplene/alpha-app/issues/177), not pre-release completion gates. Their final behavior remains undecided. Preserve existing error/retry behavior and storage integrity.

The user confirmed this as the #112 architecture basis for #141 implementation. The earlier requirement for lossless migration before pre-release activation is superseded. This agreement does not close tracker issues or verify implementation by itself.

## Identity and ownership

Recognition progress belongs to `(recognition, languageId, learningSetId, templateId)`. Encode the tuple as JSON; IDs are exact opaque nonempty strings. No normalization, glyph equality, romanisation, lesson title/index or script-only grouping establishes shared progress. Recognition remains separate from writing mastery. Companion Kana sets remain independent.

`recognitionIdentity.ts` owns the key. The selected learning set supplies its explicit language/set scope to the Flashcard hook; the question's stable template ID completes it. Review scheduling, question progress and persisted answers all use the same key. Session ownership includes both the eligible pool and scope, so switching scope cannot reuse feedback or counters from a previous scope. Lesson moves/repeated membership and edited display content do not change progress identity.

The pure scheduler accepts opaque keys. `flashcardProgress.ts` exposes one coordinator for the app; UI sessions never save whole snapshots themselves. `createRecognitionProgress(storage)` is the test seam for lifecycle and failure checks, not an invitation to create multiple production writers.

## Active pre-release storage contract

The active AsyncStorage key is `recognition-progress-v2`. Its tagged document has format `alphappa-recognition-progress`, version `2`, identity-keyed `records` containing explicit identity and statistics, and `legacy` metadata. See [the schema](../data-schema.md#active-version-2-recognition-document) for full fields and examples.

An absent new key yields an empty view without reading legacy storage. The first answer writes the new document. Fresh documents use `legacy: { raw: null, unresolved: [] }`; this does not attest that the legacy key is absent. No automatic import, legacy comparison or downgrade reconciliation runs. Existing version-2 records and any retained legacy metadata survive reload; unresolved migration diagnostics reject activation through this live interface.

The strict versioned decoder checks the format/version, identity/key agreement, finite valid statistics, optional schedule fields and legacy metadata. Invalid/newer documents reject instead of being replaced. Supported additive fields at document, record and statistics level survive updates. The old legacy helper remains for historical tests/tools; application sessions no longer call it.

## Queue, retries and persistence guarantees

Reads and answers share one process-wide queue. Answers publish optimistically as before, while queued storage operations load current versioned records, apply pending answers, validate encoded output, write and verify exact read-back bytes. Failed reads/writes/read-back reject and retain pending answers in memory.

A write can commit even when confirmation fails. The coordinator retains the exact candidate bytes, prior bytes and included pending count until the next read. Matching candidate bytes acknowledge those attempts before replay; unchanged prior bytes allow retry; a different document blocks overwrite. Answers arriving during a save remain queued and visible. On process restart, committed records reload once; uncommitted in-memory answers are not crash-durable. Existing UI load/save errors remain; no new save-status or recovery flow is added.

The JavaScript queue protects mounted sessions sharing this instance. AsyncStorage reads/writes and read-back are not a cross-process compare-and-swap, a hardware durability guarantee, or protection against an unrelated writer racing after verification. Multi-client synchronization and downgrade recovery are outside this pre-release slice.

## Retained migration planner — future use

`planRecognitionMigration` remains a pure preview with no storage I/O. A fixed 48-letter historical alias table maps exact legacy Alphabet keys to immutable Sanskrit/Devanāgarī template IDs independently of editable catalog text. Valid fields/extensions and original raw bytes are retained. Unknown/invalid/ambiguous/colliding records require review; malformed/unsupported documents block planning. No histories are guessed, duplicated or merged.

`compareLegacySnapshot` retains both raw snapshots on a conflict. Neither function runs as part of live initialization. The previous recovery proposal remains future design: retain originals, validate/read-back before publication, detect older-client changes, explicitly resolve conflicts and do not claim two-way downgrade synchronization. #177 must settle supported versions, reconciliation/reset choices and release-facing behavior before that work ships.

## Required verification and evidence

| Interface / level | Coverage |
| --- | --- |
| Identity, catalog and scheduling / pure module | Independent languages/sets/variants; exact opaque keys; renamed display content; repeated membership and moves; unchanged scheduling. |
| Live coordinator + storage / integration | Empty initialization despite legacy data; untouched legacy bytes; supported reload and unsupported/malformed rejection; failed reads/writes/read-back; committed-but-unconfirmed writes; retry without duplicate attempts; delayed writes and concurrent sessions; additive-field preservation. |
| Hook, activity and router / rendered simulated interaction | Correct totals/due queues per identity; same-glyph isolation; scope/pool changes; feedback/mixed/review/deadline/foreground/re-entry behavior; existing load/save errors and retries. |
| Actual app / native | Isolated named device with seeded legacy data and absent new store; first answer starts at one; seeded new progress loads; answer, real app restart and exactly one persisted additional attempt with unchanged legacy bytes. Record platform gaps explicitly. |
| Future release migration/recovery | Planner collisions/invalid fields/version/reload/idempotence; upgrade/downgrade conflicts; recovery UI and save-status cases in #177. Existing planner tests do not verify live migration. |

Run lint and typecheck. Keep Jest, actual native execution, browser checks and historical evidence distinct. No workspace sizing/control placement changes are part of this storage slice. Enlarged-text and screen-reader work stays deferred. Preserve the user's LAN Metro session.
