# Issue 149: option C implementation

Date: 2026-12-26. Completed: the user confirmed verification was good and requested completion on 2026-12-26.

## Accepted treatment

The user selected C and retained B as plan B. The shared tracer now renders a stronger filled guide with a narrow canvas-coloured boundary around learner ink whenever the guide is visible. This applies to Guided Tracing and revealed Quiz guides, across the existing template sources. It adds no controls or persisted preferences.

Light guide opacity is 0.88 and dark is 0.54. Their unrounded composited guide/canvas contrast ratios are 3.2298580661808334 and 3.260540674508083 respectively. The boundary is 1.2 reference units on each side, scaled with the existing ink-width function. Saved width remains the coloured stroke’s width. See the `implementedOptionC` section in [measurements](issue-149-options-contrast.json); earlier entries describe the original options comparison.

All boundary underlays render before all coloured learner strokes, retaining both strokes at crossings. Dots, completed path sections and active paths reuse the same geometry. Completed mark/section rendering remains memoized. Hidden Quiz guides do not add a boundary. Stored marks, ink identities, fitting, reprojection, eraser hit-testing and attempts are unchanged. No stroked glyph contours or artwork changes are introduced.

## Stroke cues

Checking the stronger fill exposed a secondary contrast regression: the previous path tones would give only 2.497977990237729 light and 2.3217797429961906 dark against the guide. A rendering-interface regression demonstrated this failure before the correction.

Cue paths, arrows, leaders and number-circle fills now use darker green #263F31 in light mode and lighter green #D2E8D6 in dark mode. Their guide contrast is 3.5099969987848088 and 3.585322212061523. Existing paths, arrows, number placement, number text and contrasting start-dot treatment remain. Semantic guide, ink-boundary and cue appearance is centralized in the theme module.

## Plan B

Keep the stronger fill and set `inkSeparationWidth` to zero in both entries of `TRACING_APPEARANCE` in themeStyles.ts. The tracer then omits the extra render pass. This is an explicit development fallback, not an automatic switch or a new learner setting. Trial and reassess ink/guide overlap if C is rejected; B’s known overlap trade-off remains. Update the option-C rendering expectations if the accepted product contract changes.

## Automated evidence

- Before the fix, the new tracer-interface tests failed on iOS and Android presets: guide contrast was 1.564185312987428 / 2.306999884776148 and separation paths were absent. An initial missing AsyncStorage test mock was corrected before collecting that red result.
- After C, the added cue contrast check failed on both presets at the values above; it passes after the cue tone correction.
- Final `npm test`: 919 tests, 46 suites passed across all three configured projects. These include 10 new native-preset cases (five cases per platform), with loops over all five inks and three widths.
- Coverage includes actual tracer render properties after responder input, guide alpha compositing on Alphabet a, Matra kḹ, conjunct kṣa and Word devanāgarī; dots, completed/active sections, crossing layer order, hidden/revealed guides, theme changes, cue toggling, rotation round trips, erasing, Clear and attempt reset. The existing app and hook regressions also passed.
- `npm run lint` and `npx tsc --noEmit`: clean. `git diff --check`: clean.

Tests mock SVG primitives and simulate layout/responder events. They check rendering contracts and geometry, not native pixels, touch latency, physical visibility or accessibility conformance.

## Visual evidence and remaining verification

Browser: the earlier static SVG comparison used actual Alphabet a artwork and synthetic Fine strokes. It is a design comparison, not the running mobile app. No browser runtime verification is claimed for this implementation.

Native simulator: iPhone 16e, iOS 26.1, Expo Go. Inspected Alphabet a in both themes; Gold/Bold dots over the guide have a visible canvas-coloured boundary. Inspected Matra kḹ in both themes with cues on/off, including a Gold dot on the central stem. Inspected the final cue-tone correction on kḹ in both themes. Test dots were cleared; left Light, Gold/Bold, cues enabled, kḹ selected.

Automation drag produced a dot rather than a continuous line, and an attempted slider change left Bold selected. Do not treat this as native Fine/Medium, line-crossing or performance verification. No Android, tablet, native rotation or enlarged-text check is claimed. Workspace sizing/control placement was not changed.

The verification checklist supplied for user sign-off was:

1. In both themes, draw over the guide and across earlier ink using all five inks and Fine, Medium and Bold. The coloured width should stay consistent; the boundary should help without looking like a wide eraser trail.
2. Check Alphabet a, Matra kḹ, conjunct kṣa and a long Word. Dense curves and counters should remain understandable. Toggle authored stroke cues; numbers, arrows and start dots should remain clear. Words gain no stroke-order control.
3. In Quiz, draw before Reveal, then reveal. Ink geometry must stay fixed while the stronger guide and boundary appear. Retry/Next must clear the attempt as before.
4. Rotate with a revealed guide; check alignment, erase/clear and theme changes. Draw a long continuous stroke and many crossing strokes to check responsiveness and section joins.

The user accepted option C after verification on 2026-12-26 and requested completion. No extra device/OS matrix details were supplied, so the earlier simulator limitations remain recorded rather than being recast as agent-observed native results. Option B remains the fallback. Screen-reader work remains deferred under the project decision.
