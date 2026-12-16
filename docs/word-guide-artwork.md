# Regenerating Word guides

On macOS, install the Xcode command-line tools and HarfBuzz so `swift` and `hb-shape` are on your PATH. Install the project's npm dependencies. The checked-in guides were reproduced with HarfBuzz 14.4.0 and Apple Swift 6.2.1.

Add or edit a Devanāgarī word in `WORD_GROUPS`, then regenerate the artwork. [characterCatalog.ts](../characterCatalog.ts)

```sh
npm run generate:word-guides
```

The generator reads the word literals in lesson order, downloads the pinned Noto Sans Devanagari font, and verifies its SHA-256 checksum. It shapes each whole word left to right with HarfBuzz's OpenType shaper, the Devanāgarī script, the undetermined language tag, and the font's default variation coordinates. Swift extracts the positioned glyph paths and normalizes their bounds to the tracer's 100-unit viewBox height.

Commit the catalog change and the generated `WORD_GUIDES` diff together. Add or update the catalog entry's `WORD_GUIDES` lookup to use the word's literal spelling. The font license is in [assets/licenses](../assets/licenses/Noto-Sans-Devanagari-OFL.txt).

```sh
npm run generate:word-guides -- --check
npm test
```

The check command compares the generated artwork byte for byte. The native Practice tests select each Word guide through the picker and check the outline and viewBox bounds in portrait and landscape. For offline generation or verification, pass `--font /path/to/NotoSansDevanagari.ttf` after `--`. The supplied font must match the same checksum.

The same generator shapes the complete consonant and vowel sign for each Mātrā entry in `MATRA_GROUPS`. Pass `--matras` to regenerate or verify the `MATRA_GUIDES` block.

```sh
npm run generate:word-guides -- --matras
npm run generate:word-guides -- --matras --check
```

Pass `--conjuncts` to shape the full Saṃyuktākṣara forms from `SAMYUKTAKSHARA_GROUPS` and update or verify `CONJUNCT_GUIDES`.

```sh
npm run generate:word-guides -- --conjuncts
npm run generate:word-guides -- --conjuncts --check
```
