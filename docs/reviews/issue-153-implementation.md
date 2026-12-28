# Issue #153 — fail closed on missing native measurements

Implemented 28 December 2026. Expected native targets now depend on explicit application state (selected content kind, authored Stroke order availability, mode and Reveal), independently of the registry. Test-support owns validation; the shared workspace continues to own allocation and control placement.

Required activity, drawing-tool, chooser, selected-name, Quiz and eligible Stroke order labels cannot disappear silently. Required text fails if `lines` is missing or empty. The vector Quiz answer slot remains required while hidden, without a text-line requirement. Practice without a selected template, Words without stroke cues, hidden Quiz without Retry and Flashcards without writing controls retain their distinct applicability. Stroke order also participates in existing control bounds/overlap checks.

## Regression evidence

Before the fix, both iOS and Android Jest presets failed the new recorded-data regressions: removing every `*-text` target and `selected-name` from the final recorded Word Practice capture returned `[]`; removing `selected-name.lines` also returned `[]`. The tests expected missing-target and missing-line failures. After the fix, the focused detector/instrumentation suites pass (44 tests across both presets).

Coverage includes selected/unselected Practice, authored/unauthored characters, Words, hidden/revealed Quiz, Flashcards, missing applicability, lost labels and missing lines. A controlled applicability mutation of recorded Practice data verifies missing eligible Stroke order registration. Historical native JSON remains unchanged: known scenario metadata is supplied only in replay, and incomplete older captures now fail rather than receiving invented measurements. Existing clipping, safe-area, minimum canvas, Reveal stability and rotation-checkpoint tests remain.

No workspace sizing, control placement, persistence or guide/ink geometry changed. This work replays existing native data and uses synthetic detector scenarios. No new native device, simulator, Maestro or browser execution is claimed; the focused device matrix remains #155, after #154.

## Final checks

- Full iOS/Android Jest presets: 48 suites, 954 tests passed.
- `npm run lint`: passed without warnings.
- `npx tsc --noEmit`: passed.
- `git diff --check`: passed.

Issue #153 remains open pending user sign-off. #154 is the next implementation task; #155 remains the native evidence follow-up.

## Android verification follow-up — coordinate origins

The user's five Android captures at 360 × 700.33dp, font scale 1, include every required measurement but all report `controls: outside safe area`. The controls start at y=16dp; the computed safe area starts at y=31.67dp and extends to y=732dp, beyond the reported application window. Quiz prompt, answer, actions and canvas bounds remain identical across the supplied hidden/revealed states (these are separate captures, not an executed Reveal checkpoint comparison).

Raw user evidence is preserved in [android-user-captures.json](evidence/issue-153/android-user-captures.json), including its original failure reports. The existing calculation combines `useSafeAreaFrame` (Android provider frame relative to root view, as implemented by the installed safe-area-context library) with targets measured via `measureInWindow`. Those origins can differ in an embedded/window-inset Android host.

The follow-up measures the enclosing provider with the same `measureInWindow` API as the targets, applies its local safe-area insets, and requires provider/target measurements to settle together. Context frame, measured provider bounds and insets are retained as `safeAreaSource` diagnostic evidence. Missing provider measurements fail visibly; no frame fallback, platform offset, safe-area exemption, new wrapper or workspace layout change is introduced. The provider ref is attached only when native development checks are enabled. A single ref adapter accounts for safe-area-context's outdated pre-RN-0.88 View ref declaration; the host ref is a current RN ViewInstance.

The new Capture-button integration regression feeds recorded target callbacks through the real registration, collector and report UI. Before the fix, all five cases reproduced the exact `controls: outside safe area` error. After the fix, replay with an explicitly simulated window-relative provider origin passes. Further tests preserve a nonzero embedded provider origin, reject real top/bottom/left unsafe bounds and fail on a missing provider ref. This closes the calculation defect without treating the original failing logs as passing native execution. An Android rerun must confirm the measured provider origin on the user's host; the original captures did not contain provider bounds or inset inputs.

Reference: [RN 0.88 window measurements](https://reactnative.dev/docs/0.88/the-new-architecture/layout-measurements), [Expo SDK 58 safe-area context](https://docs.expo.dev/versions/v58.0.0/sdk/safe-area-context/). Source confirmation: installed safe-area-context `SafeAreaProvider.kt` calls `getFrame(rootView, this)`, while its frame context is forwarded unchanged.

Follow-up validation: full iOS/Android Jest presets passed (50 suites, 974 tests); lint and TypeScript passed without warnings, and diff checks passed. No new simulator/device, Maestro or browser execution was performed by the agent. The original user Android run remains recorded as failing; sign-off awaits a fresh run with the corrected coordinate source.

## Passing Android verification supplied by the user

The subsequent [seven Android captures](evidence/issue-153/android-user-verified-captures.json) all report `errors: []`: Practice with authored Stroke order, Practice without authored Stroke order, Words, hidden Quiz, revealed Quiz and two Flashcards captures. These are native portrait captures at 360 × 700.33dp and font scale 1; device model and Android version were not supplied.

The raw source confirms the origin mismatch: `providerFrame.y = 0`, `providerBounds.y = -31.666656494140625`, and local `insets.top = 31.66666603088379`. Applying the inset to the measured window origin yields safe-area y ≈ 0.0000095dp (rounding), height ≈ 700.33dp. Thus actual nonzero system insets are retained while the incorrect origin offset is removed. This is stronger evidence than the initial simulated reproduction, and a new Capture-button replay uses these exact measured bounds, frame and insets.

The supplied hidden/revealed Quiz prompt, answer, actions, canvas and drawing-tool bounds match exactly. Every row has `revealCompared: false`, so these captures do not claim execution of Save pre-Reveal checkpoint / Check Reveal stability. No rotation or enlarged-text evidence is present in this batch. Those wider native checks remain #155. The Android safe-area failure in #153 is verified resolved by this batch; issue closure remains subject to the user's instruction.

The expanded native Capture replay suites pass (34 tests across iOS/Android presets). Lint and TypeScript checks pass without warnings. Production code is unchanged since the preceding 974-test full native preset run; this verification adds measured-evidence replay tests only.
