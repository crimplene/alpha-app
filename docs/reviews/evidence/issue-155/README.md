# Issue #155 evidence index

See [the report](../../issue-155-implementation.md) for the device matrix and interpretation. JSON and screenshots are actual native observations unless explicitly identified as diagnostics or Jest. Files are local review artifacts until committed/published.

**Tracker wrap-up, 30 December 2026:** #155 is closed for the completed iOS normal-text scope. Remaining Android evidence is [open native sub-issue #178](https://github.com/crimplene/alpha-app/issues/178), blocked until tools/targets are available and kept outside `ready-for-agent`. Deferred enlarged-text/reader scope, including the enlarged-iPad discrepancy, remains unresolved under #128/#156. This is not Android or deferred-scope acceptance.

- [Compact default-text follow-up, 30 December 2026](compact-default-2026-12-30/README.md): current compact native evidence at `55bd054`, superseding the earlier compact default rotation blocker. Reuses separately identified #142 Quiz ink evidence; does not turn historical failed runs into passes.
- [iPad default-text follow-up, 30 December 2026](ipad-default-2026-12-30/README.md): complete current aggregate, exit 0 / 24 passing native captures. Includes the prior red native run and repair of the Quiz flows' stale implicit-Alphabet precondition after Word practice. Application behavior is unchanged.
- [Regular-iPhone normal-text follow-up, 30 December 2026](iphone-default-2026-12-30/README.md): complete unchanged aggregate at `fb38fca`, exit 0 / 24 passing native captures at normal 1× text. Current Android preflight is blocked by unavailable `adb`. The raw iOS text-category name `large` is retained as metadata, not an enlarged-text claim.

- `regular-default-attempt-*`: 22 passing captures, overall runner exit 1 before the last landscape Reveal pair. Includes Practice five forms/both orientations/tools and uninterrupted non-empty Quiz Reveal/rotation/editing.
- `regular-default-landscape-*`: separate focused case, exit 0, two passing native landscape hidden/revealed captures. Does not turn the earlier failed run into an exit-0 run.
- `ipad-default-suite-*`: exit 0, three cases and 24 passing native captures at actual scale 1. `ipad-default-landscape-*` is a separate passing two-capture preflight.
- `ipad-enlarged-suite-*`: overall exit 1; both Quiz cases pass (10 captures), Alphabet portrait passes, Alphabet landscape reports chooser/selected-content/Stroke order bounds failures. Pre-check screenshot and captured scroll position differ; root cause unresolved. Remaining enlarged Practice scenarios were not reached.
- `regular-enlarged-clean-*`: clean three-case suite, exit 1, two measured Quiz canvas failures at actual RN scale 2.643; Practice unknown runner error without a measured capture. Product follow-up #156. No enlarged ink/reveal/rotation pass.
- `regular-enlarged-header-end-*`: single Alphabet portrait capture passes at real scale 2.643 after scrolling the bounded activity header to its end. Not a complete enlarged workspace run.
- `regular-enlarged-initial-*`, `regular-enlarged-scrolled-*`: diagnostic scroll positions. Initial expected scale 2.353 was a calibration mistake; actual capture is 2.643. Neither is counted as a successful enlarged run.
- `compact-default-blocked-*`, launch logs and `compact-expo-launch-prompt.png`: initial zero-capture launch blockers. Later `compact-existing-prompt*` diagnostics cleared queued confirmations; foregrounding the existing app resolved access.
- `compact-default-workspace-*`: one passing Alphabet portrait capture, scale 1, 375×667; exit 1 because rendered landscape never appeared. Remaining default scenarios unverified.
- `compact-enlarged-quiz-*`: one failing hidden Quiz capture, actual scale 2.643, 375×667, 327×2dp canvas and tools outside the safe area; added to #156. No enlarged ink/Reveal/rotation pass.
- `initial-*`, `foreground-*`, `orientation-readiness-native-blocked.log`: earlier runner diagnostics, not accepted full-matrix evidence.
- `interrupted-*`: overlapping/uncertain runs retained for diagnosis, excluded from verification claims. A “0 flows” warning for an empty unsharded remainder did not prove that ordered flows were absent; `.yaml` entry naming is convention, not proof that direct `.yml` flows were unsupported.
- `*-red.log`, `*-green.log`: Jest interface regressions for orientation readiness, exact font-scale report matching and emitted metadata. They are simulated/unit checks, not native execution.
- `jest-contended.log`: concurrent native/Jest attempt with a five-second test timeout. `jest-sequential.log`: subsequent full iOS/Android pass before the final metadata/font tests. `jest-final-sequential.log`: final coverage-enabled iOS/Android run passes 56 suites / 1,024 tests after all changes. `lint-final.log` and `typecheck-final.log` pass.

Native captures retain the 120dp canvas minimum and 1dp rounding allowance. Screen-reader and browser verification were not performed.
