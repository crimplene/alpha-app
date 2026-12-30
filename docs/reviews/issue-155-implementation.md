# Issue #155 — native workspace device evidence

**Priority decision, 2026-12-29:** [Enlarged-text work is deferred at very low priority](../agents/enlarged-text-backlog.md). Its matrix cells remain unverified where incomplete and are not a current gate. Default-text device coverage and other ordinary native checks remain active; this issue is not closed by the deferral.

Issue: https://github.com/crimplene/alpha-app/issues/155. **Closed after scope transfer, 30 December 2026:** the user requested wrapping the completed iOS work and retaining Android until targets are available. Remaining Android phone/tablet normal-text verification is [open sub-issue #178](https://github.com/crimplene/alpha-app/issues/178), P1 / 5 points, `needs-triage`, blocked on Android availability and outside `ready-for-agent`. The native parent link and both issue states were independently verified. This closure does not establish Android acceptance; unexecuted cells remain unverified. Settings, preference restart, picker/navigation and Flashcards journeys remain separate follow-ups.

The unresolved historical enlarged-iPad scroll/capture discrepancy and incomplete enlarged matrix remain deferred under [#128](https://github.com/crimplene/alpha-app/issues/128#issuecomment-8238057166), alongside #156/#121/#122; screen-reader work remains separately deferred. Closure does not mark those areas fixed or verified. The dated native evidence below is preserved.

**Text-size terminology:** the iOS metadata category `large` in the normal-text runs below corresponds to the app's measured **normal 1× font scale**. It does not describe an enlarged-text run. Keep the raw category for reproducibility and use the actual measured scale when interpreting results.

**Compact default-text follow-up, 30 December 2026:** the existing Practice journey now passes on an isolated iPhone SE3 clone at source revision `55bd054`: 14 native captures, all five forms in both orientations, and real draw/erase/continue/Clear input. A separate isolated landscape Quiz comparison also passes, with two captures and an unchanged 211×211dp canvas across Reveal. Both runs report actual font scale 1 and zero native layout errors. Together with the eight retained #142 compact Quiz ink/rotation captures, these cover the compact default scenario set across separate passing runs. See [the current compact evidence](evidence/issue-155/compact-default-2026-12-30/README.md) for source reconciliation, screenshots, checks and cleanup. This supersedes the older compact default rotation blocker below; those earlier runs remain historical evidence. The wider device matrix remains open.

**iPad default-text follow-up, 30 December 2026:** at base `e6d3b78`, the full aggregate passes on an isolated iPad mini A17 Pro / iOS 26.1 clone: **24 captures, zero native layout errors**, actual font scale 1, both orientations, all five Practice forms/tools and complete Quiz ink/Reveal/rotation/editing plus landscape Reveal comparison. The initial run reproduced a stale test precondition after Word practice: the app correctly kept the selected content and showed Quiz unavailable. Both Quiz flows now explicitly select Alphabet before a fresh attempt; the same aggregate then passes. Application code and assertions are unchanged. See [the native red/green evidence and current iPad report](evidence/issue-155/ipad-default-2026-12-30/README.md), including sampled screenshot review, lint/typecheck and cleanup. Earlier iPad runs below remain historical evidence.

**Regular-iPhone normal-text follow-up, 30 December 2026:** the unchanged aggregate at `fb38fca` passes on an isolated iPhone 16e / iOS 26.1 clone: **24 captures, zero native layout errors**, normal 1× text, all five Practice forms in both orientations, real tools, non-empty Quiz Reveal/rotation/editing and the independent landscape Reveal comparison. The user queried the raw category name `large`; actual native scale was confirmed as 1, so no text reduction or setting change was necessary. See [the regular-iPhone report](evidence/issue-155/iphone-default-2026-12-30/README.md) for screenshots, measurements, checks and cleanup. A current approved-context Android preflight remains blocked because `adb` is unavailable.

## Scenarios and ownership

The existing `workspace.yml` now calls a shared `practice-layout.yml` for Alphabet a, Mātrā kḹ, Virāma kh, conjunct kṣa and the long Word devanāgarī. Each scenario selects through the ordinary picker and captures native bounds plus an unobscured workspace screenshot in portrait and landscape. `practice-tools.yml` draws two native strokes, erases one, continues drawing and clears; it checks native layout and actual observed stroke counts (2, 1, 2, 0). These counts do not assert exact Guided Tracing guide-relative preservation.

The existing `quiz-ink.yml` retains exact non-empty guide-relative preservation, prompt/attempt/revealed state, portrait→landscape→portrait, erase, continued drawing and Clear. After that uninterrupted journey completes, the workspace flow starts a fresh landscape attempt and compares hidden/revealed bounds within that orientation. No Retry occurs inside the non-empty preservation sequence.

Capture/checking stays in test support; WorkspaceLayout, Quiz and the tracer retain their existing ownership. No product layout, projection, settings, screen-reader behavior or native dependency is changed. The opt-in test launcher now exposes a portrait/landscape test identifier derived from the actual native viewport; flows wait for that rendered state after rotating before using control coordinates.

## Evidence requirements

Each run records device model/UDID/OS, simulator versus physical, text category, actual RN font scale, logical dimensions, theme, scenario/orientation, runner result, captures and screenshots. Actual measurements and runner execution are distinct from replay or simulated Jest dimensions. Reports are not GPU/pixel-equivalence proof. Screenshots complement measurement and real interactions.

## Android clarification

The user clarified during this task that their Android checks were **manual** and **enlarged font scale was not tested**. Model, Android version, exact default scale and artifacts have not been supplied. This preserves their acceptance of #154 without populating detailed #155 device cells with inferred metadata. Android enlarged text remains unverified. No local Android SDK, phone/emulator or tablet target was visible at initial inventory.

## Device matrix

All agent-executed runs below use iOS 26.1 (23B86) simulators, Expo Go 58.0.9 and Maestro CLI 2.14.0. They are not physical-device checks. Exact scenarios, logical dimensions, state and artifact references are retained in the linked run metadata.

| Device | Normal text (1×), current evidence | Historical enlarged-text evidence (deferred) | Remaining evidence |
| --- | --- | --- | --- |
| Regular iPhone 16e | 390×844 / 844×390: [complete aggregate, 24 captures, exit 0](evidence/issue-155/iphone-default-2026-12-30/README.md) | Earlier scale 2.643 captures: Alphabet portrait passes after scrolling; hidden Quiz fails the canvas minimum in both orientations | Normal-text scenario set covered; enlarged work remains deferred under #156 |
| Compact iPhone SE (3rd generation) | 375×667 / 667×375: [14 Practice + 2 landscape Reveal + 8 retained #142 Quiz ink captures](evidence/issue-155/compact-default-2026-12-30/README.md), separate passing runs | Earlier scale 2.643 capture: hidden Quiz has a 327×2dp canvas and tools outside safe area; later #156 evidence remains separate | Normal-text scenario set covered; broader enlarged evidence remains deferred |
| iPad mini (A17 Pro) | 744×1133 / 1133×744: [complete current aggregate, 24 captures, exit 0](evidence/issue-155/ipad-default-2026-12-30/README.md) | Earlier scale 2.643 run: both Quiz cases and Alphabet portrait pass; Alphabet landscape bounds check fails | Normal-text scenario set covered; enlarged complex forms/Words/tools and discrepancy investigation remain deferred |
| Android phone | User reports manual checks passed; model/OS/exact scale/artifacts absent | **Not tested**, per user | Detailed #155 cells remain unverified; current `adb` preflight blocked |
| Android tablet | No target enumerated by current blocked preflight | No execution claimed | Unverified; accessible Android toolchain/target required |

The following paragraphs and later detailed sections retain historical runs. They do not replace the current normal-text results above or resume deferred enlarged-text work.

The regular default scenarios collectively cover five Guided Tracing forms in both orientations, tool input and the uninterrupted non-empty Quiz Reveal/rotation/edit journey plus landscape Reveal stability. They come from **two sessions**, not a single exit-0 full-suite run. See [the 22-capture run](evidence/issue-155/regular-default-attempt-run.json) and [the focused exit-0 result](evidence/issue-155/regular-default-landscape-run.json).

No browser or screen-reader run is claimed. Android Jest is simulated validation and does not supply Android native coverage. The older #154 enlarged scale 1.353 pass does not establish sufficiently large text for #155.

The [iPad default suite](evidence/issue-155/ipad-default-suite-run.json) exited 0 in 4m34s with 14 Practice, eight Quiz ink and two landscape Reveal captures, all error-free. A separate [preflight](evidence/issue-155/ipad-default-landscape-run.json) also passed. The preflight revealed landscape screenshot was visually inspected: prompt/answer/actions are readable, the canvas is large, and drawing tools are inside the safe area. Full-suite ink/tool operations supply interaction evidence beyond those screenshot observations. The default long-Word landscape and enlarged non-empty Quiz landscape screenshots were also visually inspected: content fits the canvas, tools remain inside the safe area, and the enlarged Quiz retains both strokes. This is sampled visual review, not automatic screenshot approval for every cell.

## Enlarged iPad result

The [enlarged suite](evidence/issue-155/ipad-enlarged-suite-run.json) exited 1: both Quiz cases passed, including non-empty Reveal/rotation/erase/continue/Clear (10 error-free captures). Practice passed Alphabet portrait, then failed Alphabet landscape at 1133×744, scale 2.643. It produced 12 captures overall, 11 passing and one failing. Complex forms, long Words and Practice tools were not reached.

The failing report lists chooser/selected-content outside safe area and clipped by controls, plus Stroke order outside the safe area. Its captured chooser y=718.5dp and selected-content y=601dp differ from the scrolled-in controls in the [pre-check workspace screenshot](evidence/issue-155/screenshots/ipad-enlarged-suite/expo-practice/ipad-enlarged-alphabet-landscape-workspace.png). The screenshot shows the chooser around y=608dp and Stroke order around y=669dp, while the capture reports chooser y=718.5dp and Stroke order y=779dp. The [failed report screenshot](evidence/issue-155/screenshots/ipad-enlarged-suite/expo-practice/landscape-failed-report.png) confirms the reported failure. This is an unresolved scroll-position/capture discrepancy, not an approved passing baseline or a confirmed product layout root cause. Investigate the native position before/after opening/capturing the test panel and correlate screenshots with native measurements before choosing a fix. Do not infer that the measurement or screenshot alone establishes operability; keep every existing assertion. No layout/checker fix was applied for this finding.

## Confirmed enlarged-text failure — #156

The clean three-case suite at actual RN scale **2.643** exited 1. Its two measured Quiz captures failed only `canvas: less than 120dp of writing space`:

| Scene | Viewport | Canvas | Content/theme |
| --- | --- | --- | --- |
| Hidden Quiz portrait | 390×844 | 67.67×67.67dp | `alphabet:śa`, light |
| Hidden Quiz landscape | 844×390 | 14.67×14.67dp | `alphabet:ṭha`, light |

[Run metadata](evidence/issue-155/regular-enlarged-clean-run.json), [raw captures](evidence/issue-155/regular-enlarged-clean-captures.json), [JUnit result](evidence/issue-155/regular-enlarged-clean.xml). Workspace screenshots visibly confirm the tiny writing area: [portrait](evidence/issue-155/screenshots/regular-enlarged-clean/expo-quiz-ink/iphone-regular-enlarged-initial-workspace.png), [landscape](evidence/issue-155/screenshots/regular-enlarged-clean/expo-quiz-landscape/iphone-regular-enlarged-landscape-hidden-workspace.png). No enlarged iPhone drawing, Reveal or ink preservation is claimed because the checks failed first. Practice ended with an unknown runner error and no new measured capture; that is unverified, not a demonstrated Practice layout failure.

Compact iPhone SE adds a [native reproduction](evidence/issue-155/compact-enlarged-quiz-run.json) at 375×667, scale 2.643, `alphabet:pha`, light theme: canvas **327×2dp**, empty/invalid ink bounds, Pen/Eraser/Clear outside the safe area and tools clipped by workspace. The [workspace screenshot](evidence/issue-155/screenshots/compact-enlarged-quiz/compact-enlarged-quiz/iphone-compact-enlarged-initial-workspace.png) visibly confirms the collapsed writing area and bottom controls cut off. Added to [#156](https://github.com/crimplene/alpha-app/issues/156#issuecomment-8195712941); no later ink/Reveal/rotation was reached.

Filed [#156 — Keep Quiz writing canvas usable at enlarged system text](https://github.com/crimplene/alpha-app/issues/156), independently confirmed OPEN and linked under #128. The existing native interface regressions are red; no product layout fix or green enlarged Quiz run exists yet. #155 remains open for the missing matrix and failed cells. No font cap, device offset, canvas threshold or rounding tolerance was changed.

## Validation

**Final checks pass:** `npm run lint` (no warnings), `npx tsc --noEmit`, `git diff --check`, and `npm test -- --selectProjects iOS Android`: **56 suites / 1,024 tests**, 26.804 seconds, coverage 95.81% statements / 98.11% lines. See [Jest](evidence/issue-155/jest-final-sequential.log), [lint](evidence/issue-155/lint-final.log) and [typecheck](evidence/issue-155/typecheck-final.log). This run was sequential after native runners finished and test devices were shut down. No failing timeout or threshold was increased. Evidence types and incomplete runs are indexed in [the artifact README](evidence/issue-155/README.md).

## Runner readiness regressions

Initial native runs reproduced visible picker content absent from the default modal-filtered hierarchy and taps delivered while the app still showed the old orientation after the driver rotation command completed. A simulator restart alone and foreground activation alone did not reliably fix the sequence. The documented iOS `snapshotKeyHonorModalViews: false` runner option allowed all five Guided Tracing scenarios, tool operation and non-empty Quiz rotation to execute: the preserved [partial run](evidence/issue-155/regular-default-attempt-run.json) has 22 passing measured captures, but the runner exited 1 at the final landscape checkpoint action. It is not a complete passing workspace run.

Report actions are centred in their scroll panel and retried only when a tap makes no visible change. `wait-orientation.yml` waits for the existing opt-in launcher's rendered viewport identifier, then settles animation; it does not inject dimensions, restart attempts or weaken native bounds/ink assertions. The simulated-dimension readiness-interface regression ran red before adding the identifier (two failures: missing `native-layout-portrait`), then green on iOS and Android presets (six tests). Logs: [red](evidence/issue-155/orientation-readiness-red.log), [green](evidence/issue-155/orientation-readiness-green.log). This unit result does not establish native rotation execution. Native follow-up execution is recorded separately.

The native readiness control correctly failed when the app remained portrait after the driver's landscape command; it did not accept that as landscape evidence. Foreground activation did not resolve this. During one overlapping native/Jest attempt, a pre-existing SelectedContentContext case exceeded its five-second timeout (53 suites passed, one failed). The test simulator was shut down and full Jest validation was rerun sequentially; **54 suites / 1,010 tests passed** (134.018 seconds). See [the sequential log](evidence/issue-155/jest-sequential.log). No test timeout or detector tolerance was increased.

On first compact-simulator use the native driver timed out before any flow command. The Xcode log shows its HTTP server started at 16:20:24, after Maestro's last readiness check at 16:20:13. Evidence: [runner startup failure](evidence/issue-155/compact-default-startup-timeout.log), [Xcode startup log](evidence/issue-155/compact-default-xctest-startup.log). Retried with the documented `MAESTRO_DRIVER_STARTUP_TIMEOUT=240000` (milliseconds) and the already installed same-version driver. This changes bootstrap allowance, not app assertion deadlines, font values, measurement tolerances or passing baselines.

The longer startup allowance let the compact driver start. The in-runner Expo entry executed `openLink` and reported tapping Open, but the [native screenshot](evidence/issue-155/compact-expo-launch-prompt.png) still shows the OS confirmation; Metro had no connected runtime and the opt-in launcher wait failed. [Run metadata](evidence/issue-155/compact-default-blocked-run.json) explicitly records zero captures and unknown app dimensions/RN scale/theme. Native computer control also failed to start, so a manual Open was requested. This is not recorded as a passed compact layout cell or a demonstrated product layout failure.

## Enlarged portrait and scroll position

System `accessibility-extra-large` actually produces RN scale **2.643**, not the initially expected 2.353. The first capture failed with activity controls outside their bounded scroll viewport. Two header flicks did not reach those controls. At the end scroll position, five element-relative native flicks produced a passing Alphabet portrait capture at **390×844, scale 2.643**, with a 152.33dp canvas. [Passing single-case run](evidence/issue-155/regular-enlarged-header-end-run.json), [initial failed capture](evidence/issue-155/regular-enlarged-initial-run.json), [intermediate scroll position](evidence/issue-155/regular-enlarged-scrolled-run.json). These are separate diagnostic/verification runs, not a complete enlarged matrix. No product layout changed and no clip/overlap/120dp rule was relaxed.

The reusable flow now scrolls inside the actual header/sidebar node at enlarged text, never from screen centre, and retains every bounds assertion. Independent Practice, Quiz ink and landscape Reveal entries start fresh app sessions while retaining storage; the ink journey itself is uninterrupted. Pre-check workspace screenshots are retained even when an assertion fails. Current captures additionally record active template ID, effective theme and capture time directly from app state. Historical recordings are not backfilled with invented observations.

## Assertion and metadata red/green

The old font matcher accepted numeric prefixes: expected 1 could accept 1.353, and expected 2 could accept 2.643. Tests execute the actual YAML report expression: six negative assertions failed before the separator boundary fix; all twelve tests passed afterwards across the two presets. [Red](evidence/issue-155/font-scale-red.log), [green](evidence/issue-155/font-scale-green.log). This is flow-contract unit validation, not native execution.

Capture metadata regression failed for missing supplied template/theme before the collector change; all 36 collector tests passed afterwards across both presets. [Red](evidence/issue-155/metadata-red.log), [green](evidence/issue-155/metadata-green.log). Metadata stays optional for historical captures and is supplied by current app state in actual native runs.


## Compact launch recovery and default evidence

The diagnostic accepted only existing queued OS confirmations, without sending another deep link. The app appeared beneath another confirmation, then the OS returned to Home after the remaining prompts were handled. Foregrounding the installed Expo Go session through `simctl launch` showed the correct opt-in app without a prompt; the earlier manual Open request is no longer needed. Two failed launch-diagnostic results and screenshots remain in the evidence directory. They are not layout verification.

The maintained `loaded-workspace.yaml` entry foregrounds the loaded session after driver startup using documented `launchApp: { stopApp: false }`, preserving the process and storage. The [compact default aggregate](evidence/issue-155/compact-default-workspace-run.json) then produced one passing Alphabet a portrait capture: iPhone SE (3rd generation), iOS 26.1 simulator, 375×667, actual scale 1, light theme, 288.5dp canvas. The runner exited 1 waiting for `native-layout-landscape` after `setOrientation: LANDSCAPE_LEFT` returned complete. This is blocked rotation execution, not a demonstrated landscape pass or product layout root cause. Remaining scenarios were not reached. No readiness timeout or measurement threshold was relaxed.


## Settings and outstanding actions

Original `large` text was restored and independently read back on regular iPhone, compact iPhone and iPad after their enlarged runs. iPad is back to its original shutdown state; the task-created compact target is shut down. Regular iPhone is back to its original booted state, with another `large` readback after reboot. See [settings restoration](evidence/issue-155/settings-restoration.json).

#155 is closed for the completed named iOS normal-text scenario sets: compact iPhone (reusing #142's Quiz ink journey), current iPad aggregate and current regular-iPhone aggregate. The user-requested Android follow-up is [#178](https://github.com/crimplene/alpha-app/issues/178), OPEN and blocked until Android is available; the current approved-context preflight cannot find `adb`. Android user verification is manual, without supplied device metadata; do not fill those cells by inference. Enlarged-text #156 and the enlarged iPad scroll/capture investigation remain deferred under #128, as does screen-reader work. The agreed Settings/persistence/picker/Flashcards journeys remain subsequent work. Issue closure, child state/labels and native parent linkage were live-verified; no application change, commit or push was part of this wrap-up.
