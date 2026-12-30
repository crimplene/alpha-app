# Separate language, script and learning-set identity

Status: initial incremental decision for #112, 30 December 2026. The first metadata slice is implemented; later migrations below remain proposed. Builds on [ADR 0001](0001-share-the-tracer-across-writing-experiences.md).

## Context and decision

The current catalog groups Sanskrit Devanāgarī templates under Alphabet, Mātrā, Virāma, Saṃyuktākṣara and Words. Those picker sources are content categories, not separate scripts or languages. `hasLessons` currently makes group indexes into selection coordinates; neither those indexes nor display glyphs are durable learning identity.

Use language, script and learning set as separate concepts. The initial registry in `writingSystems.ts` describes only delivered Sanskrit/Devanāgarī content. Each current source explicitly belongs to `sanskrit-devanagari`; `resolveTemplateSelection` now returns that identity alongside its existing coordinates and original template. An unknown template still returns no selection. No parsing of ID prefixes or glyphs establishes membership. Script text direction is descriptive content metadata and does not control stroke direction or app layout. The icon is explicit text metadata, not a font-independent authored drawing or a new UI control.

Keep Character Template as the existing selectable full-form target with a globally unique stable ID, authored artwork and optional authored stroke sequence. Its `letter` and `transliteration` names remain compatibility fields in this slice. A written form can be a character, marked form, conjunct or word; a Unicode code point is not the general identity model. Do not introduce a separate form entity until reviewed alternate forms require it. Do not re-key current templates. New catalogs should namespace IDs by learning set; existing IDs are grandfathered, immutable identities.

Hiragana and Katakana will be separate Japanese learning sets with independent templates, outlines, stroke sequences, selection and progress. Optional correspondence links belong outside progress and eligibility; shared romanisation does not establish equivalent answers or learning. Register those sets only with reviewed content through #113/#157/#158. Shared experiences and tracer/workspace remain responsible for interaction and geometry. Separate screens or a universal shaping/composition engine are unnecessary for this slice.

## Next migration chunks

1. **Delivered:** additive identity metadata for current sources; unchanged IDs, coordinates, guide references, selection behavior and storage. Catalog-interface tests traverse every delivered template and verify resolution and membership; existing selection/catalog regressions remain applicable.
2. **Stable lessons and membership:** replace index identity with explicit lesson IDs and ordered template-ID membership, retaining an adapter for current picker coordinates/defaults/swipe wrapping. A template can belong to multiple lessons without copying its content or progress. Audit actual reviewed activity eligibility before publication enforcement; current artwork presence is not proof of review. Test repeated membership, moves, unknown references, duplicate IDs, defaults and order through catalog/selection interfaces.
3. **Explicit activity pools (#142):** carry selected learning set/lesson across activities, resolve each activity's eligible templates, prompts and answer choices from that selection, and return explicit unavailable states. Introduce reviewed prompt/answer identity and aliases where content needs them; neither romanisation nor glyph equality alone defines correctness. Retain existing Devanāgarī behavior until a deliberate activity-selection migration is covered. Follow the [operational minimum](../agents/lesson-operational-minimum.md): ordinary publication requires three distinct reviewed eligible items per advertised activity and three distinct Flashcard answers. Runtime 0/1/2/3+ pools must never borrow global content. Cover pool construction and publication at module level, and switching/unavailable/one-template Reveal–Retry–disabled Next through activity interfaces. Native input and switching checks supplement simulated tests.
4. **Progress migration (#141):** use stable template identity within language/learning set and activity, excluding lesson membership and display text from the key. Current letter-keyed Flashcard stats remain untouched until a versioned, lossless migration is implemented. Map only known legacy Alphabet letters to their existing IDs; retain unmapped records, preserve counts/dates/scheduling and original data, and never guess between ambiguous targets. Specify rollback/older-client handling before writing a new format. Test fixture migration, collisions across sets and variants, repeated migration, lesson moves, reload, failed storage and concurrent sessions through the progress/storage interfaces. Recognition is not writing mastery. This ADR does not make multiple-set progress safe yet.
5. **Reviewed first Kana slice:** agree group, romanisation/aliases, provenance/licensing and independent guide/stroke review, then deliver a thin path through existing picker, tracing, Quiz and Flashcards. Verify default-text drawing, Reveal, Retry, tools, safe areas and ink-preserving rotation on iOS/Android. #112 remains open until its design and migration scope is reviewed; metadata alone does not unblock shipping Kana.

## Future requirements checks

These are design pressures from the backlog, not claims of reviewed linguistic examples or approved implementations:

| Candidates | Keep explicit when reviewed content arrives |
| --- | --- |
| Hiragana/Katakana (#157/#158) | Independent inventories and progression; voiced marks, small forms, combinations, extended Katakana, long-vowel conventions, romanisation collisions and normalization/typographic variants. Never derive one catalog from its companion. |
| Pāli/Hindi in Devanāgarī (#164/#165) | Shared script/artwork may be reusable; language-specific prompts, curriculum and progress remain independent. Sanskrit progress is not inherited. |
| Arabic (#159) | Base-letter versus contextual/joined targets, joining exceptions, dots/vowel marks, ligatures, normalization and reviewed handwriting. RTL/bidirectional text, stroke directions and app layout are separate decisions. Full-form templates can precede a shaping policy. |
| Tamil/Grantha (#166/#167) | Reviewed full forms, vowel marks, conjunct/composition needs and language scope before choosing reuse. |
| Hangul (#168) | Pedagogical components versus composed block targets and their authored geometry; no generic component engine by inference. |
| Greek/Cyrillic (#169/#170) | Case, handwritten/typographic variants and language-specific prompt identity; positional/final forms where reviewed examples require them. |
| Other candidates (#171) | Horizontal/vertical writing, composition and form variants require concrete reviewed examples; text direction is not stroke order. |
| Conjuncts/word collections (#172/#173/#175) | Full-form content and stable IDs separate from collection membership; repeated words across quizzes retain progress. Expansion requires reviewed assets and eligibility audits, not duplicate padding. |

## Evidence and limits

This slice changes catalog metadata only, with no Expo/React Native API, rendering, control-placement or persistence changes. Native and browser execution are not claimed. Enlarged-text and screen-reader work remains deferred. Activity pool isolation, publication validation and progress migration remain explicitly unimplemented here; recording their covering tests does not claim those tests pass.

Initial slice validation: iOS/Android Jest presets passed 58 suites / 1,034 tests, including catalog/selection compatibility and the new identity checks. Expo lint, TypeScript (`tsc --noEmit`) and `git diff --check` passed. These are automated checks, not native-device or browser execution.
