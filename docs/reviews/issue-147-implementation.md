# #147 — readable vector selected-content previews

Implemented 2026-12-21; awaiting user verification.

Practice now shows a secondary content-group label, a 56-point catalog-vector character beside its romanised name, and an explicit Choose character action. Words have a full-width vector preview row and Choose word. The preview grows with system text; from font scale 1.3 the chooser stacks below the name to avoid squeezing long transliterations. The existing scrollable workspace controls retain ownership of the available space.

CharacterPreview is a read-only renderer shared by Practice and the Quiz answer. It uses the catalog outline with proportional fitting and a small viewBox margin, without a new native Text fallback. Quiz preserves its reserved answer frame and matching prompt line box; the SVG/path is absent before Reveal and after Retry, Next and Previous. Quiz uses its own alphabet question, and Flashcards retain their own pool. Tracer artwork fitting, stroke guides, ink and gesture state are unchanged. No dependency was added.

## Automated evidence

876 tests in 44 suites passed across the iOS, Android and Web Jest projects. Lint and TypeScript passed without warnings; git diff --check passed. Global coverage: 98.09% lines, 95.53% statements, 88.70% branches and 98.16% functions.

SelectedContentContext.native.test.tsx selects real catalog entries through the App and picker interface: Alphabet a, Mātrā kḹ, Virāma k, conjunct kṣa, and devanāgarī, prāṇāyāma and pratyāhāra. It verifies the exact vector path, complete accessible content, proportional fitting, scaled height, full-width words, explicit chooser and enlarged-text stacking. It checks Practice/Quiz/Flashcards isolation and Quiz Reveal/Retry/Next/Previous. These run at 320×568 and 844×390 with font scales 1 and 2 in both native test projects. Existing picker, ink, gesture, geometry and workspace tests remain passing. Browser-renderer tests verify Reveal with an SVG mock; no interactive browser check was performed.

These are simulated-dimension interface tests, not native layout measurements. This is a feature implementation; no pre-fix bug reproduction is claimed.

## Native evidence and remaining checks

Inspected iPhone 16e Simulator / iOS 26.1 in Light appearance, starting text size and three system Preferred Text Size increases. Restored the starting text size and portrait orientation afterwards.

- Default portrait: complete kṣa and complex kḹ previews alongside romanisation and Choose character; complete devanāgarī word preview and Choose word; drawing tools visible inside the safe area.
- Word contexts: devanāgarī in portrait and pratyāhāra in landscape, including enlarged previews. Enlarged landscape initially squeezed pratyāhāra beside the chooser; the implementation now stacks the action below the name, covered by automated assertions. The final stacked row's full scroll reachability still needs manual confirmation.
- Quiz: no Practice-word context before Reveal; complete vector answer beside the IAST prompt in default and enlarged portrait/landscape. Retry removed the answer and cleared the test mark. Rotating a revealed question with an ink mark to portrait retained the mark and guide. Pen, Eraser and Clear remained visible inside the safe area.

Simulator scroll automation repeatedly returned noWindowsAvailable, limiting verification of the complete scrollable control region. Do not treat those checks as passed. prāṇāyāma is covered by automated catalog/interface tests but was not inspected natively in this slice. Dark appearance, Android phone, iPad, Android tablet, physical-device and assistive-technology checks remain unverified. ADR 0001's full native matrix is not complete.

## User verification

1. In Practice, select Alphabet, Mātrā kḹ, Virāma and a conjunct. Confirm the larger preview is complete, the romanised name is readable, and Choose character opens the picker.
2. Select Words: devanāgarī in lesson 1; prāṇāyāma and pratyāhāra in lesson 3. Confirm the full vector preview and Choose word. Words should not gain Stroke order or Quiz.
3. Enter Quiz from a selected word. There should be no selected-word preview or answer before Reveal. Reveal places the vector beside the prompt without moving the buttons; Retry, Next and Previous hide it again.
4. Repeat in portrait/landscape, both themes and enlarged system text. Scroll the activity/content region to confirm the entire name and chooser are reachable; check the chooser stacks below at enlarged sizes. Draw, Reveal and rotate; confirm the drawing and usable canvas remain intact and Pen/Eraser/Clear stay accessible.
5. Repeat on available Android/iOS phones and tablets, including screen reader focus/labels.

## Follow-up: portrait cropping and landscape density (2026-12-21)

User reported ahiṃsā/name and Choose word being cropped by the portrait canvas, unwanted drawing-tool ticks, oversized landscape activity choices and a crowded bottom row. The iPhone repro at one Preferred Text Size increase hid the selected word/chooser beneath the bounded header's edge. The fixed 36% control limit included the entire selection context, while the activity selector stacked into three rows prematurely.

WorkspaceLayout now keeps portrait selected content in a separate non-shrinking slot before the canvas. Only app identity/activity choices retain a bounded scroll region (24%). Landscape uses a wrapping horizontal activity row; the eligible Stroke order switch moves into the sidebar, leaving only Pen/Eraser/Clear beneath the canvas. Landscape tool icons sit beside their words. Tick decorations and their unused style were removed; accessibility selected state and the selected background remain. ADR 0001 records the revised placement. No dependency or tracer-geometry changes.

Regression evidence: the App/picker test selecting ahiṃsā failed against the unfixed code because selected content was inside the bounded ScrollView. The tick-removal test also failed against unfixed code (one hidden tick versus zero expected). Both now pass. Additional interface coverage verifies compact activity layout, sidebar Stroke order interaction, bottom-row separation and activity switching. Final suite: 884 tests in 44 suites pass. Lint/typecheck and diff whitespace checks are clean.

Native follow-up: iPhone 16e / iOS 26.1, Light appearance. ahiṃsā and Choose word were complete and separated from the canvas at one and three text-size increases. Inspected word and Alphabet landscape at the starting text size: activity choices occupy one row, drawing buttons use a compact icon-plus-word row, and the sidebar stroke toggle works. At three increases landscape activities wrap to two rows and the tool labels remain complete. Quiz was checked in both orientations at starting and three-increase sizes; a revealed question and test ink mark survived rotation, Eraser and Clear operated, and the Pen cue still appeared after clearing with Eraser selected. Restored starting text size, portrait and Pen. No native Android/tablet or dark-theme verification was performed. Enlarged landscape sidebar scrolling still needs a manual check: automation did not scroll it reliably, so full chooser/toggle scroll reachability is not claimed. No interactive browser check; Jest dimensions remain simulated evidence.

Please recheck the reported Android portrait word case and landscape density, including enlarged text. Portrait selected content should stay above the canvas, and landscape Stroke order is now in the sidebar rather than the bottom row.

## Accepted simplification: one form and one name in Practice

The user preferred removing duplicate displays on 2026-12-21. This supersedes #147's original outside-vector-preview requirement for Practice. Devanāgarī now appears only in the tracing canvas, while the romanised name appears only outside with Choose character/Choose word and the secondary group label. The outside name retains a complete accessible selection label. Quiz's vector answer remains unchanged. Removed the tracer guide's unused transliteration field, both caption render paths and the obsolete caption style.

App/picker coverage now checks each content group and the three long-word examples for exactly one romanised name, no outside vector preview, no canvas caption, the correct catalog outline inside the canvas and a working chooser. The test failed before implementation with two copies of a rather than one, then passed after the change. All 884 tests in 44 suites passed. These dimensions/font-scale checks remain simulated interface tests, not native layout measurements.

Native: inspected ahiṃsā on iPhone 16e / iOS 26.1 in default and three-increase system text sizes, portrait and landscape. The guide, single outside name, chooser and drawing tools were complete and visible; enlarged landscape now has room for Choose word without scrolling. Restored the starting text size and portrait. No interactive browser, Android, tablet, dark-theme or screen-reader verification was performed for this final simplification; the previous Quiz/rotation evidence above still applies to the unchanged Quiz layout.

## Pen recovery cue with existing drawing

The user reported the prompt missing on Android with drawing still on the canvas. The original condition only showed it when erasing left the canvas empty. It therefore did not help a learner trying to draw in blank space while Eraser was selected.

The tracer now records whether a complete Eraser gesture removed anything. A completed gesture that misses existing ink shows Tap Pen to draw and retains Eraser selection and all drawing. A successful erase that leaves ink stays quiet, even when the gesture starts or finishes in blank space. Removing the last stroke and Clear with Eraser selected keep their existing cue behavior. Tapping Pen dismisses the cue. Cancelled gestures do not create the new miss cue. The ink owner reports empty/erased outcomes; the tracer owns the gesture decision.

The cue now occupies a reserved, text-scaled line within the shared tool layout instead of being absolutely positioned outside the Pen slot over the canvas. This removes a clipping hazard without shifting buttons when the cue appears. The existing Pen highlight remains.

Regression evidence: the Android App-interface test with two marks and an Eraser miss failed before the behavior fix because Tap Pen to draw was absent. It now passes for Practice and Quiz at compact portrait/landscape, font scales 1/2. It verifies unchanged drawing and tool selection, dismissal, quiet successful erasing with a blank tail, cancelled gestures and the last-stroke cue. A separate test failed on the original absolute positioning and now verifies cue containment and reserved height. These tests also pass in the iOS Jest project. Final suite: 900 tests in 44 suites passed; lint, typecheck and git diff --check passed.

Native evidence: iPhone 16e / iOS 26.1, Light appearance. Confirmed a miss with a visible ink mark still present shows the cue and selecting Pen dismisses it. Inspected the reserved cue line in word Practice at default portrait and enlarged portrait/landscape; guide and tools remained visible. Inspected enlarged Quiz Reveal and rotated a test ink mark to portrait, preserving answer, mark and operable controls. Restored starting text size, portrait and Pen and cleared only the test mark. Android phone/tablet and other ADR device checks remain unverified; Android Jest is simulated evidence, not device verification. No interactive browser check.

Verification: draw a mark, choose Eraser, then make a separate stroke in blank space. Tap Pen to draw should appear with the original drawing intact. Tap Pen to dismiss and draw normally. Erasing an actual stroke while other drawing remains should not trigger the hint; erasing the last stroke should.

User verified the final behavior and requested closure. Closed state independently confirmed on 2026-12-21: https://github.com/crimplene/alpha-app/issues/147 .
