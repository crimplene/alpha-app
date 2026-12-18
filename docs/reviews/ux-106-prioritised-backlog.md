# Prioritised UX review backlog

Published under [#106](https://github.com/crimplene/alpha-app/issues/106). Every child includes its architectural view and verification requirements. Priorities express impact and suggested sequencing, not approval of a particular redesign.

## P1 — Access, readability, native evidence and baseline study

- [#121](https://github.com/crimplene/alpha-app/issues/121) — Keep all activity modes readable at enlarged text in landscape (U1/RN-004).
- [#122](https://github.com/crimplene/alpha-app/issues/122) — Separate Quiz prompt and revealed answer at enlarged text (U2/RN-005).
- [#123](https://github.com/crimplene/alpha-app/issues/123) — Provide a single-pointer Previous action for Quiz history (RN-001/U7).
- [#124](https://github.com/crimplene/alpha-app/issues/124) — Include the revealed Quiz character in its accessible answer name (RN-002).
- [#125](https://github.com/crimplene/alpha-app/issues/125) — Improve secondary-text contrast through shared semantic colour roles (U3/RN-006).
- [#126](https://github.com/crimplene/alpha-app/issues/126) — Establish usable native targets for activity and drawing controls (U4/RN-003).
- [#127](https://github.com/crimplene/alpha-app/issues/127) — Add rendered native layout regressions for text scaling and Quiz Reveal (Coverage/native).
- [#128](https://github.com/crimplene/alpha-app/issues/128) — Complete native and assistive-technology verification for the UX review (Native matrix).
- [#107](https://github.com/crimplene/alpha-app/issues/107) — Pilot/baseline usability and learning-effectiveness study planning.

## P2 — Clarity, shared interaction design and Kana preparation

- [#129](https://github.com/crimplene/alpha-app/issues/129) — Design accessible stroke instructions and meaningful learning alternatives (U8).
- [#130](https://github.com/crimplene/alpha-app/issues/130) — Make app Appearance and optional Help reachable in every activity (U9).
- [#131](https://github.com/crimplene/alpha-app/issues/131) — Prototype a compact learning workspace with clear content context (U5/U11/layout).
- [#132](https://github.com/crimplene/alpha-app/issues/132) — Clarify Flashcard session totals, saved recognition and next practice (U10).
- [#133](https://github.com/crimplene/alpha-app/issues/133) — Give Pen and Eraser clear pressed feedback without changing tool semantics (Pressed feedback).
- [#140](https://github.com/crimplene/alpha-app/issues/140) — Review meaningful untested gesture and lifecycle behaviours (Coverage behaviour).
- [#141](https://github.com/crimplene/alpha-app/issues/141) — Design stable Flashcard progress identity and existing-data migration for Kana (Kana identity).
- [#142](https://github.com/crimplene/alpha-app/issues/142) — Make Quiz and Flashcard content pools explicit for small Kana groups (Kana pools).
- [#108](https://github.com/crimplene/alpha-app/issues/108) — Optional guidance, terminology, guide availability and legend.
- [#112](https://github.com/crimplene/alpha-app/issues/112) — Shared Devanagari/Kana architecture.

## P3 — Measured cleanup and compatibility decisions

- [#134](https://github.com/crimplene/alpha-app/issues/134) — Remove the unused CONJUNCT_SSA_BODY stroke constant (Cleanup constant).
- [#135](https://github.com/crimplene/alpha-app/issues/135) — Verify and remove the unreferenced splash artwork if obsolete (Cleanup asset).
- [#136](https://github.com/crimplene/alpha-app/issues/136) — Decide whether to retire legacy native-text guide and Flashcard fallbacks (Artwork contract).
- [#137](https://github.com/crimplene/alpha-app/issues/137) — Review retirement of scheduling re-exports from flashcardStats (Compatibility exports).
- [#138](https://github.com/crimplene/alpha-app/issues/138) — Move test-only jest-expo into development dependencies (Package hygiene).
- [#139](https://github.com/crimplene/alpha-app/issues/139) — Refresh shared-tracer documentation for the current all-vector catalog (ADR accuracy).
- [#114](https://github.com/crimplene/alpha-app/issues/114) — Separately delivered content modules; no measured performance fault asserted.

## Delivery approach

First address existing native access/readability defects; agree the proposed layout and establish beginner baseline alongside that work. Then implement selected UX changes in small shared-workspace slices. Remove confirmed dead code independently where low risk; do not retire supported interfaces/assets before their decisions. Kana progress/pool tasks depend on #112. Do not treat the whole P1 group as strictly serial or block a safe bug fix on full redesign.

The coverage baseline and native evidence remain in the #106 reports. Test percentages do not substitute for actual layout, assistive-technology or learner verification.
