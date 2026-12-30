# Session handoff — 30 December 2026

Repository: `/Users/dave/alpha-app`; GitHub: `crimplene/alpha-app`. Read root [AGENTS.md](../AGENTS.md) first. This is the active handoff. The [archived handoff](archive/session-handoff-001-history.md) and implementation reports preserve historical evidence; their task plans, process descriptions and old completion gates are not current instructions.

## Current work and next step

The user selected the #112 shared-model sequence, explicitly requested #142 implementation, then asked for the next step. HEAD is now verified **`eb7a96c` (`141`)**, following `98ee3ff` (`142`) and `58bfa26` (`112`). The #112 identity/membership, #142 activity pools and #141 design/planner/schema work are committed. No commit was created by this agent.

Commit `eb7a96c` includes the **#141 design and pure recognition-progress migration planner**, not live migration. Read [ADR 0003](../docs/adr/0003-recognition-progress-migration.md) and [the #141 report](../docs/reviews/issue-141-design-and-planner.md). `recognitionProgressMigration.ts` and `legacyAlphabetProgressIds.ts` provide stable recognition keys, a fixed 48-letter historical mapping, lossless version-2 proposals, reload validation and changed-legacy snapshot detection. Unknown/invalid/ambiguous records require review; no histories are guessed or merged. **The app still saves letter-keyed statistics in `flashcard-character-stats`. No version-2 storage key or activation is implemented.**

Latest agent recommendation, not a newly approved implementation task: settle #141’s recovery/downgrade contract in ADR 0003 under the #112 architecture work before coordinator/storage integration. The live tracker still marks #141 blocked by OPEN #112; do not describe it as ready merely because its planner exists. After those prerequisites are resolved, integration must cover failed reads/writes/read-back, interrupted activation, pending attempts, retries, concurrent sessions and older-client changes before activation. Actual-device restart/persistence verification remains required; a pure planner passing tests does not establish storage migration. A handoff request itself does not authorize starting that work.

## Decisions and constraints to preserve

- Separate language, script, learning-set and stable template identity; lesson moves/repeated membership and edited glyphs/prompts must not create new learning identity. Recognition is distinct from writing mastery. [ADR 0002](../docs/adr/0002-learning-set-identity.md) records the incremental model.
- Hiragana and Katakana remain separate companion learning sets with independent templates, pools and progress. Only delivered Sanskrit/Devanāgarī is currently registered. First Kana content still needs reviewed scope, prompts/aliases, artwork/stroke provenance and content review (#113/#157/#158); do not infer approval of a full catalog or ship colliding sets before progress migration.
- #142 preserves selected learning set/source/stable lesson across activities. Explicit empty/unsupported pools explain unavailability rather than borrowing Alphabet content. Existing support remains Alphabet Quiz/Flashcards and tracing in the other sources. New activity content requires review.
- Ordinary reviewed lessons require at least three distinct eligible reviewed items for each advertised activity, plus three distinct valid Flashcard answers. Small runtime subsets remain safe: one-template Quiz supports drawing/Reveal/Retry with Next disabled; Flashcards needs at least two distinct valid answers. See [the operational minimum](../docs/agents/lesson-operational-minimum.md).
- **Maintain [docs/data-schema.md](../docs/data-schema.md) as a human-readable reference in the same task as data-model/storage/validation/migration-status changes.** The user explicitly required this in AGENTS.md. Keep field/relationship tables, explanations, relevant diagrams/examples and accurate source links; generated types alone are insufficient. Distinguish live formats from inactive proposals. Schema examples and local links were checked; the glossary and domain guidance link to it.
- Enlarged-text and screen-reader work remain separately deferred. Generic next-task requests do not resume either. Preserve existing scaling/accessibility behavior and evidence. Default-text readability, contrast, touch targets, safe areas and native layout/rotation requirements remain active. Read the [enlarged-text](../docs/agents/enlarged-text-backlog.md) and [screen-reader](../docs/agents/screen-reader-backlog.md) decisions.
- Preserve the shared workspace/tracer responsibilities in [ADR 0001](../docs/adr/0001-share-the-tracer-across-writing-experiences.md), current regression assertions and user-owned/unrelated changes. Every product bug fix requires the specified red-before/green-after interface regression; classify and fix/file other defects by the current AGENTS.md rule.

## Working tree and tracker status

Verified on 30 December: the working tree was clean at the start of this `/handoff` review. The #141 planner, alias table, tests, ADR/report/evidence, schema, schema-maintenance instruction and related documentation are included in `eb7a96c`. This refresh changes only the active handoff; inspect live `git status` before editing. No live storage, UI or application data was changed by the #141/schema/skill/handoff work.

Live GitHub check: **#112, #141 and #142 remain OPEN, P2, `needs-triage`** despite their committed slices. #141 has an OPEN native dependency on #112. No closure is implied. #176 remains OPEN, P3, `needs-triage`: the Web Jest project includes native `.test.ts` assertion suites and fails on unavailable `structuredClone`. Do not claim the unfiltered Web/default test command is green.

#121/#122/#156 remain OPEN, P3, `needs-triage`, outside `ready-for-agent`; enlarged-text work stays deferred. #155 retains P2 and #128 P1 for their ordinary default-text scope. Their broader native/device gaps remain in [the #155 report](../docs/reviews/issue-155-implementation.md) and [Maestro decisions](../docs/reviews/maestro-test-decisions.md). The #142 compact run below is separate evidence, not completion of #155's device matrix. Older #156 evidence is in [its report](../docs/reviews/issue-156-implementation.md); do not treat historical enlarged-text results as authorization to resume it.

For another backlog choice, recheck live acceptance criteria, source work and blockers. Historical readiness labels do not establish missing implementation. Use [issue conventions](../docs/agents/issue-tracker.md), [triage labels](../docs/agents/triage-labels.md) and the approved `python3 scripts/github.py` normal-network/Keychain path described in [GitHub access](../docs/agents/github-access.md). Preserve credentials/scopes and check state before retrying an uncertain mutation.

## Validation and evidence

Latest full application check: `npm test -- --selectProjects iOS Android --silent` passed **66 suites / 1,114 tests**, including coverage thresholds; 34 cases exercise the new pure migration planner. See [the retained runner output](../docs/reviews/evidence/issue-141/native-preset-tests.txt). Existing progress failure/reload/concurrency tests reran, but do not establish version-2 integration. Subsequent schema/instruction-only edits passed Expo lint, TypeScript and whitespace checks. No new native/browser/reader execution is claimed for those pure/documentation slices.

For committed #142: Web app Jest passed 1 suite / 5 tests; this is simulated DOM evidence, not browser execution. The native #142 final run on compact SE3 / iOS 26.1 (23B86) / Expo Go 58.0.9 / Maestro 2.14.0 / light / actual RN font scale 1 exited 0. It checked lesson retention/unavailable states, then explicit Alphabet Flashcards availability and shared Guided Tracing/Quiz input and rotation:

- 14 final native captures, all with empty error lists.
- Practice strokes `[0,0,2,1,2,0]`; Quiz `[0,2,2,2,2,1,2,0]` through Reveal, both rotations, ink preservation, erase, continued drawing and Clear.
- Shortest measured canvas edges: 285dp Practice / 211dp Quiz. The smaller/colliding-pool fixtures ran in Jest, not on a device.

Canonical #142 artifacts: [final JUnit](../docs/reviews/evidence/issue-142/final-compact-default.xml), [native captures](../docs/reviews/evidence/issue-142/final-native-captures.json), [summary](../docs/reviews/evidence/issue-142/final-native-summary.json) and screenshots linked in [the report](../docs/reviews/issue-142-implementation.md). No Android native, regular iPhone/iPad, browser or reader execution is claimed for this task. Earlier manual Android acceptance and other historical device results remain scoped to their original reports; they do not populate unnamed current device cells.

## Operational state

The user requested an Expo QR for physical-device testing. **Their LAN Metro server on port 8081 is still listening** (verified during this handoff review). Its last printed URL is `exp://192.168.10.111:8081`; QR image `/tmp/alpha-expo-qr.png`. Preserve this user-requested server; recheck its address/process before reuse. This is an ordinary LAN session, not the opt-in native-layout run.

The task-only native Metro server on 8092 is stopped (no listener verified). The compact SE3 was restored to shutdown after #142, with its original text-size setting read back as `large`; no simulator was started for #141/schema work. Other simulator state has not been freshly inspected. Stable IDs for future checks:

- Compact SE3: `425E9CBC-4C74-4C2E-ADD3-772051B3B7E2`.
- Regular iPhone: `D67F4DEA-8264-4B2E-816E-0F000A84EB65`.
- iPad mini: `E06E9C19-782A-49FF-A849-D4DC71FD98D2`.

Maestro 2.14.0 was verified at `.expo/test-tools/maestro/bin/maestro`; check the executable before considering installation. Follow [the native run guide](../docs/agents/native-layout-tests.md), including the complete Expo automation launch URL, opt-in environment and OS-confirmation handling. Do not queue repeated deep links or leave unrelated servers altered. Raw temporary #142 diagnostics were last retained at `/tmp/142-final-maestro`, `/tmp/142-initial-maestro-debug` and `/tmp/142-metro.log`; durable evidence is in the repository. Temporary paths/process details may expire.

## Session skills and handoff maintenance

The user requested two reusable skills, both installed and validated in the user’s Codex skill directory (outside this repository):

- `handoff`: `~/.codex/skills/handoff/SKILL.md`; invoke with `$handoff` or `/handoff`. Record relevant chat decisions/activity, verify current state, remove stale/superseded handoff information, and notify completion.
- `onboard`: `~/.codex/skills/onboard/SKILL.md`; invoke with `$onboard`. Review agent guidance/`agents/`, the active handoff and live backlog, then propose a bounded next task. It does not implement/claim the task, mutate issues or rewrite the handoff merely as part of onboarding.

The first handoff cleanup consolidated the appended session diary and removed old HEAD/test-count/next-task/server claims. This `/handoff` refresh records the new #141 commit/clean-tree baseline, the verified #141 → #112 blocker, the latest recovery-contract recommendation and the new onboard skill. Keep current decisions, prerequisites and evidence limits in one place rather than appending conflicting “current” sections. Existing historical reports/archive remain available through the links above.
