# #156 — enlarged Quiz writing space

**Paused by user decision, 29 December 2026: enlarged-text work is a very low priority backlog.** See [the decision](../agents/enlarged-text-backlog.md). #156 remains open at `priority:P3`; #121/#122 are likewise deferred and removed from `ready-for-agent`. #155/#128 retain ordinary default-text scope and priorities. Earlier implementation plans below are historical, not authorisation to resume.

Decision published and independently verified: [#156](https://github.com/crimplene/alpha-app/issues/156#issuecomment-8203669200), [#155](https://github.com/crimplene/alpha-app/issues/155#issuecomment-8203670896), [#128](https://github.com/crimplene/alpha-app/issues/128#issuecomment-8203672652). GitHub credential access recovered; the earlier lookup failures are retained below as history.

The last compact enlarged Quiz run completed **exit 0, eight captures**, with stroke counts `[0,2,2,2,2,1,2,0]`: Reveal, both rotations, exact ink preservation, erase, continued drawing and Clear pass. Guided Tracing completed **exit 0, six captures**, `[0,0,2,1,2,0]`. Actual simulator scale was 2.643. These results do not complete the default-text or wider device matrix, which remains unverified where missing.

Cleanup: original system text category `large` restored and read back on compact/regular iPhones; compact shut down and original regular phone booted. Capture/screenshot collectors stopped; isolated Metro 8092 retained. No additional enlarged-text work is scheduled. The selected-content style guard was narrowed to `Boolean(selectedContent)` as a typing cleanup. Final checks pass: **56 suites / 1,030 tests**, lint without warnings, TypeScript and `git diff --check`. Browser and screen-reader testing was not performed.

## Reproduction

Agent-executed Maestro on iPhone 16e simulator, iOS 26.1 (23B86), Expo Go 58.0.9, Maestro 2.14.0, light theme. Actual system text `accessibility-extra-large`, reported RN font scale 2.643. The existing `.maestro/expo-quiz-ink.yaml` failed before drawing on unfixed source: canvas 67.67 × 67.67dp, below the unchanged 120dp floor. See `evidence/issue-156/red-capture.json` and `red-maestro.log`. Logical portrait viewport 390 × 844; selected prompt `alphabet:gha`.

The measured prompt occupied 312.33dp, header 176.33dp, and tools 168.67dp. Eraser wrapped onto two lines. These are actual native measurements, separate from Jest's simulated layouts.

## Work in progress

Shared workspace adjusts header/prompt presentation and tool width allocation. Quiz still owns question/Reveal state; tracer still owns guide and ink geometry. Font scaling, canvas minimum and 1dp tolerance are unchanged. No screen-reader verification is claimed.

Focused interface tests were added before the fix and failed on both native presets; the existing native interface regression independently reproduced the reported symptom before any product edits. Focused tests pass after the initial change. Final native results and complete validation will be recorded below when execution finishes.

## Findings recorded during implementation

| Finding | Native evidence | Status |
| --- | --- | --- |
| Original enlarged Quiz consumes writing space | Regular iPhone 390×844 at 2.643: 67.67dp canvas | Reproduced before edits; shared allocation fix in progress |
| Prompt and tool text wrapping consume height | Original prompt 312.33dp; tools 168.67dp | Compact prompt spacing and weighted row tools implemented |
| Bounded compact header can leave activities offscreen | Compact native taps did not enter Quiz; screenshot remained in Practice | Activities placed first in constrained presentation; helper now requires all activity controls visible before tapping |
| Header scroll range changes after rotation | Return-to-portrait capture reported activities clipped by controls | Reset constrained header to its start on layout; native journey scrolls header after return rotation |
| Hidden Reveal text retains landscape line observations | Return portrait rect 41.33dp high but recorded two 41dp text lines | Stateless prompt native subtree remounted on orientation; final full rotation run pending |
| Three tool columns are too narrow beside landscape prompt | Compact 667×375 at 2.643: 311dp tools, 48dp canvas | Shared workspace selects stacked tools in this presentation |
| Stacked tool wrappers collapsed and overlapped | Compact native capture: Pen/Eraser 48dp controls only 6dp apart; text clipped | Explicit zero flex now removes positive shorthand basis; correction now passes compact enlarged hidden/revealed landscape; full ink journey still pending |

Partial post-change native results: compact portrait hidden/checkpoint/Reveal passed at 375×667, actual scale 2.643, with a 152.5dp canvas and two real strokes. An earlier regular-phone iteration passed portrait and landscape preservation (177.33dp / 166.33dp canvases) but failed return-portrait checks. These partial results are **not a final passing full journey**.

Interrupted/startup attempts: the original test server and regular simulator stopped during the first interruption. Compact was initially at Expo Go Home; a subsequent launch reached an unavailable-server screen. Both were diagnosed from screenshots and the server was restarted. At the next user continuation, all test processes and simulators were stopped again. `stack-fix-maestro.log` ended mid-flow with no capture for the latest `flex: 0` correction. No native green is claimed for that correction. Restart only the isolated test server and relevant simulator; preserve app storage.

Current outstanding verification: corrected stacked landscape bounds; full enlarged non-empty ink journey through both rotation directions and editing; compact Guided Tracing and Quiz at default/enlarged text; regular phone confirmation; final lint/typecheck/tests. Broader tablet/Android matrix remains #155; unavailable cells must stay unverified. No browser or screen-reader checks have run.

Latest continuation: attempted to read #156 before posting the findings. Both the repository launcher and the approved connection diagnostic stopped because **existing credential lookup timed out**. No issue mutation was attempted, no credentials/scopes were changed, and no GitHub update is claimed. Findings are preserved here and in the session handoff pending a working credential lookup.

Runner recovery finding: on the latest continuation, the prior temporary Maestro binary and temporary wrapper/artifact directories were absent. PATH, the prior path, the user Maestro directory and Homebrew/temp inventories were checked before recovery. Java 21 remains installed. Restore the exact official CLI 2.14.0 into task temporary storage and verify the previously recorded SHA-256; do not treat the missing temporary binary as an app failure. Evidence already copied into this repository survives; unsaved temporary screenshots do not.

The broad Jest run identified an existing style assertion that required every drawing button's `flexGrow` to equal 1. The new presentation uses weighted row slots and intrinsic stacked heights. Updated that interface test to require stretching row controls, zero-grow stacked controls, unchanged ≥48dp target minima and no Pen summary. Actual native overlap/canvas assertions remain unchanged.

Additional regression found by the broad suite: changing constrained header order remounted Settings and closed its open modal while crossing presentations. The pre-existing interface regression failed on iOS and Android. Header sections now retain stable React keys while changing order, preserving Settings state. This is part of #156's change, not a separate backlog issue. An old fixed 58dp prompt-minimum assertion also needs the new beside-canvas presentation's 0dp minimum; its unchanged prompt/Reveal/tool/ink state assertions remain required. Final green rerun is pending.


### Latest verified result

Compact iPhone SE (3rd generation) simulator, iOS 26.1 (23B86), Expo Go 58.0.9, Maestro 2.14.0, light theme, actual `accessibility-extra-large` / RN scale 2.643: **landscape hidden and Reveal comparison both pass, runner exit 0**. Viewport 667×375, canvas 134×134dp. Pen/Eraser/Clear each measure 177.5×53.5dp, separated vertically, inside safe areas. See `compact-landscape-green-captures.json`, `compact-landscape-continued-maestro.log` and saved screenshots. This verifies the `flex: 0` correction and Reveal stability; it does not yet establish full non-empty rotation/editing.

All 228 focused App/Workspace interface tests pass on the iOS/Android Jest presets after the Settings key fix. These are simulated layouts, separate from actual native results. The user confirmed the Mac is unlocked; the approved GitHub read retry still timed out retrieving the existing credential. No mutation was sent. A ready-to-post progress update is saved in `evidence/issue-156/issue-comment-pending.md`.


### Guided Tracing check found an allocation regression

Compact SE3 at actual 2.643 text: Alphabet portrait passes with a 164dp canvas. Landscape at 667×375 fails because the shared constrained 26% sidebar is only 167dp wide: selected content is 266dp high, chooser 148.5dp high, Stroke order 114dp high and extends beyond the sidebar/safe area. The writing canvas is 253dp, so this is sidebar allocation rather than a canvas failure. Recorded at 23:18:18.973Z in `continued-captures.jsonl`; runner exited 1. This is recorded under #156 because its shared-layout iteration introduced the narrower sidebar. The workspace will allocate more width when selected content/Stroke order occupy that sidebar, while retaining the prompt presentation for Quiz. No assertions or safe-area rules are relaxed.

### Guided Tracing allocation green

The selected-content sidebar change is red/green on both native Jest presets (167dp/26% presentation rejected; 50% constrained selected-content allocation accepted) and on the actual compact simulator. At scale 2.643, Alphabet now passes native portrait (164dp canvas) and landscape (212dp canvas; 320dp sidebar; selected content 178dp; Stroke order 48dp). The same native journey completed with exit 0 and six passing captures: `[0, 0, 2, 1, 2, 0]` strokes for portrait, landscape, drawing, erase, continued drawing and Clear. This confirms actual tool input and bounds; exact guide-relative rotation geometry remains the separate Quiz ink journey. Canonical artifact: `compact-guided-enlarged-green-captures.json` and the matching runner log/screenshots.

The final full compact enlarged Quiz journey has started using `.maestro/loaded-quiz.yaml`, with JUnit output and capture streaming enabled. No product changes are planned while it runs.


### Full Quiz attempt: native passes followed by report interaction failure

The compact enlarged full run (JUnit `compact-quiz-enlarged.xml`, exit 1) produced four passing captures: hidden portrait, two-stroke checkpoint, portrait Reveal stability and landscape ink preservation. At return portrait, the report action interaction closed the diagnostic overlay and no return capture was recorded. The current screenshot shows the same revealed form and two strokes, but that is not an assertion pass. The runner failed finding `native-layout-report`; this is recorded as a driver/report interaction failure, not as measured product ink loss. Preserve its JUnit/log/captures/screenshots. Report helper now asserts the panel at entry, before action and after action, settles the panel/scroll before action, and taps report actions once. Product bounds/ink assertions are unchanged; full rerun required.


The guarded rerun again passed the first four captures and then stopped immediately when the diagnostic panel closed during its return-portrait action; the guard prevented further report scrolling into the canvas. The close/reopen after rotation is the unreliable interaction. Restored the established keep-panel-open pattern for the return preservation check. The product's activities-first header and scroll reset now keep its bounds valid behind that retained panel, so the earlier reason to reopen no longer applies. No checkpoint, state, bounds or ink assertion is skipped; another complete native run is required.

Final validation in progress: lint passes. TypeScript caught the selected-sidebar style condition returning a general ReactNode (`selectedContent && style`) rather than a boolean. Narrow it with `Boolean(selectedContent)` after the active non-empty native journey finishes, to avoid hot-refreshing that attempt; then rerun typecheck. This is a typing correction, not a measured layout failure. Full broad tests still need the final green run.
