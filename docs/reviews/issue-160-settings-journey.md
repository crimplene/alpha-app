# #160 — Settings with revealed Quiz ink

Work started 31 December 2026 at `9a65fb4`; final native verification completed 1 January 2027. The user requested the next agreed journey after activity availability. [#160](https://github.com/crimplene/alpha-app/issues/160) was OPEN with no native issue blockers at the initial live read. This report records available-platform verification; no issue closure, commit or push was performed.

## Scope and ownership

The new [fresh-session entry](../../.maestro/expo-settings-quiz-ink.yaml) and [journey](../../.maestro/native-layout/settings-quiz-ink.yml) reuse the existing opt-in native checker and exact Quiz ink checkpoint. They select eligible Alphabet before drawing, draw two real strokes, save the checkpoint, Reveal, open Settings, change to Dark/Blue/Fine through the native theme/swatch/slider controls, rotate with Settings open, scroll to thickness labels and back to Appearance, dismiss via Done, reopen, rotate back with Settings open, and dismiss by backdrop on iOS. The Android branch uses Back and remains unexecuted while no Android target is available.

No Retry, Next, mode/content switch, ink injection or app restart occurs inside the checkpoint interval. Four captures are required: hidden checkpoint, revealed layout/ink comparison, Dark landscape after Done, and Dark portrait after the second dismissal. The same prompt, attempt, stroke IDs/raw colour/width and guide-relative path points must survive. Theme changes intentionally recolour the rendered ink through the existing theme mapping; this is not a pixel-equivalence claim.

WorkspaceLayout still owns allocation, Quiz owns experience state and the tracer owns ink/guide geometry. No production application code, data entity, storage contract, preference semantics, navigation behavior, dependency or native project is changed. The human-readable application schema therefore remains unchanged. Enlarged-text and screen-reader work stays deferred.

## Isolation and restoration

Run only through the native helper with the [setup](../../.maestro/fixtures/issue-160-setup.py) and [check](../../.maestro/fixtures/issue-160-check.py) hooks; [instructions and safety contract](../../.maestro/fixtures/README.md). Each run uses a disposable owned clone; original source devices stay shutdown. The fixture selects the inspected `@sirtwang/alpha-app` scope explicitly, backs up original preferences and manifest presence, and seeds only Charcoal/Medium/Light. Progress/legacy keys and unrelated files are preserved.

After the UI journey passes, the host check verifies actual stored Blue/Fine/Dark values and all four native captures, stops the clone's host, and restores original preference bytes/presence in `finally`. Original absent manifests return to absence. Restoration checks unrelated keys and external file hashes; preference restoration leaves unexpected unrelated changes in place and fails the run. Private temporary backups contain original store data and are excluded from curated repository artifacts. Failed prototypes are cleaned up by deleting only their owned clone. This does not establish restart/persistence acceptance for #161 or a user-data reset policy.

## Fixture regressions and prototype evidence

The initial setup correctly stopped before launching Maestro because its lookup assumed a manifest already existed. Inspection found a valid empty scoped directory. The [filesystem-interface regression](evidence/issue-160/fixture-red.txt) reproduces that exact failure; the fixture now supports and exactly restores absent manifests. Inventory also found a stale anonymous alpha-app experience on the regular test source; [the second regression](evidence/issue-160/fixture-scope-red.txt) demonstrates ambiguous lookup. Selecting the inspected current owner scope resolves it without guessing between stores.

The [six fixture safety tests](evidence/issue-160/fixture-green.txt) pass: fresh absence, inline/external preference restoration, byte preservation of unrelated progress, refusal of original/non-iOS targets, current-owner selection with stale anonymous data, and preservation/reporting of unexpected progress changes. These are filesystem/guard tests, not native execution.

Initial compact and regular native prototypes passed the four ink captures and preference restoration. Their flow was then strengthened to reach the bottom thickness labels before scrolling back to Appearance. Final visual review found that a label-visibility predicate could still pass while the regular-iPhone scroll viewport clipped the labels. Mandatory element-relative gestures inside `settings-content` now exercise both directions, followed by label/Appearance checks. [Before](evidence/issue-160/scroll-refinement/before-regular.png) and [after](evidence/issue-160/scroll-refinement/after-regular.png) retain that rendered coverage correction. No native geometry assertions were weakened. Final-flow results are recorded separately below. No product defect or application fix has been established by these fixture/flow iterations.

## Final verification

The final explicit-scroll-gesture flow passed on all three available iOS simulator targets. Each runner executed one case with zero failed/skipped cases, four native captures with no detector errors, successful preference verification/restoration and no cleanup errors. All captures measured normal **1×** text; themes were Light → Light → Dark → Dark and stroke counts stayed **2 → 2 → 2 → 2**.

| Simulator target | Logical portrait / landscape bounds | Native captures | Minimum shorter canvas edge | Evidence |
| --- | --- | --- | --- | --- |
| iPhone SE3 | 375×667 / 667×375 | 4 passing | 211dp | [Analysis](evidence/issue-160/compact/analysis.json), [JUnit](evidence/issue-160/compact/junit.xml) |
| iPhone 16e | 390×844 / 844×390 | 4 passing | 206.3dp | [Analysis](evidence/issue-160/regular/analysis.json), [JUnit](evidence/issue-160/regular/junit.xml) |
| iPad mini A17 Pro | 744×1133 / 1133×744 | 4 passing | 528dp | [Analysis](evidence/issue-160/ipad/analysis.json), [JUnit](evidence/issue-160/ipad/junit.xml) |

All use iOS **26.1 (23B86)**, Expo Go **58.0.9**, Maestro **2.14.0**. [Device/host metadata](evidence/issue-160/device-metadata.json). Exact checkpoint comparisons remain distinct from visual review of Settings portrait/landscape, slider-label scrolling, and the revealed ink after dismissal. Screenshot display orientation is validated using PNG EXIF orientation; the original PNG files are retained unchanged. Native geometry uses the existing 1dp rounding allowance, with no tolerance or required-target weakening.

The [relevant existing iOS/Android Jest checks](evidence/issue-160/jest-focused.txt) pass: **six suites / 40 tests** for Settings behavior and native ink/checker assertions. These use simulated native environments. Six fixture filesystem/guard tests pass separately. Lint and typecheck pass without warnings/errors. The unchanged production/checker source hashes are retained [separately](evidence/issue-160/production-source-unchanged.json) from the [new native flow/fixture hashes](evidence/issue-160/source-sha256.json). The previous full app suite was not repeated for this verification-only change; no unfiltered Web/default runner pass is claimed (#176 remains separate).

All task-owned clones and the managed Metro listener on 8092 are gone; all three original source devices remain shutdown. [Cleanup record](evidence/issue-160/cleanup.json). The private recovery archive from the authorised scope cleanup is intentionally retained. Unrelated `prompts/prompt.md` edits are preserved and outside this task.

No browser, physical-device, enlarged-text or screen-reader execution is claimed. Native input/captures, filesystem tests and simulated Jest evidence remain separate. Android preflight is [blocked](evidence/issue-160/android-preflight.json): `adb` is unavailable. Its Back branch and native storage fixture/restoration need actual Android implementation/execution when a target becomes available; adding the branch does not verify it.

## User-authorised obsolete-scope cleanup

During this work the user explicitly requested removal of the old storage scope. The stale `@anonymous/alpha-app-3b00e334-a88c-4a3c-82f0-ef366ffaff6c/RCTAsyncLocalStorage` directory was backed up, verified and removed from the shutdown regular-iPhone test source. The current `@sirtwang/alpha-app` storage remained byte-for-byte unchanged; other experience files were preserved. [Maintenance record](evidence/issue-160/old-scope-removal.json).

The verified recovery archive is retained privately in the ignored `.expo/storage-backups/` directory. Active application legacy-store retention remains unchanged; this was limited maintenance of that obsolete Expo Go scope, not a new application migration or general deletion policy.
