# Rendered native layout regressions (#127)

Use this layer alongside Jest when changing workspace allocation, selected content, text reflow or Quiz Reveal. It runs against the actual application on iOS/Android. It measures native views with `measureInWindow` and rendered text lines with `onTextLayout`; it does not supply fake canvas dimensions or override system font scale.

User decision, 2026-12-29: enlarged-text work is [deferred at very low priority](enlarged-text-backlog.md). The enlarged-text methods below remain available for a future explicitly prioritised task; they are not a current completion gate. Default-text native checks remain active.

## Start

```sh
EXPO_NO_DEV_MENU=1 npm run start:native-layout -- --port 8090 --localhost
```

Open the displayed project URL in Expo Go on the simulator. For automation on SDK 58, retain the launch-only parameters `__expo_disable_fab=1`, `__expo_disable_auto_launch=1` and `__expo_disable_onboarding=1`. A bare manually reconstructed `exp://` URL drops these options; the floating Expo Go Tools button can then intercept taps after rotation. For example:

```sh
xcrun simctl openurl booted 'exp://127.0.0.1:8090?__expo_disable_fab=1&__expo_disable_auto_launch=1&__expo_disable_onboarding=1'
```

These reserved parameters are removed before app routing and do not change saved menu settings. See [Expo's automation launch contract](https://docs.expo.dev/develop/development-builds/development-workflows/#using-launch-urls-in-automation-scenarios).

 For a physical device, use an accessible LAN URL instead of localhost. Leave any ordinary Metro server on its own port. `EXPO_PUBLIC_NATIVE_LAYOUT_CHECKS=1` opts into the checker. Normal development runs omit the launcher and all measurement refs/handlers; release builds cannot enable it, even with that flag. No new dependency, route, persisted preference, native project or screen-reader feature is added.

The small **Layout checks** launcher opens test tools without occupying layout space. It is only in this opt-in development run. The tools themselves support landscape and keep Dismiss reachable at enlarged text. Dismiss the report to inspect/touch the workspace or take an unobscured screenshot.

## Check a screen

1. Set the device's real system text size; do not mock `Dimensions` for this run. Record the reported `font scale`, device/OS, orientation, template and theme. The simulator Features menu has Increase/Decrease Preferred Text Size. Count and restore changes after testing.
2. Choose an Alphabet Character Template or long Word through the ordinary picker.
3. Open **Layout checks**, then **Capture native layout**. A pass checks the active measured targets: safe-area containment, containing/scroll viewport bounds, native text-line overflow, non-overlapping controls, controls/names outside the canvas, and at least 120dp on the canvas's shorter edge. The 120dp floor is a conservative project regression threshold, not a universal usability/accessibility standard.
4. In Quiz before Reveal, use **Save pre-Reveal checkpoint**. Dismiss, Reveal, reopen and use **Check Reveal stability**. It compares actual prompt/answer/action/canvas/tool bounds with a 1dp rounding tolerance. Missing/invalid state, changed viewport/font scale, absent measurements and unstable layouts fail rather than silently passing.
5. Rotate with the answer revealed and run **Capture native layout**. This checks the new orientation without comparing it with the old orientation. A general capture explicitly says it does not test Reveal stability. To compare Reveal in the new orientation, Retry, save a fresh checkpoint and Reveal again.
6. Exercise Pen/Eraser/Clear and retain existing ink-alignment/rotation checks. Bounds do not prove handwriting performance, touch delivery, visual legibility or absence of arbitrary unregistered overlays. Screenshots and actual interactions complement the assertions.

Each capture writes one `NATIVE_LAYOUT_CAPTURE` JSON line to Metro with viewport/font scale, native bounds, text lines, state, errors and whether Reveal was compared. Preserve the raw data with the run notes. Test-surface/measurement failures must remain visible; do not add allowlists or approve a failing baseline just to make CI green.

## Repeat with Maestro

The flows in `.maestro/native-layout/` drive the same checker and normal app controls. Maestro is installed and available; resolve its executable in the current session before considering installation. The repository does not add it to app dependencies. Connect Expo Go to the opt-in server first. Use the installed host app's exact bundle/package ID as `APP_ID` (Expo Go differs from app.json's standalone app IDs).

```sh
maestro test --config .maestro/config.yaml -e APP_ID=<installed-host-app-id> -e FONT_SCALE=1 -e RUN_LABEL=iphone-default .maestro/native-layout/workspace.yml
```

For Expo Go, prefer opening the project **inside the same runner session** so driver startup cannot leave the host at the home screen. Pass the exact launch URL (including the automation parameters):

```sh
maestro --device <device-id> test --config .maestro/config.yaml \
  -e APP_ID=<installed-host-app-id> -e FONT_SCALE=1 -e RUN_LABEL=device-default \
  -e 'EXPO_URL=<exact Expo launch URL>' \
  --debug-output <artifact-directory> .maestro/expo-workspace.yaml
```

`expo-workspace.yaml` uses `openLink`, accepts only the matching first-launch “Open in Expo Go?” confirmation when present, waits for the opt-in launcher, then calls the existing workspace flow. It does not clear storage or restart an attempt during the ink journey. This uses [Maestro's documented Expo launch approach](https://docs.maestro.dev/get-started/supported-platform/react-native.md) and [iOS deep-link confirmation handling](https://docs.maestro.dev/reference/commands-available/openlink.md).

Configure the OS enlarged-text setting, read its actual RN scale from a capture, then repeat with that exact `FONT_SCALE` and a distinct label. A flow checks that value against the real report, so an enlarged run cannot be claimed from a default-size pass. The workspace flow covers Alphabet, Mātrā, Virāma, a conjunct and a long Word in both orientations, Guided Tracing drawing/erase/continue/Clear, Quiz Reveal comparison in each orientation, and non-empty ink rotation while revealed. It does not clear app storage. It changes the current mode/template, resets Quiz attempts and briefly selects drawing tools; use a test session and restore any desired settings afterwards.

Screenshots are artifacts, not automatically approved goldens. The flows have no web target. No Maestro run or CI integration is established just by adding YAML. Run on an installed, loaded opt-in development app; release/preview builds correctly lack the checker.

## Evidence and responsibility

Keep these evidence types separate:

- Detector/Jest tests: unit rules, recorded-native-capture replay, and disabled/release behavior. Existing Jest app tests still simulate layout.
- Native captures: real rendered measurements on the named device/OS/font setting.
- Maestro runs: only claim execution when its runner actually ran, with results/artifacts.
- Browser checks: not native evidence; web is outside the product verification matrix.

The #127 implementation report records the initial iPhone evidence. Follow ADR 0001 for iPhone/iPad/Android phone/tablet coverage and #128 for the broader native verification matrix. TalkBack/VoiceOver testing remains deferred under the project decision.

## Ownership

`test-support/native-layout` owns capture/validation/reporting. The workspace, tracer and content/prompt components only register existing native nodes through a no-op-by-default hook. No alternate workspace, test sizing algorithm, hidden answer, or ink state is introduced. WorkspaceLayout remains the owner of space allocation; the tracer remains the owner of guide/ink geometry.

Documentation: [React Native measurements](https://reactnative.dev/docs/0.88/the-new-architecture/layout-measurements), [Text](https://reactnative.dev/docs/0.88/text), [Modal orientations](https://reactnative.dev/docs/0.88/modal), [Expo SDK58 safe areas](https://docs.expo.dev/versions/v58.0.0/sdk/safe-area-context/), [Expo/Maestro](https://docs.expo.dev/eas/workflows/examples/e2e-tests/), [Maestro orientation](https://docs.maestro.dev/reference/commands-available/setorientation).

## Required measurements (#153)

Captures include `content.selectedContent` (`none`, `character` or `word`) and `content.strokeOrderAvailable`, supplied explicitly by application state. Required targets are determined from that state and the active mode, never from whichever registrations happen to exist. Missing applicability is a failure.

Activity labels are always required. Writing modes require Pen/Eraser/Clear labels. Practice requires the chooser label and, when selected, the selected name; an eligible Character Template also requires the Stroke order row and label, even when its saved toggle is off. Words never require Stroke order. Quiz requires prompt, hint and action labels, including Retry only after Reveal; its reserved vector answer slot is required in both states but has no native text lines. Flashcards does not require writing controls. Every required native text target must have non-empty line measurements, not merely a bounding rectangle.

Older recordings remain historical evidence. When replaying pre-schema captures, annotate known scenario applicability separately and do not invent missing native bounds/lines. Some captures that passed older checks now correctly fail because later-required label registrations were absent. Recorded-data replay and synthetic applicability mutations are detector tests, not new device execution.

### Native safe-area coordinate source

The opt-in checker measures the enclosing `SafeAreaProvider` with `measureInWindow`, in the same two stable reads as target bounds, then applies the provider-local insets. `useSafeAreaFrame` may use a different root-view origin on Android; it is retained only as diagnostic context, never used as a window-coordinate boundary. Do not compensate with a hard-coded status-bar height or disable safe-area assertions. A missing provider ref fails visibly. The provider ref is attached only in enabled native development runs.

Each new report includes `safeAreaSource` with the context `providerFrame`, measured `providerBounds`, and local `insets`. If a safe-area failure recurs, retain this field as well as the capture. The original Android #153 captures predate it, so replay tests explicitly simulate provider measurements rather than claiming those measurements were present in the original logs.

## Non-empty Quiz ink and rotation (#154)

Use `.maestro/native-layout/quiz-ink.yml` for the focused ink journey (also called by `workspace.yml`). It starts a fresh Quiz, selects Pen, draws two separate native strokes from different positions inside the measured canvas, then saves an ink checkpoint. No Retry, Next, mode or template change occurs between that checkpoint and rotation. The flow checks Reveal, portrait → landscape → portrait preservation, erases exactly one stroke, draws another, and clears the canvas. Default and enlarged system font settings must be separate runs; `FONT_SCALE` is asserted against the actual capture.

```sh
maestro --device <device-id> test --config .maestro/config.yaml -e APP_ID=<installed-host-app-id> -e FONT_SCALE=1 -e RUN_LABEL=quiz-ink-default --debug-output <artifact-directory> .maestro/native-layout/quiz-ink.yml
```

The app's test tools provide **Save ink checkpoint**, **Check ink preservation**, **Check erased ink**, **Check continued ink** and **Check cleared ink**. Saving requires at least two distinguishable strokes, not an empty canvas. It also saves the pre-Reveal bounds for **Check Reveal stability**. The latter compares both layout and non-empty ink. After rotation use **Check ink preservation**, which compares guide-relative geometry without incorrectly requiring the old orientation's window bounds.

The opt-in tracer observation reads the exact M/L path strings supplied to the SVG renderer and the existing tracer frame; the ink hook still owns marks and reprojection. Assertions compare stroke IDs, style, every path point normalized by the guide's center/scale, Quiz prompt ID and attempt ID, revealed state, and native SVG guide/ink viewport measurements. A 1dp normalized rounding allowance accommodates native rounding; the ink SVG occupies the canvas inside its existing 1dp border. This detects dropped or shifted marks rather than only checking that an ink view exists. Screenshots complement these checks; they are not automatic pixel-equivalence goldens and the report does not claim GPU raster validation.

The shared `check.yml` / `check-open.yml` helpers handle the report panel's retained scroll position. The former empty-canvas `quiz-reveal.yml` is retired. Ordinary and release builds attach no additional measurement refs or test controls. No stored settings, navigation IDs, gesture semantics, scoring, or screen-reader work changes.

The checker panel is an in-window development overlay, so it stays in the same window during rotation and allocates no workspace space. The focused flow keeps the same panel open across the return rotation, confirms portrait, and checks preservation before dismissing it for editing. The shared constrained header resets its own scroll position on layout, and its measured activity bounds remain part of the check. Reopening the panel immediately after rotation proved unreliable in the iOS driver at enlarged text. Report helpers assert that the panel is open before scrolling; a missed launcher tap therefore cannot turn a diagnostic scroll into a canvas stroke. The process-only Expo launch flags are part of the native run preconditions, not a change to application settings.

## Focused device evidence (#155)

Use `.maestro/config.yaml` explicitly. After each orientation command, `wait-orientation.yml` waits for the opt-in launcher's actual portrait/landscape viewport test identifier before settling animation and tapping controls; an ignored/delayed rotation fails rather than being counted as a landscape pass. Suite discovery includes three independent entries (Practice, Quiz ink and landscape Reveal) and excludes their parameterised helpers. Each entry opens the project once; no app restart occurs inside the non-empty ink journey. The iOS runner uses the documented `snapshotKeyHonorModalViews: false` option because default snapshots intermittently omitted visible Fabric modal content during native execution. This affects test discovery of UI nodes only; it is not an application accessibility change or screen-reader verification. Modal-open gates and actual native bounds remain required. See [Maestro's workspace configuration](https://docs.maestro.dev/reference/workspace-configuration.md).

Run the suite separately on each required compact/regular iPhone, Android phone, iPad and Android tablet at default and sufficiently enlarged **system** text. Select a supported setting with an actual RN scale of at least 2 where available; record the actual setting/scale rather than treating the older 1.353 run as 2× or maximum text. Record unavailable settings/targets explicitly. Preserve original device settings and restore them afterwards.

`practice-layout.yml` selects Alphabet a, Mātrā kḹ, Virāma kh, conjunct kṣa and devanāgarī through the picker, taking portrait/landscape reports and workspace screenshots. `practice-tools.yml` checks actual native stroke counts after draw (2), erase (1), continued drawing (2) and Clear (0); it does not claim exact Guided Tracing rotation alignment. `quiz-ink.yml` supplies the exact non-empty rotation comparison. The independent landscape hidden/revealed comparison starts a fresh attempt. A complete suite has 24 captures: Practice 14, Quiz ink 8 and landscape Reveal 2. `expo-workspace.yaml` is an optional sequential aggregate with the same 24 checks; it stops at the first failure.

Both Quiz flows use `start-alphabet-quiz.yml` before starting their fresh attempt. It explicitly selects Alphabet through the ordinary Practice picker, then enters Quiz. Practice may have left a Word or another tracing-only selection active; #142 deliberately preserves that selection and shows Quiz as unavailable rather than borrowing Alphabet content. The test must establish eligible content itself. This setup runs only before checkpoints; the non-empty Reveal/rotation sequence still has no content switch or restart.

For each run retain the runner exit/result/log, native JSON lines from Metro, screenshots, device model/OS/UDID, simulator/emulator versus physical, logical dimensions, actual text category/font scale, app theme and selected scenario for every orientation. Keep screenshot legibility review and actual tool interactions distinct from automated bounds results. See [the #155 report](../reviews/issue-155-implementation.md) for measured evidence and unavailable cells.


Run all discovered entries or pass one entry explicitly (use the same environment parameters as above):

```sh
maestro --device <device-id> test --config .maestro/config.yaml \
  -e APP_ID=host.exp.Exponent -e FONT_SCALE=<actual-scale> -e RUN_LABEL=<device-text> \
  -e 'EXPO_URL=<exact Expo launch URL>' --format JUNIT --output <results.xml> \
  --debug-output <artifact-directory> .maestro
```

For a focused rerun replace `.maestro` with `.maestro/expo-practice.yaml`, `.maestro/expo-quiz-ink.yaml` or `.maestro/expo-quiz-landscape.yaml`. Inspect the result's case count and individual outcomes; an overall failure does not invalidate a separately recorded passing capture, and partial captures do not establish a complete passing journey.

For cold iOS driver startup, `MAESTRO_DRIVER_STARTUP_TIMEOUT=240000` permits up to four minutes for bootstrap. Use `--no-reinstall-driver` only when that target already has the matching installed driver. This does not extend app assertion deadlines. First-launch OS confirmation may require a manual Open if the runner cannot dismiss it; record zero app captures as blocked, not as a layout pass.

The shared workspace exposes whether its header presents activities or identity first. At enlarged text, `show-activities.yml` scrolls to the matching edge within the real bounded header/sidebar, then requires Practice, Quiz and Flashcards to be visible before taps. Every bounds assertion remains active. New captures include app-supplied active `templateId`, effective `theme` and `capturedAt`; historical files retain their original metadata. Workspace screenshots are taken before assertions so failing layout remains reviewable. Restore the original system text category and verify its readback after each device run.

For an **already loaded** opt-in project, `.maestro/loaded-workspace.yaml` uses `launchApp: { stopApp: false }` to foreground that session after driver startup, then runs the aggregate. Pass `APP_ID`, `FONT_SCALE` and `RUN_LABEL`; no `EXPO_URL` is used. This follows [Maestro's foreground-without-restart command](https://docs.maestro.dev/reference/commands-available/launchapp). It does not establish a cold-launch/restart test or clear storage. Verify that the correct project and process-only Expo flags were loaded first. Avoid repeatedly queueing deep links while an OS confirmation is pending; drain/resolve the existing confirmations and inspect the app before retrying.


For a focused already-loaded Quiz run, `.maestro/loaded-quiz.yaml` foregrounds without stopping Expo Go, dismisses a retained diagnostic panel if present, and runs the same `native-layout/quiz-ink.yml` regression. It starts a fresh Quiz attempt before drawing, then preserves that attempt through Reveal, both rotations and editing. Pass `APP_ID`, actual `FONT_SCALE` and `RUN_LABEL`, with the same configuration/device/debug options as above. This wrapper requires an already loaded opt-in project and does not establish cold-launch coverage.


## Settings with revealed Quiz ink (#160)

Use `.maestro/expo-settings-quiz-ink.yaml` through the native helper with both `.maestro/fixtures/issue-160-setup.py` and `.maestro/fixtures/issue-160-check.py`. Follow [the exact isolated-run command and fixture contract](../../.maestro/fixtures/README.md). This stateful preference journey is intentionally outside default suite discovery: its setup/check hooks and owned clone are required. Do not run it against learner storage or clear Expo Go data to establish preconditions.

The journey draws two real strokes in an explicitly selected Alphabet Quiz, saves the existing checkpoint, Reveals, and changes theme/ink/thickness in Settings through native controls and slider input. It rotates with Settings open, reaches the bottom thickness labels and returns to Appearance when scrolling is needed, dismisses via Done, reopens and rotates back, then dismisses by iOS backdrop (Android Back branch remains unexecuted). No restart, Retry, Next or selection change occurs within the checkpoint interval. Four required captures establish exact Quiz prompt/attempt, revealed state and guide-relative ink preservation.

The iOS fixture verifies actual Blue/Fine/Dark values and unchanged unrelated storage, then restores original preference bytes/presence after the native case. Private original-store backups stay in temporary run output; curate only public result/evidence artifacts. This is not preference persistence through restart (#161), pixel-identical theme rendering, enlarged-text or screen-reader evidence. [Executed results and platform gaps](../reviews/issue-160-settings-journey.md).
