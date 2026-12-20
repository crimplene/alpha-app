Desktop reconnect restored Simulator automation; GitHub access also works.

Native iPhone 16e / iOS 26.1 checks completed for Guided Tracing and Quiz in portrait/landscape at starting text size and three Preferred Text Size increases. Rotation after Quiz Reveal preserved the revealed state and alignment of two completed ink marks. Preferences were restored afterwards.

The native pass exposed a squeezed landscape Stroke order label. Fixed label-width/shrink handling, text-scale-aware tool stacking and full-width sidebar activity/content controls. The new regression cases failed before the fix and passed afterwards on both native test projects.

Validation: 814 tests / 38 suites pass; lint and typecheck pass without warnings. No browser verification. Android, tablets, physical devices and assistive technology checks remain outstanding; #145 remains open for the remaining acceptance matrix. Details: docs/reviews/issue-145-implementation.md.
