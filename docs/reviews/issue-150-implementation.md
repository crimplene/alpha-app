# #150 — stronger light-theme Gold ink

Implemented 2026-12-23; awaiting device/user verification.

Gold retains its persisted identity `#C18A35`. The existing getThemeInkColor interface now maps that identity to `#96651F` in Light appearance; Dark remains `#F0BD65`. Settings swatches and existing/new canvas marks use the same mapping. No preference migration, second palette store, dependency, guide colour/opacity, stroke-cue, geometry or screen-reader change was introduced. Unknown/custom colours still pass through.

## Contrast evidence

[Unrounded source-colour results](issue-150-contrast.json) use sRGB luminance and the actual 38% guide composited over the actual canvas, without rounding RGB components or ratios. The [W3C non-text contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) supplies the 3:1 design baseline; this is not a whole-app conformance claim or a blanket application of the normal-text threshold to drawing.

| Ink / appearance | Canvas | Composited outline |
| --- | ---: | ---: |
| Previous Gold / Light | 2.9959026764 | below 3 |
| Revised Gold / Light | 4.9866108435 | 3.1879923703 |
| Gold / Dark (unchanged) | 8.7542777707 | 3.7946589545 |
| Blue / Light (unchanged) | 4.6743171671 | 2.9883397627 |
| Green / Light (unchanged) | 4.3715787414 | 2.7947959267 |
| Blue / Dark (unchanged) | 6.2886014782 | 2.7258785402 |
| Green / Dark (unchanged) | 7.8003719364 | 3.3811756940 |

Blue/Green outline intersections remain part of #149's existing guide/ink trade-off; they were measured and visually sampled, not silently recoloured in this Gold fix. Numerical outline comparisons do not cover every stroke-cue/ink intersection or anti-aliased edge. Fine strokes and different displays/lighting still need visual assessment. Re-evaluate these comparisons if #149 changes the guide.

## Regression and integration evidence

The theme-interface regression was run before the fix and failed for the reported reason: expected at least 3, received 2.9959026764117445. It passes after the mapping change and checks Gold against the composited outline, unchanged Dark Gold and custom-colour passthrough.

AppSettings tests select actual Gold/Fine through Settings in Guided Tracing and Quiz, draw a continuous path, reveal the Quiz guide, switch Light → Dark → Light and check resolved swatches/ink, unchanged path/width and retained Reveal state. They verify the stored identity stays #C18A35, Fine stays width 2, and both reload correctly. Existing preference, ink, gesture and layout tests remain passing.

Final suite: 909 tests in 44 suites across iOS/Android/Web Jest projects pass. Lint, typecheck and git diff --check pass. Jest renderer and supplied events are automated interface evidence, not native Fine-stroke visual verification. No interactive browser check was performed.

## Native inspection and limits

Inspected iPhone 16e Simulator / iOS 26.1, starting text size and portrait. Gold's darker Light swatch and marks were visible against the canvas and the actual a / अ outline, with stroke cues shown/hidden. Gold, Blue and Green dots placed on that outline remained visible when switching to Dark; Gold retained its existing bright Dark display. Restored Light, Green/Bold, Stroke order on, and cleared only the test marks.

Fine verification is incomplete: native slider setValue, track clicks, keyboard arrows and drag did not change its reported Bold value; drawing drag produced dots rather than a continuous stroke. These outcomes are automation limits, not proof of a native product bug. The native observations therefore concern Bold dots and swatches, not Fine lines. Android, physical iPhone, tablets, increased-contrast/colour-vision settings and variable-lighting checks remain unverified. No screen-reader work was performed; it remains deferred.

## Verify on device

1. Settings → Light appearance → Gold ink → Fine. In Practice, select a guide and draw lines across blank canvas and the outline, with Stroke order on and off. Gold should remain distinct and retain an ochre/gold identity.
2. Repeat in Quiz, drawing before Reveal and then revealing. Switch Dark and back to Light: drawing and width should remain intact, with the established bright Gold in Dark appearance.
3. Restart the app and confirm Gold/Fine selections persist. Compare Blue and Green overlaps as observations for #149; do not assume this change fixes their existing guide trade-off.

Keep #150 open pending user verification.
