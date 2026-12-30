# #141 — recognition identity and migration-planner slice

30 December 2026. Following #142, the user requested the next task in the shared-model sequence. This slice delivers [ADR 0003](../adr/0003-recognition-progress-migration.md), a fixed historical alias table, a pure migration planner/decoder, and a legacy-snapshot conflict check. It does not activate a new storage format. #141 remains open for coordinator integration, recovery behavior and actual-device persistence evidence.

## Delivered behavior

`recognitionProgressKey` encodes explicit language, learning-set and template identity together with recognition activity. Display glyph, romanisation and lesson membership are excluded. The existing scheduler can use the resulting opaque keys; no new scheduler or mastery inference was added.

`planRecognitionMigration` proposes a tagged version-2 document. The static 48-letter table maps known legacy Alphabet records to their existing Sanskrit/Devanāgarī IDs independently of editable catalog text. Valid statistics retain counters, schedule fields and additional data. The original serialized legacy snapshot remains intact, including formatting and unknown fields. Unknown/invalid/ambiguous source records yield a review-required proposal; malformed/unsupported documents are blocked with their source preserved. No source record is guessed into two sets and no two source histories are automatically merged. Recognized version-2 records survive reload without reimporting their older legacy counts.

`compareLegacySnapshot` detects changes by older clients and returns both competing raw snapshots. It performs no reconciliation or writes. Keeping the legacy file available for an older app is different from synchronizing new progress back into it; the ADR records that limit and the required recovery decisions.

## Verification and scope

The identity, planner/codec and snapshot-check interfaces are the test surfaces. Feature-absence red checks demonstrated the missing planner/snapshot functions before their implementation. The full-alias regression caught a draft mapping to display-group IDs instead of canonical template IDs; that failure was fixed before the planner was connected to any application storage. [Alias red](evidence/issue-141/alias-red.txt), [planner red](evidence/issue-141/plan-red.txt), [snapshot red](evidence/issue-141/snapshot-red.txt). These are development regressions, not a claim of a shipped data-corruption defect.

The focused tests cover independent same-glyph/same-answer learning identities, lesson/display changes, ID delimiters, all 48 historical aliases, duplicate mapping entries, one-to-many/many-to-one conflicts, invalid statistics and root documents, unknown variant keys, retained extension fields, absent storage, version/key validation, serialization/reload, idempotence and changed/deleted legacy snapshots. Existing live progress failure/reload/concurrent-session tests are rerun but do not establish that the future version-2 coordinator works.

A JavaScript queue and per-key AsyncStorage calls do not by themselves provide a cross-client transaction. ADR 0003 specifies the remaining integration tests for read/write/read-back failures, interrupted activation, pending answers, repeated migration, concurrent sessions and older-client changes. The live application remains on its existing storage path until that activation work and its recovery interface are implemented. This avoids publishing a partially migrated snapshot or silently combining competing histories.

No application UI, navigation, workspace sizing, native API, live storage/coordinator or saved learner data changed in this slice. No native/browser execution is claimed or needed to validate the pure planner. Actual-device restart/persistence verification remains required before activation. Existing enlarged-text and screen-reader work remains deferred. The user's Expo LAN server on port 8081 was left running.

Final validation: `npm test -- --selectProjects iOS Android --silent` passed **66 suites / 1,114 tests**, including coverage thresholds. [Runner output](evidence/issue-141/native-preset-tests.txt). The new migration suite contributes 34 passing cases across those presets. Expo lint, TypeScript (`tsc --noEmit`) and whitespace checks passed without warnings/errors. These are automated simulated-environment checks; version-2 storage activation, actual-device persistence and the full Web/default test command are not claimed verified. Existing Web discovery issue #176 remains separate.
