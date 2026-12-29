> **Archived snapshot — 29 December 2026.** Read the [active handoff](../session-handoff-001.md) and [current AGENTS.md](../../AGENTS.md) for current instructions.
>
> This preserves the complete handoff before compaction, with local links rebased. Its old task plans, repository states, temporary paths and “current” checks are historical. The active handoff and latest user decisions take precedence.

# Session handoff — 29 December 2026

Read this alongside the current root AGENTS.md, the issue acceptance criteria and only the relevant architectural/source documents. The latest user-supplied AGENTS.md replaces earlier versions. Repository: `/Users/dave/alpha-app`; GitHub: `crimplene/alpha-app`.

## Latest decision — enlarged text deferred (29 December 2026)

**The user has deferred enlarged-system-text work to a very low priority backlog. Pause #156.** Generic next-task requests do not authorise resuming enlarged-text work. Read [the canonical decision](../../docs/agents/enlarged-text-backlog.md), also recorded in root AGENTS.md. Earlier “next task”/mandatory enlarged-text directions below are historical and superseded for this scope. Preserve existing scaling support and current changes/evidence; do not cap fonts, weaken checks or mark deferred issues verified.

GitHub changes are independently verified: #121, #122 and #156 remain OPEN, `priority:P3`, `needs-triage`, outside `ready-for-agent`. #155 retains P2 and #128 P1 for their ordinary default-text scope; only their enlarged-text portions are deferred. Decision comments: [#156](https://github.com/crimplene/alpha-app/issues/156#issuecomment-8203669200), [#155](https://github.com/crimplene/alpha-app/issues/155#issuecomment-8203670896), [#128](https://github.com/crimplene/alpha-app/issues/128#issuecomment-8203672652). Screen-reader work remains separately deferred. Default-text readability, contrast, targets, safe areas and native ink/rotation verification remain active.

Implementation/evidence is in [the #156 report](../../docs/reviews/issue-156-implementation.md). The implementation is now in commit `572a1b7` (following `4472e9e`); no commit was created by this agent. Subsequent decision/docs/final evidence and a `Boolean(selectedContent)` type-guard cleanup remain in the working tree. Preserve user commits and unrelated files, including `docs/agents/agent-instruction.md`.

Final compact SE3 / iOS 26.1 (23B86) / Expo Go 58.0.9 / Maestro 2.14.0 / light / actual RN scale 2.643 results: full enlarged Quiz exits 0 with **eight passing captures**, `[0,2,2,2,2,1,2,0]` strokes, covering Reveal, both rotation directions, exact ink preservation, erase/continue/Clear. Guided Tracing Alphabet exits 0 with **six passing captures**, `[0,0,2,1,2,0]`, canvas 164dp portrait / 212dp landscape. Quiz canvas 152.5dp portrait / 134dp landscape. Native raw data, JUnit, logs and screenshots are saved under `docs/reviews/evidence/issue-156/`; final canonical Quiz captures are `compact-quiz-enlarged-green-captures.json` and `compact-quiz-enlarged-retained.xml`. Historical failed iterations remain recorded, including narrow/overlapping tools, selected-sidebar clipping, Settings remount and report-panel close/reopen failures. The final journey retains the same diagnostic panel across return rotation and guards report actions; assertions/tolerances remain unchanged.

Final validation: **56 suites / 1,030 tests pass** on iOS/Android Jest presets (simulated layouts, not Android native evidence), lint without warnings, TypeScript and diff whitespace checks pass. Default-text native follow-up and broader device coverage were not completed before the user deferred this work; keep missing cells unverified. No Android native, browser or screen-reader execution is claimed.

Cleanup: compact text restored/read back `large`, then compact shut down; regular iPhone 16e booted and text restored/read back `large` (original state). iPad untouched/shutdown. No native runner remains active; capture/screenshot collectors stopped. Isolated opt-in Metro remains on 8092, logging `/tmp/156-metro-continued.log`; leave unrelated servers alone. The checksum-verified Maestro 2.14.0 runner is cached under ignored `.expo/test-tools/maestro/bin/maestro`; check availability before reinstalling. GitHub credential lookup previously timed out even after the user unlocked the Mac; access subsequently recovered and all decision writes were verified. Preserve existing credentials/scopes.

## Latest next-task lookup after #156

The user asked what follows #156. The live tracker lookup found #155 still OPEN with zero open blockers: its listed dependencies #153 and #154 are both CLOSED. Its remaining **default-text native evidence** is the existing follow-on work; enlarged-text cells are deferred by the latest decision. #155 is `needs-triage`, not `ready-for-agent`, and unavailable device cells must remain unverified.

The current unassigned `ready-for-agent` queue also contains #123 (single-pointer Previous action) and #126 (usable activity/drawing targets), both P1; #133 (Pen/Eraser pressed feedback), P2; and #134, #138 and #139, P3 cleanup/documentation. #106 remains an overarching ready review issue. Their individual acceptance criteria/dependencies were not yet inspected in this lookup, so listing them does not claim each is startable or unfinished in source. Read the current ticket and check open blockers before choosing or claiming the next concrete task. Exclude enlarged-text and deferred screen-reader work.

The lookup was interrupted before a final task selection was delivered. **No new task has been claimed or started.** Earlier “next task — #155” directions below are historical context; apply the latest deferrals and live tracker state first.

## Historical task and repository state

The sections below retain prior-session history. Their old uncommitted-state descriptions are superseded by the current commit/worktree summary above (#155 is in `4472e9e`, implementation work in `572a1b7`).


**#154 is CLOSED**, explicitly requested by the user after they reported that all Android verification steps pass. Closure was independently confirmed through GitHub. Verification comment: https://github.com/crimplene/alpha-app/issues/154#issuecomment-8167998357. Android is user-verified. During #155 the user clarified the checks were manual and enlarged font scale was not tested. Model, OS, exact default font scale and artifacts were not supplied; Android enlarged coverage remains unverified. Do not invent those details or describe this as an agent-executed Android run.

Implementation is in **`e8cd475` (`154`)**, with follow-up evidence/replay tests committed in **`cb0121a` (`154`)**. The preceding #153 commits are `c27b4c9`, `2d78fb4`, `ab6ae04`. Do not redo or overwrite them. #153 is also closed. #127 and #149 remain closed.

Current uncommitted work is the #155 suite/test-support changes, evidence/report/run-guide updates, agreed Maestro decisions/availability notes, the Android clarification in the #154 report, and this handoff. The #154 replay test and evidence are already committed. Preserve the user-owned `docs/agents/agent-instruction.md` and unrelated files. No commit has been made for #155.

## #155 implementation and evidence — 29 December

**#155 remains OPEN; the full device matrix is incomplete.** The new Maestro flows and evidence collection are implemented, uncommitted and reviewed in `docs/reviews/issue-155-implementation.md`. Default suite has independent Practice (14 captures), Quiz ink (8), and landscape Reveal (2) cases. Optional `loaded-workspace.yaml` foregrounds an existing opt-in session with `stopApp: false` and calls the aggregate. The opt-in launcher exposes actual rendered orientation; captures add template/theme/time. Font matching rejects numeric prefixes. All three interface changes have red/green tests. No product layout, ink ownership, font cap, assertion tolerance or accessibility property changed.

Actual native results (all iOS 26.1 (23B86) simulators / Expo Go 58.0.9 / Maestro 2.14.0):

- Regular iPhone 16e default, scale 1: 22 passing captures in an exit-1 partial run plus a separate exit-0 landscape Reveal pair. Scenarios are covered across two sessions, not one passing full-suite run.
- Regular iPhone enlarged, actual scale 2.643: hidden Quiz canvas **67.67dp portrait / 14.67dp landscape**, failing the 120dp minimum. One enlarged Practice Alphabet portrait capture passed after legitimate header scrolling; full enlarged Practice unverified.
- iPad mini A17 Pro default, scale 1: **three cases / 24 captures pass**, exit 0; both orientations, all five Practice forms/tools and full non-empty Quiz Reveal/rotation/editing.
- iPad enlarged, scale 2.643: both Quiz cases pass (10 captures), Alphabet portrait passes, Alphabet landscape reports chooser/selected-content/Stroke order outside bounds. Pre-check screenshot and native coordinates differ by about 110dp; **investigate scroll/capture position before assigning product root cause**. Remaining Practice cells were not reached. Overall suite exit 1, 11/12 captures pass.
- Compact iPhone SE3 default, scale 1: one passing Alphabet portrait capture at 375×667. Aggregate exits 1 because rendered landscape never appears after driver rotation command. Remaining scenarios unverified.
- Compact enlarged, scale 2.643: hidden Quiz canvas **327×2dp**, invalid ink bounds, tools outside safe area. No drawing/Reveal/rotation reached. Added measured screenshot evidence to #156.
- Android: user's acceptance was **manual; enlarged font scale was not tested**. Model/OS/exact default scale/artifacts absent. No local Android target. Do not infer detailed #155 cells from #154 closure or Android Jest.

**#156 — Keep Quiz writing canvas usable at enlarged system text** was filed under #128 and independently verified OPEN. Regular and compact iPhone failures have native red Maestro regressions; no product fix or green run exists. https://github.com/crimplene/alpha-app/issues/156. Compact evidence comment: https://github.com/crimplene/alpha-app/issues/156#issuecomment-8195712941. Do not silently cap font scale, weaken the 120dp/1dp rules or add route/device-specific offsets.

Compact launch recovery: initial label taps left queued Open in Expo Go confirmations; Computer Use native pipe failed. A diagnostic accepted only existing prompts, then `simctl launch` foregrounded the loaded app. **No manual Open is needed now.** Do not queue repeated deep links. Native driver bootstrap allowance is documented `MAESTRO_DRIVER_STARTUP_TIMEOUT=240000`; app assertions are unchanged. Maestro path `/tmp/154-maestro/maestro/bin/maestro` is temporary; resolve availability before use.

**Cleanup complete:** all three original system text categories `large` restored and independently read back. Original iPhone 16e `D67F4DEA-8264-4B2E-816E-0F000A84EB65` is booted again (original state), with final readback `large`. iPad `E06E9C19-782A-49FF-A849-D4DC71FD98D2` is shut down (original state). Task-created compact `425E9CBC-4C74-4C2E-ADD3-772051B3B7E2` is shut down. No native runner remains active. Isolated Metro 8092 remains in session 24890, logging `/tmp/155-metro.log`; leave unrelated servers alone.

Final validation: **56 suites / 1,024 tests pass** with `npm test -- --selectProjects iOS Android` (coverage enabled, 26.804s), after native runners finished and test devices were shut down. Lint has no warnings; TypeScript and `git diff --check` pass. Final logs under `docs/reviews/evidence/issue-155/`. The earlier contended timeout remains diagnostic; no test timeout was increased. No browser or screen-reader run is claimed.

Final #155 progress comment (independently verified; issue remains OPEN): https://github.com/crimplene/alpha-app/issues/155#issuecomment-8195805245. The user subsequently confirmed the app is running in the simulator; no additional manual launch action is needed.

Immediate outstanding work: triage/implement #156's shared-space fix and obtain the native green results; investigate the enlarged iPad capture/scroll discrepancy; resolve compact native rotation and finish missing compact/enlarged Practice cells; obtain Android phone/tablet targets and required metadata. Read current issue criteria and the report before continuing. The agreed Settings/persistence/picker/Flashcards journeys remain subsequent work. Do not pick deferred reader work.

## Next task — #155

The user subsequently agreed to the [Maestro test decisions and ordered actions](../../docs/reviews/maestro-test-decisions.md). Maestro is installed and available; this is now explicit in root AGENTS.md and `docs/agents/agent-instruction.md`. Start with #155 workspace coverage and Settings with existing Quiz ink, then persistence, picker/navigation and Flashcards smoke coverage. These are recorded actions, not newly implemented tests; subsequent journeys do not expand #155's acceptance criteria.

https://github.com/crimplene/alpha-app/issues/155 — **Complete native device evidence for the Quiz prompt allocation change**. It is OPEN and has **zero open blockers**, independently verified after closing #154. Native dependency links to closed #153/#154 remain valid; do not delete them. Parent #128 retains P1; #155 is the focused P2 follow-up. The user has now explicitly requested implementation of #155. Work is in progress; see `docs/reviews/issue-155-implementation.md` for current evidence and outstanding cells.

On resuming #155, read its current acceptance criteria, root AGENTS.md, `docs/agents/agent-instruction.md`, `docs/agents/domain.md`, GLOSSARY.md, ADR 0001 and `docs/agents/native-layout-tests.md`. Read only relevant sources. Inspect available devices and existing evidence before choosing missing cells. Use the repaired shared checker and flows; preserve WorkspaceLayout allocation, Quiz state and tracer geometry ownership. Do not add device-specific route sizing.

Acceptance scope:

- Record model, OS, physical versus simulator/emulator, logical dimensions, actual system text category/RN font scale, theme, orientation, selected content, runner, pass/fail and artifact for each cell.
- Cover compact/regular iPhone, Android phone, iPad and Android tablet in supported portrait/landscape at default and sufficiently enlarged text. Existing iPhone scale 1.353 does not establish 2× or maximum text coverage.
- Exercise Guided Tracing with Alphabet, complex forms and long Words; Quiz before/after Reveal; readable non-overlapping prompt/answer/actions, usable canvas and operable Pen/Eraser/Clear inside safe areas.
- Rotate after Reveal with non-empty multi-stroke ink; verify alignment/state, erase and continued drawing.
- Distinguish actual native captures, Maestro execution, user verification, recorded-data replay, browser checks and simulated Jest dimensions. Mark unavailable cells unverified.
- File product failures with interface-level red/green regressions. Run lint/typecheck for changes. TalkBack/VoiceOver remains deferred and is not a gate.

Reuse the #154 iPhone default/enlarged artifacts below where they meet specific cells. The user's Android acceptance closes #154 but lacks the metadata/artifacts required to populate #155's detailed matrix. Collect those details as part of that task rather than treating every Android matrix cell as measured.

## What #154 changes

Issue: https://github.com/crimplene/alpha-app/issues/154 — Exercise non-empty Quiz ink through native Reveal and rotation tests.

The old Maestro journey never drew, and its called Quiz flow ended in Retry, clearing the attempt before rotation. Bounds could pass on an empty canvas. The new journey:

1. Starts a fresh Quiz and uses actual native gestures to draw two distinguishable strokes.
2. Saves a non-empty ink checkpoint before Reveal.
3. Checks Reveal stability, landscape rotation, and the return to portrait without Retry/Next/template changes.
4. Erases exactly one stroke, adds one through continued drawing, and verifies Clear leaves none.

Relevant files:

- `test-support/native-layout/inkAssertions.ts`: checkpoint, preservation and edit assertions; `NativeDrawing` type.
- `test-support/native-layout/assertions.ts`: optional drawing/prompt observations; Reveal also compares non-empty ink when present.
- `test-support/native-layout/NativeLayoutChecks.tsx`: read-only drawing registry, captures/checkpoints, test actions and an in-window development panel. The panel allocates no workspace space.
- `TracerCanvas.tsx`: registers existing frame/marks and native guide/ink SVG bounds through opt-in hooks. Ink ownership and resize/reprojection remain with the existing tracer/ink hook.
- `App.tsx`: supplies current Quiz prompt identity.
- `.maestro/native-layout/quiz-ink.yml`, `check.yml`, `check-open.yml`: native journey and reusable report interactions. `workspace.yml` calls the new journey; old `quiz-reveal.yml` was removed.
- `__tests__/NativeInkAssertions.native.test.ts`: detector regressions.
- `docs/agents/native-layout-tests.md`: current run guide and automation prerequisites.
- `docs/reviews/issue-154-implementation.md`: implementation/evidence report; Android manual/enlarged clarification added during #155.

Assertions compare stable stroke IDs/styles and every exact M/L path point supplied to the SVG renderer, normalised by the existing guide frame's center/scale. They check unchanged prompt/attempt, retained revealed state and native SVG geometry. This is more than presence-only checking, but does not claim GPU/pixel-equivalence validation. Native guide placement is relative to the measured ink viewport **inside the existing 1dp canvas border**, not the outer canvas origin. Keep the 1dp tolerance; do not weaken assertions to hide failures.

## Verified #154 evidence

### Detector red/green

Before the checker fix, the recorded Quiz layout augmented with non-empty drawing observations still passed after deleting all marks or shifting a path 30dp. Both regressions failed on iOS and Android presets with `Received array: []`. The new contract rejects those failures. Further tests cover rotation-relative geometry, changed prompt/attempt, hidden answer, native SVG drift, absent observations and erase/continue/Clear.

### Actual native runner

- iPhone 16e, iOS 26.1; UDID `D67F4DEA-8264-4B2E-816E-0F000A84EB65`.
- Expo Go 58.0.9 (`host.exp.Exponent`).
- Maestro CLI **2.14.0**, Java 21. Temporary executable: `/tmp/154-maestro/maestro/bin/maestro` (not necessarily on PATH; check it still exists).
- Official Maestro ZIP checksum was verified: `8ec4d45b57d8fe1cabac5063fba93fe8badd1b0768a01918be2c192b28b96500`.
- Isolated opt-in Metro server used port **8092**. Do not kill unrelated servers. Tool session IDs are stale; inspect live processes/ports if needed.

**Default system text (`large`, actual RN scale 1): complete native flow exited 0.** Eight captures all passed, with stroke counts `[0, 2, 2, 2, 2, 1, 2, 0]`. Reveal and both rotation directions preserved the same prompt, attempt and ink.

**Enlarged system text (`extra-extra-extra-large`, actual RN scale 1.353): complete native flow exited 0.** The same eight counts/checkpoints passed in portrait (390×844) and landscape (844×390). Exit 0 was collected from the running tool. These are real system text settings, not injected Jest dimensions.

**Native negative control: expected exit 1.** A temporary local tracer mutation replaced resize reprojection with Clear. The runner drew two real strokes, saved and revealed them, then rotated. Layout remained valid, but the checker reported changed stroke identities and missing strokes 0 and 1. The mutation was removed immediately and the subsequent enlarged run passed. Restored tracer SHA-256: `e5f19f4557a84e876ef09e5114064e2d4c8c0a0b1b6a08bb038ec74a2ac03bbc`. No temporary negative flow or fault code remains.

Canonical evidence directory: `docs/reviews/evidence/issue-154/`:

- `ios-default-captures.json`, `ios-default-maestro.log`, two default PNGs.
- `ios-negative-captures.json`, `ios-negative-maestro.log`.
- `ios-enlarged-captures.json`, `ios-enlarged-maestro.log`, two enlarged PNGs — copied into the repo during handoff extraction.
- `available-devices.log` — copied during handoff extraction.

**Agent-executed Android native coverage was unavailable.** Maestro listed iOS simulators and Chromium but no Android target. The user subsequently reported all Android verification steps pass and requested closure; this is user verification without supplied device metadata/artifacts. Do not call Android Jest results native verification. iPad and the broader phone/tablet matrix remain #155. No web/Maestro browser or screen-reader execution is claimed.

## Critical Expo Go automation discovery

Expo Go's floating Tools/gear window intercepted taps after rotation, opening its own developer menu and making report actions inaccessible. This was visible in simulator screenshots. Do not reintroduce speculative driver-session wrappers, hard-coded gesture coordinates or app preference changes to solve it.

SDK 58 provides documented **process-only** launch parameters:

```text
exp://127.0.0.1:8092?__expo_disable_fab=1&__expo_disable_auto_launch=1&__expo_disable_onboarding=1
```

Launch the exact URL, not a bare reconstructed `exp://` URL. These reserved parameters do not reach app routing and do not change saved settings. Set `EXPO_NO_DEV_MENU=1` when starting Expo CLI so emitted launch URLs include the automation options. Source: https://docs.expo.dev/develop/development-builds/development-workflows/#using-launch-urls-in-automation-scenarios

Actual passing runner command (with the opt-in app already loaded):

```sh
MAESTRO_CLI_NO_ANALYTICS=1 MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED=true \
  /tmp/154-maestro/maestro/bin/maestro \
  --device D67F4DEA-8264-4B2E-816E-0F000A84EB65 test \
  -e APP_ID=host.exp.Exponent -e FONT_SCALE=1.353 \
  -e RUN_LABEL=issue154-enlarged --debug-output /tmp/154-enlarged \
  .maestro/native-layout/quiz-ink.yml
```

The runner does not support runtime-generated swipe start/end strings in the attempted syntax. The final flow uses supported element-relative native swipes from different canvas positions. It checks that the report panel is open before scrolling, explicitly settles rotation and keeps the panel open across the return rotation so diagnostic gestures cannot accidentally draw on the canvas.

## Completed cleanup and final validation of #154

- Restored simulator text with `xcrun simctl ui booted content_size large`; independent readback returned `large`. No app data reset or unrelated setting change.
- Added `__tests__/NativeInkRecorded.native.test.ts`: replays actual default/enlarged captures through layout, saved Reveal, preservation and edit assertions; negative replay confirms ordinary layout passes while missing ink fails. This is replay, not a new native execution.
- Final `npx jest --selectProjects iOS Android --runInBand --watch=false`: **54 suites / 1,008 tests passed** against final source. `npm run lint`, `npx tsc --noEmit` and `git diff --check` passed. No coverage percentage measured.
- Finalised `docs/reviews/issue-154-implementation.md` with enlarged results and explicit evidence distinctions. Added the subsequent user Android acceptance without inventing missing metadata.
- Published progress at https://github.com/crimplene/alpha-app/issues/154#issuecomment-8167571834; subsequent user verification/closure comment supersedes its open/unavailable status. #154 independently confirmed CLOSED; #155 open-blocker count independently confirmed 0.

The prior session's automatic approval-review usage-limit failure has cleared: approved simulator and GitHub actions worked in this continuation. A GitHub GraphQL error during close published the comment but left the issue open; state/comments were checked before retrying closure without a duplicate comment. The retry succeeded and state was independently verified. Do not infer credential problems or bypass approval on future failures.

## Completed #153 and GitHub recovery

**#153 is explicitly user-verified and CLOSED**: https://github.com/crimplene/alpha-app/issues/153. Seven supplied Android portrait captures passed at 360×700.33, scale 1. Evidence and implementation are under `docs/reviews/issue-153-implementation.md` and `docs/reviews/evidence/issue-153/`.

#153 requires measurements from explicit workspace applicability, not from whichever registrations happen to exist. Required text must have non-empty line measurements. Selected/unselected Practice, Words, eligible Stroke order, hidden/revealed Quiz and Flashcards have explicit applicability. Words never require Stroke order. The hidden vector answer slot is required, without native text lines.

Its Android safe-area fix measures the enclosing SafeAreaProvider through the same `measureInWindow` API as targets, then applies provider-local insets. `useSafeAreaFrame` and target coordinates can have different origins. Verified inputs were frame y=0, provider bounds y≈−31.67 and top inset≈31.67, giving safe-area y≈0. Never add guessed status-bar offsets or suppress the check.

The three review follow-ups were published and natively linked:

- #153 — P1, missing measurement guard, child of #127; now closed.
- #154 — P2, native non-empty Quiz ink, child of #127; now closed.
- #155 — P2, focused native device evidence, child of #128; next task, with zero open blockers after #153/#154 closure. Broader #128 remains P1.

Previously requested closures #127 and #149 were completed and independently confirmed. Do not reopen them merely because follow-ups exist.

GitHub connection instructions: `docs/agents/github-access.md`; recovery record: `docs/reviews/github-recovery-2026-12-28.md`. Use **`python3 scripts/github.py <gh arguments>`**. Restricted commands cannot resolve GitHub; approved normal-network/Keychain execution works with existing credentials. Use `sandbox_permissions: require_escalated` with a concrete justification for GitHub operations. Never reset valid credentials, widen scopes, print tokens or change system DNS/TLS/proxy settings. DNS preflight now fails fast in the restricted context.

Verify mutations independently. If a transport reset makes the result uncertain, query state/search for duplicates before retrying; never automatically replay a mutation. An approval prefix alone does not establish network access.

## Persistent user decisions and workflow

- If the user explicitly says close an identified issue, execute it without another permission question. Follow `skills/close-task/SKILL.md`, include verification context and independently confirm CLOSED. Execution/sandbox approvals still apply.
- Every bug fix needs a regression through the relevant interface, demonstrated red before the fix and green after. Native YAML authoring/parsing is not execution evidence. Fix all lint warnings/errors, including pre-existing ones.
- Expo **~58.1.0**, React Native **0.88.1**, npm project (no Bun lock). Read matching versioned Expo docs and the current llms index before touching framework APIs.
- Read `GLOSSARY.md`, relevant ADRs and `docs/agents/domain.md` for domain work. Shared workspace owns allocation; tracer owns guide/ink geometry. Avoid per-screen projection/layout duplication and unrelated refactoring.
- Pen colour/thickness belong in Settings; Pen/Eraser/Clear use compact icon+word controls, without ticks. Practice avoids duplicated selected Devanagari/Latin previews inside/outside the canvas.
- Free Practice was removed. Mode/template changes clear immediately without confirmation or Undo. Rotation and guide visibility preserve ink; Quiz Reveal preserves the attempt.
- Stroke order is directly available for authored Alphabet/Mātrā/Virāma/conjunct templates, not Words. Preserve the shared cue/start-dot design and saved preference.
- TalkBack/VoiceOver, pronunciation and related reader testing are deferred. Record future work but do not implement or select it from a generic “next” request. Preserve existing behavior. References: #124, #129 and the reader portion of #128; `docs/agents/screen-reader-backlog.md`.
- Do not spawn agents unless the user or applicable skill explicitly authorises delegation. No subagents were needed for #154.

## Current handoff checks

Final source validation is recorded above. This continuation changes documentation and adds the native capture replay test; it does not change framework APIs or product layout. The user's Android verification is recorded separately from agent-run evidence. No subagents were used. No commits were created during this continuation.
