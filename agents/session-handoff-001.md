# Session handoff — 28 December 2026

Read this alongside the current root AGENTS.md, the issue acceptance criteria and only the relevant architectural/source documents. The latest user-supplied AGENTS.md replaces earlier versions. Repository: `/Users/dave/alpha-app`; GitHub: `crimplene/alpha-app`.

## Current task and repository state

The user explicitly requested implementation of **#154**, then requested this handoff. Implementation is in commit **`e8cd475` (`154`)**. The preceding #153 commits are `c27b4c9`, `2d78fb4`, `ab6ae04`. Do not redo or overwrite those changes. No instruction to close #154 has been given.

At handoff inspection, the tracked tree was clean. The pre-existing untracked `docs/agents/agent-instruction.md` belongs to the user; preserve it. It asks agents to read the Agents folder and issue acceptance criteria, use relevant architecture, follow existing patterns/TDD, use Maestro, avoid unrelated refactoring, and report progress/concerns on the issue.

This handoff also preserves the completed enlarged-text native evidence in `docs/reviews/evidence/issue-154/`; these newly copied artifacts are not yet committed. The implementation report still needs its final enlarged-run/validation section.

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
- `docs/reviews/issue-154-implementation.md`: implementation/evidence report, not yet fully finalised.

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

**Android native execution remains unavailable.** Maestro listed iOS simulators and Chromium but no Android target. Do not call Android Jest results native verification. iPad and the broader phone/tablet matrix remain #155. No web/Maestro browser or screen-reader execution is claimed.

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

## Pending cleanup and completion of #154

1. **Restore simulator system text to `large`.** The restoration command was NOT executed; last known setting is `extra-extra-extra-large`. Use approved simulator access: `xcrun simctl ui booted content_size large`, then read it back. Do not reset app data or change unrelated settings. Final native flow left portrait orientation and an empty revealed Quiz canvas.
2. Add automated replay of the actual default/enlarged/negative captures, if useful. The intended `__tests__/NativeInkRecorded.native.test.ts` was **not written** because the tool batch was rejected before any commands ran. For positive cases replay layout, the saved Reveal comparison, preservation and edits; for the negative case confirm ordinary layout passes while ink preservation fails.
3. Rerun full relevant presets against final code. The last full iOS/Android run was **52 suites / 1,002 tests passed**, but it predates the final panel/frame-validation changes; do not present it as final validation. The final test command was not executed after the approval failure. No test coverage percentage was measured in this task.
4. Finalise `docs/reviews/issue-154-implementation.md` with enlarged results, actual validation counts and an explicit Android-unavailable matrix. Keep native evidence distinct from recorded-data replay and simulated dimensions.
5. Update #154 with progress, artifacts and remaining Android verification when GitHub approval works. No #154 progress/final comment has been published in this implementation session. Leave the issue open until the user requests closure.
6. Use #155 for the focused native matrix after #154; #153 is already closed. Verify current native dependency state before editing tracker relationships.

The rejection was an **automatic approval-review usage-limit failure**, not a credential failure or unsafe-action determination. It said the action was not executed, not to bypass review, and to resolve the service problem or ask for guidance. The quoted retry time was 6:02 PM; verify current availability rather than assuming it has elapsed. Do not retry the same blocked simulator/GitHub action through another path. Local authorised file work was unaffected.

## Completed #153 and GitHub recovery

**#153 is explicitly user-verified and CLOSED**: https://github.com/crimplene/alpha-app/issues/153. Seven supplied Android portrait captures passed at 360×700.33, scale 1. Evidence and implementation are under `docs/reviews/issue-153-implementation.md` and `docs/reviews/evidence/issue-153/`.

#153 requires measurements from explicit workspace applicability, not from whichever registrations happen to exist. Required text must have non-empty line measurements. Selected/unselected Practice, Words, eligible Stroke order, hidden/revealed Quiz and Flashcards have explicit applicability. Words never require Stroke order. The hidden vector answer slot is required, without native text lines.

Its Android safe-area fix measures the enclosing SafeAreaProvider through the same `measureInWindow` API as targets, then applies provider-local insets. `useSafeAreaFrame` and target coordinates can have different origins. Verified inputs were frame y=0, provider bounds y≈−31.67 and top inset≈31.67, giving safe-area y≈0. Never add guessed status-bar offsets or suppress the check.

The three review follow-ups were published and natively linked:

- #153 — P1, missing measurement guard, child of #127; now closed.
- #154 — P2, native non-empty Quiz ink, child of #127; current task.
- #155 — P2, focused native device evidence, child of #128; blocked by #153/#154 (now only #154 should remain open). Broader #128 remains P1.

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

## Handoff extraction checks

After preserving the enlarged evidence and writing this handoff, `npm run lint`, `npx tsc --noEmit` and `git diff --check` all passed. This is fresh lint/type validation of the current source. It does not replace the still-pending final full Jest run or restore the simulator's text setting. No implementation code or the user's untracked instruction file was changed during handoff extraction.
