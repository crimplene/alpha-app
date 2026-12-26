# Issue 149: guide and learner ink visibility

Review date: 2026-12-26. Status: option C implemented and verified by the user; completion requested on 2026-12-26. Option B retained as the fallback (2026-12-26).

## Recommendation

The accepted approach is a stronger filled guide with a narrow canvas-coloured separation around learner ink (option C in the [comparison](mockups/issue-149-guide-comparison.svg)). Keep existing numbered paths, arrows and contrasting start dots. Do not introduce another setting for this first trial.

Increasing opacity alone improves the guide but makes coloured learner ink harder to distinguish at crossings. A thin separation restores the ink’s immediate canvas background while retaining a readable guide elsewhere. It is a candidate for native evaluation, not an accessibility certification.

## Measured trade-off

Calculations use sRGB relative luminance after alpha compositing, with unrounded results in [the measurement data](issue-149-options-contrast.json). Colours are the current theme guide/canvas and the five ink colours after #150. Printed ratios below are rounded for reporting, not pass/fail decisions.

| Treatment | Light guide/canvas | Dark guide/canvas |
| --- | --- | --- |
| Current 38% fill | 1.56:1 | 2.31:1 |
| Stronger fill, candidate target | 3.20:1 | 3.20:1 |

The target requires approximately 87.4% opacity in light mode and 53.1% in dark mode with existing guide hues. Against this stronger fill, light-mode Blue, Red, Green and Gold fall to 1.31–1.56:1. With a canvas-coloured separation, all five ink colours have at least 4.20:1 against their immediate flat background in light mode and 5.89:1 in dark mode. These flat-colour results do not establish visibility for thin antialiased strokes; native rendering remains decisive.

W3C identifies 3:1 as the relevant baseline for essential graphical objects and warns that thin antialiased lines may appear fainter than their specified colour: [non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html). Distinction should also use a visible boundary rather than hue alone: [use of colour](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html).

## Options reviewed

- A: retain current fill. Guide remains too faint.
- B: stronger fill alone. Guide improves, but coloured learner ink blends into it.
- C: stronger fill plus canvas-coloured ink separation. Recommended for a small native trial.
- Rejected during browser inspection: stroking the existing glyph contour. Some catalog paths contain overlapping pieces; stroking their boundaries exposes unwanted internal seams. Asset union/rebuilding is outside this proposal. Edge ratios retained in the JSON describe that rejected option only.

## Architectural boundary

Keep guide fill/opacity and ink separation colour/width as semantic theme/rendering roles. The tracer continues to own fitting, transforms and geometry; the shared workspace continues to own space allocation and control placement. Use the actual canvas colour, including dark mode.

Render guide and existing stroke cues, then every learner-ink separation underlay, then every coloured learner stroke. Drawing all underlays before all coloured strokes prevents a later underlay from erasing earlier ink at crossings. Reuse the same geometry, caps and joins for dots, completed strokes and active strokes. The separation is rendering only: preserve stored ink identities, mark points, selected width, eraser hit-testing, attempts and rotation behavior. Avoid duplicate ink state and avoid unrelated artwork changes.

## Implementation and verification slice

Start with Alphabet a, Matra kḹ, a conjunct such as kṣa and a long Word template. Exercise all five inks at Fine, Medium and Bold in both themes, with stroke order on/off wherever available. Do not extend stroke-order guides to Words.

Before a production fix, add a regression through the tracer’s rendering interface, demonstrate it fails on existing code for the visibility/rendering contract, then demonstrate it passes with the fix. Cover theme-specific guide contrast, all ink identities and widths, active/completed paths and dots, underlay ordering at crossings, erasing and unchanged saved geometry. Numeric assertions cannot replace device inspection.

Native checks must include Android and iPhone, dense matras/conjuncts and long words, Fine antialiasing, halo width, counters, ink crossings, erase/clear, theme changes, rotation and rendering cost with long drawings. Check compact portrait/landscape and enlarged text if implementation changes layout. Keep screen-reader work deferred under the project decision.

## Original review evidence (before implementation)

- Source calculations: both themes and every selectable ink; data linked above.
- Browser inspection: Chrome rendered the self-contained SVG comparison using actual Alphabet a catalog artwork and synthetic Fine strokes; revised C has no stroked-contour seams. Stroke cues are omitted from this diagram to isolate the fill/ink interaction.
- Simulated native tests: none added or run for this documentation-only review.
- Native app verification: none for this proposal. The diagram does not prove native usability, performance or conformance.

The user confirmed verification and requested completion on 2026-12-26. See [implementation evidence](issue-149-implementation.md).

## Accepted decision and fallback

On 2026-12-26 the user selected C and requested B as plan B if C is unacceptable. C uses the stronger guide and a narrow canvas-coloured boundary around learner ink. B keeps that stronger fill and removes the boundary; it is not an automatic switch or an additional user setting. If native evaluation finds the boundary distracting or harmful to dense forms, trial B explicitly and reassess ink/guide overlap before accepting it. Do not silently revert to the original faint guide.
