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

### Coverage still to record

The enlarged iPhone run is recorded below after completion. `maestro list-devices` lists iOS simulators and Chromium, with no available Android device/emulator. Android default/enlarged native execution is unavailable in this environment and is not replaced with Android Jest preset results. iPad and the wider phone/tablet matrix remain #155; web and screen-reader work remain outside this task.
