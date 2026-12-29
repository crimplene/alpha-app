# Issue #154 — non-empty native Quiz ink through Reveal and rotation

The former native journey never drew, then called Retry before rotating. It could not detect ink loss. The revised journey uses the existing native checker and tracer observation seam, with two native strokes and an uninterrupted attempt through Reveal and both rotation directions, followed by erase, continued input and Clear. See [the run guide](../agents/native-layout-tests.md#non-empty-quiz-ink-and-rotation-154).

## Ownership and assertions

The tracer registers read-only render geometry in the opt-in checker: its existing frame, attempt ID, guide visibility and marks containing the exact SVG path strings. Existing geometry/ink ownership and reprojection remain unchanged. The app supplies Quiz prompt identity. Test support owns capture/checkpoints and validation. Native SVG refs measure the rendered guide and ink viewport. No second projection implementation or injected drawing bypass is introduced.

Save ink checkpoint fails for absent, empty, one-stroke or indistinguishable input. Preserve checks stable IDs/styles, every rendered point relative to guide center and scale, same prompt/attempt, revealed state and agreement with measured native guide/ink bounds. Erase must remove exactly one known stroke; continued drawing adds one while preserving the survivor; Clear leaves zero marks. Layout remains checked independently, including before/after Reveal.

## Regression evidence

The new detector tests ran against the old contract: the actual recorded Android Quiz layout with controlled non-empty render observations was accepted after deleting all marks or shifting a path 30dp. Both regressions failed with `Received array: []` on both presets. The revised contract rejects both failures. Further tests cover rotation-relative geometry, native guide drift, changed prompt/attempt, hidden answer, absent instrumentation and the edit sequence. These are detector tests, not new native execution.

## Native runner evidence

The official Maestro CLI 2.14.0 was downloaded to temporary storage and its SHA-256 matched the release checksum (`8ec4d45b57d8fe1cabac5063fba93fe8badd1b0768a01918be2c192b28b96500`). Java 21 and the existing booted iPhone 16e / iOS 26.1 simulator are available. Expo Go 58.0.9 uses an isolated opt-in Metro server on 8092; the user's existing server remains untouched. The simulator's original system text setting is `large` (RN scale 1).

Native execution initially found unsupported dynamic-swipe syntax, retained report scrolling and Expo Go's floating Tools window intercepting taps after rotation. The final flow uses supported element-relative swipes, explicit orientation settling and panel-open gates. The checker panel is an in-window development overlay with no workspace allocation. Expo SDK 58's process-only `__expo_disable_fab=1`, `__expo_disable_auto_launch=1` and `__expo_disable_onboarding=1` launch parameters remove the external interceptor without changing saved settings. No driver-session wrapper or persistent launcher setting is required. See [Expo's launch contract](https://docs.expo.dev/develop/development-builds/development-workflows/#using-launch-urls-in-automation-scenarios).

Native SVG measurements also exposed the existing 1dp canvas border: guide placement is relative to the measured inner ink viewport. Assertions use that origin and retain the 1dp tolerance. This corrects the measurement relationship rather than loosening the check.

### Default text — passed

On iPhone 16e / iOS 26.1 / Expo Go 58.0.9 / Maestro 2.14.0, system text `large` produced RN font scale 1. The complete single-runner flow exited 0. All eight captures pass: empty initial screen, two-stroke checkpoint, Reveal stability, landscape preservation, portrait-return preservation, one-stroke erase, two-stroke continued drawing, empty Clear. Prompt and attempt IDs remain stable throughout the journey.

Artifacts: [native captures](evidence/issue-154/ios-default-captures.json), [runner log](evidence/issue-154/ios-default-maestro.log), [hidden ink](evidence/issue-154/issue154-default-hidden-ink.png), [landscape ink](evidence/issue-154/issue154-default-landscape-ink.png).

### Native negative control — expected failure

A temporary local tracer mutation replaced resize reprojection with Clear. The same native runner drew and saved two real strokes, revealed successfully, then rotated. The checker reported `drawing: stroke identities changed`, `drawing: missing stroke 0`, and `drawing: missing stroke 1`; the runner exited 1 at the preservation assertion. Prompt/revealed state and layout were retained, so this catches the missing-ink failure rather than relying on a layout/presence check.

Artifacts: [negative captures](evidence/issue-154/ios-negative-captures.json), [runner log](evidence/issue-154/ios-negative-maestro.log). The temporary mutation was immediately removed; the restored tracer SHA-256 is `e5f19f4557a84e876ef09e5114064e2d4c8c0a0b1b6a08bb038ec74a2ac03bbc`. No fault flag or negative-flow file remains in the implementation.

### Enlarged text — passed

On the same iPhone 16e / iOS 26.1 / Expo Go 58.0.9 / Maestro 2.14.0, actual system text `extra-extra-extra-large` produced RN font scale 1.353. The complete native flow exited 0, with all eight captures passing and stroke counts `[0, 2, 2, 2, 2, 1, 2, 0]`. Portrait was 390×844 and landscape 844×390. Reveal and both rotation directions retained prompt, attempt and ink; erase, continued drawing and Clear passed. The simulator text setting was subsequently restored to `large` and independently read back.

Artifacts: [native captures](evidence/issue-154/ios-enlarged-captures.json), [runner log](evidence/issue-154/ios-enlarged-maestro.log), [hidden ink](evidence/issue-154/issue154-enlarged-hidden-ink.png), [landscape ink](evidence/issue-154/issue154-enlarged-landscape-ink.png).

### Native execution coverage

| Target | Default text | Enlarged text |
| --- | --- | --- |
| iPhone 16e, iOS 26.1 | Passed, scale 1 | Passed, scale 1.353 |
| Android | Unavailable: no device/emulator | Unavailable: no device/emulator |
| iPad / wider phone and tablet matrix | Follow-up #155 | Follow-up #155 |

[Available-device output](evidence/issue-154/available-devices.log) lists iOS simulators and Chromium, with no available Android device/emulator. Android Jest presets do not replace Android native execution. No browser or screen-reader execution is claimed.

### Final automated validation

`NativeInkRecorded.native.test.ts` replays the actual default and enlarged native captures through layout, Reveal, preservation and edit assertions. It also confirms ordinary layout passes on the native negative-control capture while ink preservation rejects the dropped strokes. This is recorded-data replay, not another native run or simulated-dimension native evidence.

`npx jest --selectProjects iOS Android --runInBand --watch=false`: **54 suites / 1,008 tests passed** against the final source, including the recorded-data replay. `npm run lint`, `npx tsc --noEmit` and `git diff --check` passed without warnings or errors. No coverage percentage was measured. The earlier detector red/green and actual native negative-control evidence remain distinct from this final passing run.

## User Android acceptance and closure

After receiving the Android verification instructions, the user reported that all checks pass and explicitly requested closure of #154. The user subsequently clarified that Android verification was manual and enlarged font scale was not tested. Device model, OS, exact default font scale and artifacts were not supplied. Android enlarged-text coverage remains unverified under #155. The earlier unavailable Android cells describe agent-executed evidence, not a rejection of the user's acceptance. #154 was closed and independently confirmed CLOSED. Detailed device/text-size coverage remains #155, now verified to have zero open blockers.
