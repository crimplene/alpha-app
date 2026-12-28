# Rendered native layout regressions (#127)

Use this layer alongside Jest when changing workspace allocation, selected content, text reflow or Quiz Reveal. It runs against the actual application on iOS/Android. It measures native views with `measureInWindow` and rendered text lines with `onTextLayout`; it does not supply fake canvas dimensions or override system font scale.

## Start

```sh
npm run start:native-layout -- --port 8090 --localhost
```

Open the displayed project URL in Expo Go on the simulator. For a physical device, use an accessible LAN URL instead of localhost. Leave any ordinary Metro server on its own port. `EXPO_PUBLIC_NATIVE_LAYOUT_CHECKS=1` opts into the checker. Normal development runs omit the launcher and all measurement refs/handlers; release builds cannot enable it, even with that flag. No new dependency, route, persisted preference, native project or screen-reader feature is added.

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

The optional flows in `.maestro/native-layout/` drive the same checker and normal app controls. Install Maestro from its official documentation if needed; the repository does not add it to app dependencies. Connect Expo Go to the opt-in server first. Use the installed host app's exact bundle/package ID as `APP_ID` (Expo Go differs from app.json's standalone app IDs).

```sh
maestro test -e APP_ID=<installed-host-app-id> -e FONT_SCALE=1 -e RUN_LABEL=iphone-default .maestro/native-layout/workspace.yml
```

Configure the OS enlarged-text setting, read its actual RN scale from a capture, then repeat with that exact `FONT_SCALE` and a distinct label. A flow checks that value against the real report, so an enlarged run cannot be claimed from a default-size pass. The flow covers Alphabet Practice and a long Word in both orientations, Quiz Reveal comparison in each orientation, and rotation while revealed. It does not clear app storage. It changes the current mode/template, resets Quiz attempts and briefly selects drawing tools; use a test session and restore any desired settings afterwards.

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
