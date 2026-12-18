# Colour scheme review

Scope: current native source colours in themeStyles.ts, App.tsx, FlashcardsScreen.tsx, CharacterPicker.tsx, drawingPreferences.ts, TracerCanvas.tsx and StrokeOrderGuide.tsx, compared with the revised HTML mockup. Source-colour calculations are recorded in ux-colour-contrast-review.json. No production palette or accepted mockup was changed. No native lighting, colour-vision simulation, increased-contrast setting or learner study was performed in this review.

## Recommendation

Retain the cream/forest identity, refine the page toward a less yellow warm paper, strengthen foreground hierarchy and selected states, and use amber/copper only for stroke-start emphasis. This is a design recommendation, not an empirical claim that a hue improves learning. Modern platform guidance favours semantic foreground/background roles, restrained emphasis and adaptive light/dark/increased-contrast variants, not a universally fashionable hue.

Suggested direction: Paper + Forest. Alternatives worth comparing only if the brand direction changes: warm neutral + deep teal (slightly cooler), or neutral white + ink blue (more conventional utility appearance). All can be accessible; accessibility depends on roles, contrast and state cues rather than the hue family. Do not assign palettes to writing systems or assume cultural associations.

## Measured findings

| Source pairing | Contrast | Assessment |
| --- | --- | --- |
| App inactive activity label #7E877F on #ECEDE8 | 3.15:1 | Below 4.5:1 for the current small enabled label; inactive tab is not a disabled control |
| App Flashcard stats #858B84 on #FFFEFC | 3.46:1 | Below 4.5:1 for small text |
| App progress #858B84 on #F4EFE4 | 3.04:1 | Below 4.5:1 for small text |
| Mockup secondary text #526457 on cream | 5.52:1 | Stronger text hierarchy without faint labels |
| Mockup secondary dark text on page | 9.34:1 | Good static text contrast |
| Mockup selected Pen fill vs canvas, light/dark | 1.26 / 1.57:1 | Weak state cue when fill is the sole visible selected indicator; add check/outline/underline with contrast |
| App tracing outline at 38% opacity, light/dark | 1.56 / 2.30:1 | Low visibility; investigate as essential instructional graphic, not dismiss as decorative |
| Mockup tracing outline at 20% opacity, light | 1.37:1 | Even fainter; unsuitable as default evidence of accessible guide visibility |
| App Gold ink on light canvas | Just below 3:1 before rounding | Borderline; increase contrast, especially Fine strokes |
| Stroke-start dot vs canvas, light/dark | 6.44 / 9.28:1 | Keep the contrasting start-dot treatment; test it over actual guide/ink overlaps too |

4.5:1 is the baseline for normal text; 3:1 for qualifying large text. Meaningful graphical/control-state information should reach 3:1 against adjacent colours. Do not impose a blanket 3:1 requirement on every decorative separator or button background: visible text can identify a button without a boundary. Do not claim a rounded 3.00 ratio passes when its unrounded value is below 3. Disabled-control exemptions do not apply to enabled unselected activity tabs. Apply WCAG contrast as a native design benchmark, not a declaration of whole-app WCAG compliance.

## Proposed semantic palette

| Role | Light | Dark |
| --- | --- | --- |
| Page | #F7F6F2 | #141B17 |
| Canvas/surface | #FFFEFC | #202A23 |
| Main text | #202D26 | #EDF3ED |
| Secondary text | #526457 | #BBCABE |
| Primary action | #245C46 | #A6D6B4 |
| On primary | #FFFFFF | #102C1B |
| Selected container | #DCEBDD | #294333 |
| Selected foreground | #163F2E | #D2EEDA |
| Meaningful outline | #708274 | #829689 |
| Stroke start | #A33D16 | #FFBF69 |

Measured proposed pairings: main text/page 13.26:1 light, 15.55:1 dark; secondary/page 5.85:1 light; secondary/dark surface 8.68:1; primary button text 7.79:1 light, 9.23:1 dark; outline/surface 4.06:1 light, 4.71:1 dark. These are candidate sRGB values, not approved production tokens. Recheck all actual adjacencies/states, particularly translucent layers and guide/ink overlap.

Use green for selected/primary emphasis sparingly. Retain visible labels and a check or clear selected marker on Pen/Eraser and activity tabs; do not rely on pale green fills. Status feedback needs words/icons in addition to red/green. Clear stays a plainly labelled action, not a permanently alarming red primary button. Stroke order keeps numbered paths/arrows and a start marker, not a colour-only instruction. Drawing ink is user content with separate light/dark variants; it must not inherit unrelated semantic success/action colours.

Keep canvas neutral and predictable for handwriting. Increase the guide contrast independently from ink, then verify that learner strokes remain distinguishable over the guide for every selectable ink colour/width. A single opacity change cannot prove this: measure composites and inspect overlapping strokes. A guide-visibility option may be explored, but should not excuse an unreadable default.

## Architecture and verification

Evolve the existing themeStyles entry point into purpose-named roles rather than adding a second theme system. Its current exact-hex replacement dictionaries are fragile: a new light literal may silently retain inappropriate dark-mode colour. Keep brand, content ink, guide, stroke cue and feedback roles separate; native increased-contrast variants need an explicit policy. Preserve saved ink identities/preferences while updating display variants.

Coordinate existing #125 (semantic colour roles/text contrast), #133 (tool feedback), #127/#128 (native evidence) and implementation #145–#148. This review creates no new issues or production changes by itself. Add tests of resolved theme/state combinations through the shared interface, including transparency composition and unrounded thresholds; bug fixes require red/green regressions. Test light/dark/increased contrast, enlarged text, selected/pressed/disabled states, colour-vision/grayscale interpretation, Fine ink, guides on/off and real overlap. Record outdoor/indoor native phone/tablet checks separately from numerical calculations and browser mockups. Do not cap user text scaling or use global opacity to dim all secondary content.

## Expert references

- [W3C text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html): 4.5:1 normal text and 3:1 qualifying large text.
- [W3C non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html): essential graphic/control-state contrast, adjacencies and boundary exceptions.
- [W3C use of colour](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html): additional visual information beyond colour alone.
- [Apple HIG Colour](https://developer.apple.com/design/human-interface-guidelines/color): semantic roles, restrained colour emphasis, light/dark/increased contrast, lighting/device checks. Read its linked Markdown version during review.
- [Material 3 colour roles](https://m3.material.io/styles/color/the-color-system/): foreground/background role pairing and tonal emphasis. Search-index guidance was available; the detailed roles page required JavaScript, so no specific token values or platform APIs were inferred from it.

## Backlog priorities recorded

| Priority | Task | Reason |
| --- | --- | --- |
| P1 | #125 — secondary-text contrast / semantic roles (existing, updated) | Enabled labels must be readable across the app |
| P1 | #149 — tracing-guide visibility | Core instructional artwork is faint in both themes; resolve guide/ink trade-off before implementation |
| P1 | #128 — native verification (existing, extended) | Required evidence for light/dark/increased contrast, real overlap and device conditions |
| P2 | #145 / #133 — selected and pressed tool feedback (existing, updated) | Add a clear selected indicator to the proposed toolbar; pale-fill finding is a mockup issue, not a newly verified production failure |
| P2 | #150 — light-theme Gold ink | Borderline contrast affects one optional ink, especially Fine strokes |
| P3 | #151 — Paper and Forest palette refinement | Visual polish follows semantic contrast fixes; candidate values still need visual approval |

New tasks are children of #106. #151 is blocked by #125. Recommended colour-work order: #125, clarify/implement #149, #150 and control-state work with #145/#133, then #151 after visual review. Native verification is part of each implementation slice and coordinated in #128, not deferred until all polish is complete. No palette implementation or new native accessibility pass is claimed by this backlog update.
