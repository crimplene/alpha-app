# Session handoff — 29 December 2026

Repository: `/Users/dave/alpha-app`; GitHub: `crimplene/alpha-app`. Read current root AGENTS.md first. Use the [archived handoff](archive/session-handoff-001-history.md) only when investigating earlier implementation, native evidence or recovery history; its task plans and environment descriptions are historical.

## Current decisions

**Enlarged-system-text work is deferred at very low priority. Pause #156.** Resume only on explicit user prioritisation; a generic next-task request does not authorise it. Preserve existing scaling support, implementation and evidence. The [enlarged-text decision](../docs/agents/enlarged-text-backlog.md) supersedes older enlarged-text completion gates.

Last verified tracker state: #121, #122 and #156 are OPEN, `priority:P3`, `needs-triage`, outside `ready-for-agent`. #155 retains P2 and #128 P1 for ordinary default-text work; only their enlarged-text portions are deferred. Published decisions: [#156](https://github.com/crimplene/alpha-app/issues/156#issuecomment-8203669200), [#155](https://github.com/crimplene/alpha-app/issues/155#issuecomment-8203670896), [#128](https://github.com/crimplene/alpha-app/issues/128#issuecomment-8203672652).

[Screen-reader work](../docs/agents/screen-reader-backlog.md), including #124/#129 and the reader portion of #128, remains separately deferred. Default-text readability, contrast, touch targets, safe areas and native ink/rotation verification remain active. Keep incomplete verification explicitly unverified.

## Choosing the next task

**User selected #112 on 30 December 2026; initial implementation is in progress in the working tree.** Live issue/backlog and #113/#141/#142/#157/#158 requirements were read. See [ADR 0002](../docs/adr/0002-learning-set-identity.md) for the first additive catalog identity slice and remaining migration chunks. `writingSystems.ts` registers delivered Sanskrit/Devanāgarī only; all existing sources now declare learning-set identity and template resolution returns it. No template IDs, storage, activity pools or UI were migrated. #112 remains open; do not treat metadata as completion or as permission to ship unreviewed Kana content. No tracker mutation or commit was made.

The last lookup found #155 OPEN with zero open blockers: dependencies #153/#154 are CLOSED. Its remaining default-text native evidence is the existing follow-on work, but it is `needs-triage`, not `ready-for-agent`. Missing Android targets/metadata still limit completion.

The unassigned agent-ready queue also contained P1 #123 (single-pointer Previous) and #126 (activity/drawing targets); P2 #133 (Pen/Eraser pressed feedback); and P3 #134/#138/#139 (cleanup/documentation). #106 is an overarching review issue. Individual acceptance criteria and dependencies were not inspected in that lookup; readiness labels do not establish that source work is still missing.

For #155, read its [implementation report](../docs/reviews/issue-155-implementation.md) and the [agreed Maestro actions](../docs/reviews/maestro-test-decisions.md). Settings with existing Quiz ink, persistence, picker/navigation and Flashcards journeys are ordered subsequent work, not newly executed coverage or extra #155 acceptance criteria. Apply the current deferrals when selecting them.

## Repository and validation state

At compaction, HEAD is `bb51b91`, after #156 implementation checkpoint `572a1b7` and #155 checkpoint `4472e9e`. No commit was created by this agent. The working tree includes the deferral/decision documentation, final #156 evidence and a `Boolean(selectedContent)` typing cleanup in `src/WorkspaceLayout.tsx`. Inspect live status before editing; preserve existing commits, unrelated changes and user-owned `docs/agents/agent-instruction.md`.

The [#156 report](../docs/reviews/issue-156-implementation.md) records failures, fixes and evidence. Final compact iPhone SE3 simulator / iOS 26.1 (23B86) / Expo Go 58.0.9 / Maestro 2.14.0 / light / actual RN scale 2.643 results:

- Quiz: exit 0, eight passing captures, stroke counts `[0,2,2,2,2,1,2,0]`; Reveal, both rotations, exact ink preservation, erase, continued drawing and Clear. Canvas: 152.5dp portrait / 134dp landscape.
- Guided Tracing Alphabet: exit 0, six passing captures, `[0,0,2,1,2,0]`; canvas 164dp portrait / 212dp landscape.

Canonical artifacts are under `docs/reviews/evidence/issue-156/`, especially `compact-quiz-enlarged-green-captures.json` and `compact-quiz-enlarged-retained.xml`. The final journey retains the same diagnostic panel across return rotation and guards report actions. Bounds/ink assertions and tolerances remain unchanged.

Last validation: **56 suites / 1,030 tests pass** on iOS/Android Jest presets; lint without warnings, TypeScript and whitespace checks pass. Jest uses simulated layouts. No Android native, browser or screen-reader execution is claimed for this continuation.

## Remaining native evidence

Default-text follow-up after #156 and the broader device matrix were not completed. The #155 report retains the earlier per-device results: regular iPhone default coverage spanned partial/separate runs; compact default had one passing portrait capture before rotation failed; iPad default had 24 passing captures. Those are historical source results, not verification of the latest patch.

#153/#154, #127 and #149 remain CLOSED. The user's #154 Android acceptance was manual; enlarged text was not tested, and device/OS/font-scale metadata and artifacts were not supplied. Preserve that acceptance separately from agent-run measurements; it cannot populate unnamed #155 device cells. See the linked reports/archive for closed-issue details rather than reopening them because follow-ups remain.

## Restart and cleanup

Last recorded cleanup: compact SE3 text restored/read back `large`, then shut down; original regular iPhone 16e booted and text restored/read back `large`; iPad untouched/shutdown. Native runners and capture/screenshot collectors stopped. Check live state before reuse.

- Regular iPhone: `D67F4DEA-8264-4B2E-816E-0F000A84EB65`.
- Compact SE3: `425E9CBC-4C74-4C2E-ADD3-772051B3B7E2`.
- iPad mini: `E06E9C19-782A-49FF-A849-D4DC71FD98D2`.

Isolated opt-in Metro was left on 8092, logging `/tmp/156-metro-continued.log`; inspect its port/process rather than trusting old session IDs. Leave unrelated servers alone. The checksum-verified Maestro 2.14.0 runner was cached under ignored `.expo/test-tools/maestro/bin/maestro`; check availability before reinstalling.

Before native runs, follow the [native run guide](../docs/agents/native-layout-tests.md): preserve the complete Expo automation launch URL, use `EXPO_NO_DEV_MENU=1`, and resolve existing confirmations before another deep link. The floating Expo Go Tools window can otherwise intercept rotated taps. Keep actual native captures, Maestro execution, user verification, replay and simulated tests distinct.

For GitHub operations, follow [GitHub access](../docs/agents/github-access.md) and use `python3 scripts/github.py`. Credential lookup previously timed out, then recovered; all decision writes were independently verified. Preserve existing credentials/scopes. After an uncertain mutation, inspect state before retrying.

For workspace changes, read [domain guidance](../docs/agents/domain.md), GLOSSARY.md and [ADR 0001](../docs/adr/0001-share-the-tracer-across-writing-experiences.md). The shared workspace owns allocation, Quiz owns experience state and the tracer owns guide/ink geometry. Preserve existing assertion thresholds and the distinction between provider-local insets and window-coordinate measurements; detailed checker history is archived.

## #112 initial slice validation — 30 December 2026

iOS/Android Jest presets: 58 suites / 1,034 tests passed. Expo lint, TypeScript and whitespace checks passed. New tests exercise catalog resolution for all existing templates and preserve known IDs/selection coordinates. No native or browser execution was needed for this metadata-only slice or is claimed. Remaining #112 design/migration work is listed in ADR 0002; progress and activity pools remain unchanged.

## #112 stable lessons/membership slice — 30 December 2026

User explicitly authorised the next small slice. `lessonCatalog.ts` separates canonical templates from ordered ID membership and validates duplicate IDs/members and unknown references. Existing catalog groups have permanent authored IDs; runtime groups resolve canonical content through that registry. Numeric picker coordinates remain supported. Stable lesson IDs are available through `resolveTemplateSelection`, `getActiveCharacterGroups`, `getDefaultTemplateId` and optional membership-constrained adjacency. Existing non-lesson headings remain display groups. Templates may belong to multiple lessons in the new module; no current content was moved or repeated. Progress storage and activity pools remain unchanged. See ADR 0002 for interface semantics, first-match compatibility and remaining chunks.

Checks: 60 iOS/Android Jest suites / 1,042 tests passed; lint, TypeScript and whitespace checks passed. Web Jest: 6 suites / 43 tests passed, 2 suites / 9 tests failed on native-only `.test.ts` assertion suites using unavailable `structuredClone`; unrelated existing discovery configuration filed as #176 (low severity, P3, needs-triage). Do not claim default test command green or native/browser execution. No commit or #112 closure was made. Next planned #112 slice is explicit activity selection/pools (#142), with publication eligibility audit and operational-minimum coverage; #141 progress migration still needs a lossless storage/rollback design before implementation.


## #142 implementation — 30 December 2026

User explicitly requested #142. Implemented in the current working tree alongside the preceding #112 slice; no commit or issue closure. Read [the #142 report](../docs/reviews/issue-142-implementation.md) before continuing. Shared selection now carries stable lesson membership; supported activities use explicit eligible pools, unsupported/empty pools explain unavailability without Alphabet fallback. Existing support stays Alphabet Quiz/Flashcards plus tracing in the other sources. Reviewed publication validation, distinct recognition choices and 0/1/2/3+ runtime safety are implemented; new catalogs still require content review and #141's lossless multi-set progress migration.

Validation: `npm test -- --selectProjects iOS Android --silent` passes 64 suites / 1,080 tests with coverage thresholds; Web app Jest passes 1 suite / 5 tests; lint, TypeScript and whitespace checks pass. Unfiltered Web/default tests remain subject to #176. Red/green selection and review regressions and smaller/colliding-pool app-interface tests are recorded in the report.

Final actual compact SE3 / iOS 26.1 (23B86) / Expo Go 58.0.9 / Maestro 2.14.0 / light / RN font scale 1: native selection-retention/unavailable-state journey plus Guided Tracing and Quiz ink/rotation exit 0, 14 passing captures. Practice strokes `[0,0,2,1,2,0]`, Quiz `[0,2,2,2,2,1,2,0]`; shortest canvas edges 285dp / 211dp. Canonical artifacts: `docs/reviews/evidence/issue-142/final-compact-default.xml`, `final-native-captures.json`, `final-native-summary.json` and curated screenshots. No Android native, regular iPhone/iPad, browser or reader execution is claimed. Smaller-pool fixtures ran in Jest, not on-device.

Cleanup: compact text read back `large` unchanged; compact simulator restored to shutdown. Task-only Metro on 8092 stopped. Other simulators/servers and saved data were preserved. The prior restart notes above are historical; do not assume an 8092 server is running. Raw final debug artifacts remain at `/tmp/142-final-maestro` and Metro output at `/tmp/142-metro.log`.
