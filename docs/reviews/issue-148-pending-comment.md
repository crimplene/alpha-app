Implemented #148 for user verification.

- Shared WritingWorkspace measures the space left after prompt/tools. Character templates get a centred square; words retain all available height and width. Existing tracerGeometry contains full vector artwork without distortion.
- Writing-session state exposes character/word canvas needs explicitly. Quiz uses the same character allocation before/after Reveal; guide/ink transforms remain with the tracer. No route-specific fitting or new dependency.
- New App-level coverage selects Alphabet, complex Mātrā, Virāma, conjuncts and three long catalog words at compact portrait/landscape, enlarged text and wide dimensions. Integration cases draw two line strokes, Reveal, rotate the allocated canvas, check alignment, erase and continue drawing.

868 tests / 42 suites pass; lint and typecheck clean. iPhone 16e / iOS 26.1 native review covers square Quiz/character canvases, tall complete word artwork, default/enlarged text and both orientations, rotation with completed ink and erasing after resize. Complex kḹ/kṣa and devanāgarī/prāṇāyāma/pratyāhāra inspected. Continuous further-line input through automation was inconsistent; automated coverage verifies that path. Android/tablets/physical devices, dark-theme layout and assistive technology remain unverified. No interactive browser check.

Details and user steps: docs/reviews/issue-148-implementation.md. Keeping #148 open for sign-off. #147 selected-content previews remain separate, per the user's explicit choice to work on #148 now.
