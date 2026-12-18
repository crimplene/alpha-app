# Accepted workspace design and implementation plan

The user accepted the revised design direction and authorised recording the decision, reviewing its architecture, splitting delivery and including enlarged-text regressions/native verification. The standalone mockup is a visual reference, not production code or proof of native accessibility. Exact dimensions remain subject to implementation evidence. Vocabulary Word Quiz (#144) and Build a form (#143) remain exploratory.

## Design baseline

Use three predictable control groups: activity/content, Quiz actions near the prompt, and drawing tools with eligible Stroke order. Keep activity choices visible. Use icon plus word for Pen/Eraser/Clear. Move colour/thickness into app Settings; Pen only selects the tool and indicates current preferences. Use a larger vector context preview beside the name, with the chooser reflowing when needed; hide Quiz answers until Reveal. Landscape has a compact activity/content sidebar and writing workspace. Centre roughly square individual-character canvases; long words use available writing height rather than an artwork-shaped strip. Contain full artwork without stretching. No guides for words; Quiz remains alphabet-only.

## Architecture review

Reviewed App.tsx, src/app/_layout.tsx, src/WorkspaceLayout.tsx, src/WorkspaceContext.ts, DrawingSettings.tsx, TracerCanvas.tsx, WritingQuiz.tsx and the catalog. Existing seams support this work; no new routing framework, universal script engine or parallel workspace is justified.

| Owner | Planned responsibility | Preserve |
| --- | --- | --- |
| App shell / Expo Router | Visible activity navigation, global Settings, content selection context | Existing route transitions; mode changes start fresh attempts |
| WorkspaceLayout / WritingWorkspace | Available-space allocation, explicit orientation, three control regions, prompt and canvas allocation | Shared policy across writing experiences; safe areas and enlarged-text reflow |
| DrawingSettings / preference owner | Settings presentation and current-choice indicator through existing preference interface | Persistence ordering, error/retry behaviour, no duplicate state |
| WritingQuiz / writing-session rules | Alphabet prompt/history, Reveal/Retry/Next/Previous, eligible guide state | No answer leaks; no implicit word Quiz |
| Catalog / vector preview | Stable IDs, actual vector artwork and readable content context | Complex marks; no native-text fallback introduced for current vector content |
| TracerCanvas / tracerGeometry / gestures | Ink, erase/clear, guide fitting, resize transforms and tool actions | Completed-ink alignment, empty-canvas eraser cue, existing gesture behaviour |

Move StrokeOrderControl from the general controls column to the shared drawing region, without moving cue eligibility or preference persistence into presentation. Retain TracerCanvas's renderLayout seam for composing canvas/tools; extend the workspace interface only where state/action ownership requires it. Do not make each route calculate sizes independently.

Retire obsolete inline/docked ink-setting presentation paths and their layout policy when Settings replaces them. Remove resulting unused styles/props/imports and replace obsolete tests with behavioural coverage of the surviving interface. Keep content, session and ink responsibilities separate. Prototype HTML is not a production adapter; implement with the existing native design system.

## Delivery and dependency order

1. Consistent control groups: establish shared placement and visible navigation with direct drawing controls.
2. Settings: relocate ink preferences, retaining persistence and tool-only Pen behaviour.
3. Readable selected-content previews: vector context and answer privacy across transitions.
4. Canvas sizing: square characters and taller word writing space with preserved guide/ink transforms.

Each slice includes its own tests, native evidence and cleanup; validation is not deferred to the final slice. Published ticket references are below. Existing UX issues remain linked work, not automatically closed by this plan.

## Verification matrix

| Scenario | Automated interface coverage | Native evidence |
| --- | --- | --- |
| Default/enlarged text; portrait/landscape | Exercise actual navigation/workspace interfaces, controls, selected states and reflow inputs | Rendered bounds/screenshots: no clipping/overlap, targets operable in safe area, usable canvas |
| Practice with guide on/off | Eligible controls, preference action, unchanged attempt/ink | Alphabet, complex matra/conjunct and long-word views; words have no stroke toggle |
| Quiz before/after Reveal | Correct alphabet pool, hidden preview/answer, Reveal/Retry/Next/Previous transitions | Readable prompt/actions and complete revealed answer at both text sizes |
| Rotation after Quiz Reveal and multi-stroke ink | Preserve session state and aligned resize transforms; erase and continue drawing | Compare guide/ink alignment before/after rotation on actual devices |
| Settings in each activity | Open/close, preference changes, indicator, persistence/write order/error paths, Pen-only selection | Focus return, screen-reader labels, themes, enlarged text, safe-area reachability |
| Selected vector context and words | Stable selection IDs, correct artwork/names and no Quiz leakage | Complete matras/conjunct marks; devanāgarī, prāṇāyāma, pratyāhāra at readable size |

Use actual system text settings, not only CSS or mocked dimensions. Follow ADR 0001's iPhone/iPad/Android phone/tablet portrait/landscape coverage. Component presence does not establish rendered bounds. Coordinate #127 for the executable native layout regression mechanism and #128 for device/assistive-technology evidence. Record exact device, OS, font scale, orientation, content, result and evidence, with any untested cells explicit. Keep browser mockup, simulated tests, native automated checks and manual native checks distinct.

For every bug fix, run the regression on unfixed code to confirm failure for the reported reason, then on the fix. Validate through public module/experience interfaces rather than implementation-mirroring snapshots. Preserve meaningful geometry/gesture/persistence tests; add cases for newly exposed behaviour. Lint/typecheck must have no warnings. Test code coverage percentages are supporting evidence, not proof of native layout or learning effectiveness.

## Published implementation tasks

- [#145: Implement consistent workspace control groups](https://github.com/crimplene/alpha-app/issues/145)
- [#146: Move pen colour and thickness into app Settings](https://github.com/crimplene/alpha-app/issues/146)
- [#147: Add readable vector selected-content previews](https://github.com/crimplene/alpha-app/issues/147)
- [#148: Size writing canvases for characters and long words](https://github.com/crimplene/alpha-app/issues/148)

All four are sub-issues of #131 with native blocking dependencies in the listed sequence. #145 is the first startable implementation slice; subsequent slices wait for the preceding task.
