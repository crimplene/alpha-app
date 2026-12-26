# Issue 127: rendered native layout regressions

Implemented and verified by the user on 2026-12-26. User sign-off recorded. GitHub API reads failed with connection/DNS errors during this work, so implementation followed the recorded #106/#127 requirements in the UX backlog, layout decisions and ADR 0001. No GitHub status change is claimed.

## Change and architecture

The opt-in development checker measures actual native window bounds and text lines through existing workspace nodes. It detects safe-area/ancestor/scroll clipping, text overflow, overlapping controls, controls/names under the canvas, inadequate canvas space and movement/resizing after Quiz Reveal. Capture requires settled native measurements; missing or invalid data fails. Reveal comparison requires an explicit hidden-answer checkpoint with the same viewport/font scale.

`test-support/native-layout` owns capture, assertions and reports. Workspace/content/tracer components register their existing nodes through a no-op-by-default hook. The workspace still owns allocation and the tracer still owns ink/guide geometry. There is no alternate sizing implementation, new routing layer, native module, persistent setting or screen-reader feature. Release builds cannot enable the checker. Ordinary development runs attach no measurement refs/handlers and show no test UI.

A generic layout capture and a Reveal-stability comparison are separate actions; rotation must not compare unrelated orientations. The test modal supports both orientations and has an always-reachable Dismiss action. Text measurements survive same-node ref reattachment rather than being discarded during re-render. Every report opening resets its old result to prevent stale passes.

The small native overlap found during this task is fixed in WritingQuiz: the prompt-copy column uses its content basis instead of a fixed 100dp basis. The native pha prompt/answer pair occupied 115dp and overlapped the Previous button by roughly 3dp in the failing capture. It now wraps actions when required and preserves the reserved answer slot through Reveal. No pen, attempt, content pool or stored drawing preference changes.

## Evidence

- **Native failure before fix:** iPhone 16e, iOS 26.1, Expo Go, 390×844, system font scale 1. Actual Quiz bounds show the 115dp pair overflowing the 100dp copy column and reaching the action row. Saved in `evidence/issue-127/initial-iphone-captures.json`.
- **Native pass after fix:** the same pha Quiz passes; hidden/revealed bounds remain fixed. Full native captures retained in `evidence/issue-127/iphone-captures.json`.
- **Native default size:** portrait empty Practice and long Word devanāgarī; portrait Quiz before/after Reveal; landscape revealed Quiz at 844×390. Safe-area/tool/canvas/selected-content checks pass.
- **Native enlarged size:** changed the actual simulator Preferred Text Size three steps, measured by RN as 1.353. Revealed Quiz passes at 390×844 and 844×390. A fresh enlarged portrait checkpoint and explicit Reveal comparison pass. Pen/Eraser/Clear remain visible inside the safe area. Rotated with the answer revealed; prompt and revealed state remain.
- **Restoration:** reversed all three text-size changes; final Word capture reports font scale 1. Simulator left portrait, Practice, devanāgarī, Pen, Gold/Bold. The isolated opt-in server is on port 8090; the ordinary port-8081 server was left untouched.
- **Detector unit tests:** historical push-down despite component presence, scroll clipping, internal text overflow, unsafe/undersized/overlapping controls, missing/zero canvas, missing lines and stale orientation checkpoints. Replays the real failing native capture and fixed/enlarged captures.
- **Gating tests:** disabled/ordinary and release builds leave the workspace uninstrumented with no test launcher.
- **Maestro:** authored reusable native capture, Reveal comparison and workspace flows. YAML syntax checked. Maestro is not installed here; no Maestro execution or CI run is claimed. These drive the same measured assertions, not presence-only tests or auto-approved screenshots.
- **Jest:** 947 tests, 51 suites passed in the three configured projects. These tests include detector/replay/gating rules and the existing simulated workspace/geometry/session coverage; they do not constitute additional native devices.
- **Checks:** lint and typecheck clean; diff whitespace check clean.
- **Browser:** no browser layout check is used as native evidence.

The capture archive includes development attempts rather than hiding them: one early checker modal wrongly forced portrait and lost text-line records during rotation, and an intermediate Practice report inherited an irrelevant Quiz revealed flag. Both checker defects were corrected before final captures. The final landscape/enlarged captures and final Practice capture show their actual orientation, font scale and mode.

## Remaining verification

Run the native flows on Android and compact phones, plus iPad/Android tablet coverage required by ADR 0001. Repeat default and enlarged system text settings, both orientations, Alphabet and long Words. The 1.353 iPhone result is not a 2×/maximum-accessibility-size result. Full hardware/device matrix coverage belongs to #128 and is not claimed here. No TalkBack/VoiceOver work was resumed.

The 1dp rounding allowance, 44dp control floor and 120dp shorter canvas edge are explicit detector policies, not conformance or learning-effectiveness certification. Registered bounds cannot prove all visible glyph pixels, arbitrary overlay occlusion, touch delivery or handwriting performance; keep screenshots and interaction checks alongside them.

See [the run guide](../agents/native-layout-tests.md) for repeatable commands, report interpretation and Maestro parameters. Do not close #127 from simulated tests or YAML alone.

## User sign-off

The user confirmed “verified” on 2026-12-26. This records acceptance of the implementation without inventing additional device/OS coverage or Maestro execution.
