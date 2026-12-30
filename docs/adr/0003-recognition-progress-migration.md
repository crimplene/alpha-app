# Version recognition progress independently of lesson and display text

Status: design and pure migration-planner slice for #141, 30 December 2026. Live storage activation is a subsequent slice. Builds on ADR 0002; no new writing-system content is published.

## Identity and ownership

Recognition progress belongs to `(recognition, languageId, learningSetId, templateId)`. Encode that tuple with JSON rather than joining user/content IDs with a separator. IDs are exact opaque strings: no Unicode normalization, case folding, transliteration, glyph matching, lesson title/index or script-only grouping establishes shared progress. Recognition is a separate activity from writing and must not establish writing mastery. Companion Kana sets remain independent even when answers coincide.

The existing pure scheduling rules already accept opaque string keys. They can operate on these keys without a new scheduler. The canonical progress coordinator remains the only future writer; UI sessions must not independently migrate or save whole snapshots.

## Migration document and preview

Use a version-2 envelope tagged `alphappa-recognition-progress`, with canonical keyed records containing explicit identity and statistics. Preserve the entire original legacy JSON string (including whitespace and unrecognized fields) as `legacy.raw`. A fixed historical table maps only the 48 currently supported legacy Alphabet letters to their immutable Sanskrit/Devanāgarī template IDs. This table is independent of the editable content catalog and must not be regenerated when glyphs or prompts change.

A pure planner accepts a serialized snapshot (or absent storage), returns a proposed envelope and `ready`/`needs-review`, or returns `blocked` with the unchanged source for malformed/unsupported formats. It performs no storage operations. The version-2 decoder validates identity/key agreement, statistics and retained-source metadata. Replanning/reloading a valid version-2 document preserves its records and original legacy snapshot, rather than importing the source twice.

Known valid records preserve attempts, successes, review level, deadlines, review time, consecutive-correct count and additional fields. Unmapped source keys, ambiguous source mappings, multiple source records claiming the same identity, and malformed statistics remain in the original snapshot with explicit diagnostic reasons; do not normalize variants, duplicate a legacy record into several learning sets, merge counts or guess a winning record. Any such diagnostic makes the plan `needs-review`. Invalid documents block planning rather than silently becoming empty progress.

## Rollback and older-client compatibility

Keep the existing `flashcard-character-stats` key and its raw bytes untouched during preview. A future version-2 storage key must be separate, and the original snapshot stays embedded in the new document as an additional recovery copy. Never overwrite or remove unknown existing data or a newer envelope version.

Rollback is snapshot availability, not an automatic two-way merge. A pure snapshot check compares the current legacy bytes with the imported bytes. Changed legacy data is a conflict; retain both copies and require explicit reconciliation. A downgraded app can still read/write its old key, but it cannot see new identity-keyed progress. Keep the version-2 document during downgrade; on upgrade detect legacy changes before enabling writes. Do not promise synchronized progress across old/new versions, sum snapshots, choose the larger count or use last-write-wins: those approaches can duplicate attempts or overwrite a correct schedule.

The delivered planner does not activate this policy in the running app. Activation needs a concrete coordinator/recovery interface and tests below. A new live storage format must not ship by merely importing the planner from a screen.

## Subsequent activation protocol and required coverage

The single coordinator must serialize loading, preview, verification, activation and attempts within its existing queue. Read legacy and any existing version-2 data before planning. An existing valid version-2 document owns the canonical state; never recreate it from stale legacy data. Re-read legacy bytes before activation, compare the candidate with its encoded/read-back version, and verify durable storage before publishing a migrated snapshot. Failed writes/read-back must leave legacy usable and retain queued attempts. Migration retries must not reapply attempts. Resolve unknown/ambiguous records explicitly before activation; multi-process/older-client concurrency is not solved by a JavaScript queue or AsyncStorage's individual-key operations.

Before activation, agree the user-facing conflict/recovery behavior and whether downgrade is supported beyond retaining both snapshots. Required interfaces and tests:

| Interface / level | Required cases |
| --- | --- |
| Identity + scheduling / pure module | Same glyph or answer in different languages/sets; variants with distinct IDs; renamed forms; repeated lesson membership and moves; delimiter-containing IDs; independent recognition counters and unchanged scheduling. |
| Planner + codec / pure module | Exact historical mapping; all schedule fields and unknown data retained; empty storage; malformed JSON/root/stats; unknown keys; one-to-many and many-to-one mappings; unsupported versions; identity/key mismatch; serialization/reload; idempotence and snapshot conflicts. |
| Coordinator + storage / integration, before activation | Failed read/write/read-back; interrupted migration; retry without duplicate attempts; simultaneous mounted sessions; queued answers during migration; version-2 reload without reimport; changed legacy data after downgrade; no partial publication or destructive recovery. Reuse existing coordinator failure/concurrency tests and extend them for the new format. |
| Actual app / native, before activation | Seed legacy progress on a named device, load migrated counts/due review, answer, perform a real app restart, verify exactly one persisted new attempt and unchanged legacy recovery bytes. Repeat platform coverage; browser/Jest does not prove device persistence. |

Only the first two rows are in this pure-planner slice. Existing live storage/coordinator tests remain applicable to the unchanged app, but are not evidence that version-2 storage activation works. Enlarged-text and screen-reader work remains deferred. Keep the running Expo LAN server available for the user's current device session.
