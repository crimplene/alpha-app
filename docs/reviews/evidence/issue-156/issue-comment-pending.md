# Historical progress draft — superseded

GitHub access recovered. The current user deferral decision and result summary were published at https://github.com/crimplene/alpha-app/issues/156#issuecomment-8203669200 and linked on #155/#128. The draft below was never posted and retains historical partial status; do not publish it as current.

Implementation progress for #156 (29 December 2026; issue remains open):

- Independently reproduced the existing native regression on unfixed source: regular iPhone 16e simulator, iOS 26.1, actual RN scale 2.643, portrait canvas 67.67dp.
- Shared workspace now selects a compact presentation using available space relative to text. It gives activities priority in the bounded header and places the enlarged landscape prompt beside the writing area. Compact prompt spacing and intrinsic stacked landscape tools preserve font scaling, the 120dp canvas floor and 1dp tolerance.
- Compact iPhone SE3 simulator / iOS 26.1 (23B86) / Expo Go 58.0.9 / Maestro 2.14.0 / light / actual accessibility-extra-large and RN scale 2.643: hidden and revealed landscape native checks pass, runner exit 0, canvas 134×134dp, distinct 177.5×53.5dp Pen/Eraser/Clear targets inside safe areas. Compact portrait partial checks passed with a 152.5dp canvas and two real strokes.
- Iterations identified and corrected offscreen header activities, header scroll changes on rotation, hidden Reveal text observations, stacked-tool flex overlap, and a Settings-remount regression. Existing Settings-rotation and focused App/Workspace interface tests now pass (228 tests on iOS/Android Jest presets). These simulated tests are separate from native measurements.
- Still pending: full final non-empty Quiz Reveal/rotation/editing run, compact Guided Tracing/default-size checks, regular-phone confirmation and final broad validation. Broader Android/tablet evidence remains #155. No browser or screen-reader checks are claimed.

Evidence and running findings: docs/reviews/issue-156-implementation.md; raw captures/logs/screenshots: docs/reviews/evidence/issue-156/. Session handoff updated. Changes are uncommitted; no issue closure is requested.
