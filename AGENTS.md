This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done. Fix every lint warning and error, including pre-existing ones.

## Regression tests

Every bug fix must have a regression test that reproduces the reported failure through the relevant interface and verifies the expected behavior. Run the test against the unfixed code to confirm it fails for the reported reason, then run it again with the fix to confirm it passes.

## Fix or file defects

User decision, 2026-12-30: classify defects by learner impact and recovery options, rather than implementation effort. Apply this rule when defects are found during other work:

| Severity | Action |
| --- | --- |
| Critical: data loss, corrupted progress, or a crash on a core journey | Stop dependent work and fix immediately. |
| High: a core learning action fails with no reasonable workaround | Fix in the current task if contained. Otherwise file a blocker and pause the affected work. |
| Medium: a usable workaround exists; behavior is confusing or partly broken | File a separate issue. Fix now only if it directly prevents the current task's acceptance criteria. |
| Low: a cosmetic defect, minor inconsistency, or cleanup | File for later and continue. |

If severity is uncertain, investigate enough to classify it before choosing. Every fix requires the red-before/green-after interface regression above and relevant checks. Every filed defect must include reproduction steps, learner impact, evidence, and a workaround (or explicitly state that none is known). Follow the issue-tracker conventions and existing priority/triage labels; severity does not replace delivery priority.

Every defect issue, at every severity, must define a set of covering regression tests for the reported failure, expected behavior, and relevant affected paths. Identify the interface and test level for each case; reuse existing tests where they provide meaningful coverage. For an unfixed or deferred issue, record the required cases and any existing coverage or gaps without claiming the tests pass. Before closing a fixed issue, implement or update that covering set, demonstrate the reported failure on unfixed code and success with the fix, and record the results. Use native or browser checks where the failure requires them; simulated tests alone do not establish rendered-device behavior. Do not weaken assertions or add tests solely to mirror the implementation.

Deferred enlarged-text and screen-reader work stays deferred unless the user explicitly reprioritises it. A severity assessment alone does not authorise resuming either area.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Lesson content minimum

User decision, 2026-12-30: ordinary published lessons require at least **three distinct reviewed eligible items per advertised activity**; Flashcards also require three distinct valid answer choices. This is an operational minimum, not a pedagogical claim. Evaluate actual activity eligibility rather than raw entry counts. Explicit smaller subsets and incomplete runtime pools must be handled safely without silently borrowing content from another lesson/set. Follow the [operational minimum and required covering tests](docs/agents/lesson-operational-minimum.md); recording the rule does not mean enforcement is implemented or verified.

## Native layout verification

- When changing workspace sizing or control placement, verify the rendered Guided Tracing and Quiz layouts in compact portrait and landscape at default text size. Enlarged-text implementation and verification are deferred under the decision below. Check rotation after Quiz Reveal. Confirm the canvas remains usable and Pen, Eraser, and Clear are visible and operable inside the safe area. Report native layout checks, browser checks, and tests with simulated dimensions separately. Follow [ADR 0001](docs/adr/0001-share-the-tracer-across-writing-experiences.md#native-layout-and-rotation) for device coverage.
- Give the shared workspace ownership of space allocation and control placement. Keep available space, orientation, and presentation explicit in layout decisions. Use orientation directly for orientation-dependent behavior. Treat sheet, docked, and inline as presentation choices.

Use the opt-in [rendered native layout checks](docs/agents/native-layout-tests.md) for repeatable native bounds/text measurements and pre/post-Quiz-Reveal comparisons. Keep detector/Jest results, actual native captures and Maestro execution evidence distinct; adding a flow does not mean it ran.

Maestro is installed and available for native end-to-end tests. Check its executable in the current session before considering installation. Follow the agreed [Maestro test decisions and actions](docs/reviews/maestro-test-decisions.md); supplement the existing Jest coverage with the prioritised native journeys.

## Deferred enlarged-text work

User decision, 2026-12-29: enlarged system text work is a **very low priority backlog**, not a current implementation or completion gate. Preserve existing scaling support, changes and evidence. Resume only when the user explicitly prioritises it; do not select it from a generic next-task request. Keep #156, #121 and #122 out of `ready-for-agent`; defer the enlarged-text portions of #155/#128 while retaining their default-text work. See [the recorded decision](docs/agents/enlarged-text-backlog.md).

Default-text readability, contrast, touch targets, safe areas and ordinary native layout/rotation checks remain current requirements. Do not cap fonts, weaken assertions or mark deferred work verified.

## Deferred screen-reader work

TalkBack, VoiceOver and other screen-reader support remain important, but are deferred and are not a current implementation priority (user decision, 2026-12-21).

- Record future screen-reader findings, options, enhancements and testing needs in the backlog; do not implement, expand or resume them without the user's explicit prioritisation. A generic request to work on the next task does not authorise picking this deferred work.
- Keep screen-reader issues out of `ready-for-agent`. Record their deferred status and unresolved verification needs; do not close them as verified or treat automated accessibility-property checks as actual screen-reader testing.
- A thorough, agreed testing approach is needed before resuming, including device/OS/reader versions, focus and navigation, gestures and alternatives, hidden answers, announcements, recovery and repeatable pass/fail evidence. Do not add pronunciation features or voice-configuration work by inference.
- Preserve existing accessibility behavior unless a change is explicitly authorised. This deferral does not postpone readable text, contrast, touch targets, safe areas or ordinary native layout checks. Track screen-reader verification separately rather than making it an unrequested completion gate for unrelated work.
- Current backlog references: #124 (Quiz answer name, implementation already written but unverified), #129 (nonvisual stroke instructions/alternatives), and the screen-reader testing portion of #128. See [the recorded decision](docs/agents/screen-reader-backlog.md).

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Agent skills

### Project baseline skills

User decision, 2026-12-30: these repository-owned skills are part of the baseline for future sessions. They live in `.agents/skills/` for project discovery and support automatic selection as well as explicit `$native-verify` / `$finish-task` invocation. Read the linked skill when its task applies, including when the session's initial skill catalog has not refreshed:

- [native-verify](.agents/skills/native-verify/SKILL.md): use for affected native layout, input, rotation, restart or persistence verification. It coordinates the existing native guidance, isolated fixtures, Maestro evidence and cleanup of task-owned resources.
- [finish-task](.agents/skills/finish-task/SKILL.md): use before reporting an implementation or issue-based task complete, or preparing its authorized commit. Reconcile scope, checks, new artifacts, authorized issue progress and remaining verification; preserve unrelated changes and existing approval boundaries.

These skills supplement the task-specific requirements below. They do not resume deferred work or grant permission to commit, push, deploy or close issues.

### Issue tracker

For GitHub Issues in `crimplene/alpha-app`, read [issue tracker conventions](docs/agents/issue-tracker.md).

### Triage labels

When triaging issues, use the [default label mapping](docs/agents/triage-labels.md).

### Domain docs

Before exploring the domain, read the [single-context documentation rules](docs/agents/domain.md).

### Release stage and data compatibility

User decision, 2026-12-30: the app is currently **pre-release**. Breaking changes are acceptable at this stage; supporting older pre-release formats and downgrade paths is not automatically a completion gate. This is not blanket authorization to delete learner data or reset progress.

Keep asking about compatibility when reviewing data-model changes and release readiness; revisit the policy as the app approaches release. Future persisted data formats and internal or external API contracts must be explicitly versioned and evolve through non-breaking schema changes. Prefer additive optional fields, compatible defaults and readers that tolerate unknown fields; preserve existing field meanings and identity rules within a supported contract. An incompatible change needs an explicit new contract version and an agreed migration/support policy. Consider future API consumers in the design without building an API speculatively. See [ADR 0003](docs/adr/0003-recognition-progress-migration.md#release-stage-and-contract-policy).

The user-facing progress recovery/reset flow and pending/failed-save feedback are deferred to release preparation in [#177](https://github.com/crimplene/alpha-app/issues/177), not pre-release completion gates (user decision, 2026-12-30). Keep compatibility questions explicit; no reset policy or data deletion is authorized by this deferral.

Automatic migration of existing Alphabet recognition progress is also outside the pre-release #141 scope (user decision, 2026-12-30). Retain the existing pure migration planner for future work. This does not itself authorize deleting the legacy store or decide how a new store is initialized; see ADR 0003.

The pre-release versioned recognition store should start empty on first use, with legacy `flashcard-character-stats` records left untouched and excluded from new totals (user decision, 2026-12-30). Reload an existing valid new store; never treat a failed read or invalid/unsupported new store as absent. This direction is not implemented by recording it. Legacy retention is temporary: the old store may be removed in a future cleanup after its recovery/support purpose ends and timing/affected versions are explicitly agreed; no deletion is authorized now.

### Data schema maintenance

Maintain [the application data schema](docs/data-schema.md) as a human-readable reference. Update it in the same task whenever data entities, fields, relationships, identity rules, validation, storage keys/formats, or migration status change. Use plain-language explanations, field tables, and relevant diagrams/examples; generated types or machine-readable schemas alone do not satisfy this requirement. Clearly distinguish active behavior and persisted formats from proposed or inactive migration formats, and keep examples and source links accurate.
