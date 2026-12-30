# Version recognition progress independently of lesson and display text

Status: design and pure migration-planner slice for #141, 30 December 2026. Live storage activation is a subsequent slice. Builds on ADR 0002; no new writing-system content is published.

## Release stage and contract policy

User decision, 30 December 2026, during the #112 architecture review: this app is pre-release, and breaking changes are currently acceptable. Older pre-release format compatibility and downgrade support are not automatic release gates. Keep compatibility as an explicit question in future design/release reviews; revisit this tolerance before release. This does not authorize deleting existing progress, choosing a reset policy, or activating migration.

Future persisted formats and any internal/external API contracts must have explicit versions and evolve through non-breaking schema changes. Prefer additive optional fields, compatible defaults and tolerance for unknown fields, retaining existing field meanings and identity rules within a supported version. Incompatible changes require a new contract version and an explicit migration/support decision. Consider possible future API consumers without introducing a speculative API now.

The preservation and conflict mechanisms below describe the existing planner and earlier activation proposal. They remain implemented evidence, but their full downgrade/reconciliation scope is not automatically required for the pre-release activation slice. The current review must still settle that slice's recovery behavior, persistence guarantees and treatment of existing data. The user's release-stage decision does not answer the pending blocked-migration or save-feedback questions.

Follow-up user decision, 30 December 2026: defer the proposed user-facing progress recovery/reset flow and pending/failed-save feedback to release preparation, tracked in [#177](https://github.com/crimplene/alpha-app/issues/177). These are not pre-release completion gates. The questions about confirmed reset and save-status presentation remain unresolved for release; do not interpret the deferral as approval of either proposal. Storage integrity and honest persistence guarantees remain requirements for any activated implementation. The activation proposal below must be scoped accordingly rather than reinstating the deferred UI as a prerequisite.

Further user decision, 30 December 2026: do not include automatic migration of existing Alphabet progress in the pre-release #141 slice. Retain the pure planner and its evidence for future migration work. The earlier lossless migration/activation protocol below is a future design, not the current pre-release delivery requirement. This decision does not itself choose whether a new store starts empty, authorize removing the old store, or settle the learner-facing transition; agree those separately before changing live storage.

New-store initialization decision, 30 December 2026: on first use of the pre-release versioned recognition store, start with empty recognition progress and leave `flashcard-character-stats` untouched. Do not automatically import the legacy counts; they will not appear in the new version's totals. Retain the old records for possible future recovery. Empty initialization applies only when the new store is absent: an existing valid new store must reload its progress, and unreadable, invalid or unsupported new-store data must not silently become an empty store. This is an approved implementation direction, not active behavior; the app still uses legacy storage today.

Legacy-retirement decision, 30 December 2026: retaining the legacy store is temporary. It may be removed in a future cleanup once its recovery/support purpose has ended and the removal timing and affected versions are explicitly agreed. This records permission for eventual retirement, not deletion now; no removal date is set.

Review agreement, 30 December 2026: the user confirmed this pre-release direction as the #112 architecture basis for #141 implementation. No further product decisions were identified for that bounded slice. Versioned store/coordinator integration remains unimplemented and requires meaningful storage failure, retry, concurrency and native restart/persistence verification. Recording agreement does not authorize or claim issue closure or live activation.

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
