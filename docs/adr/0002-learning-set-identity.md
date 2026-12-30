# Separate language, script and learning-set identity

Status: initial incremental decision for #112, 30 December 2026. The metadata, stable-lesson membership and explicit activity-pool slices are implemented; progress migration and reviewed Kana delivery remain future work. Builds on [ADR 0001](0001-share-the-tracer-across-writing-experiences.md).

## Context and decision

The current catalog groups Sanskrit Devanāgarī templates under Alphabet, Mātrā, Virāma, Saṃyuktākṣara and Words. Those picker sources are content categories, not separate scripts or languages. `hasLessons` currently makes group indexes into selection coordinates; neither those indexes nor display glyphs are durable learning identity.

Use language, script and learning set as separate concepts. The initial registry in `writingSystems.ts` describes only delivered Sanskrit/Devanāgarī content. Each current source explicitly belongs to `sanskrit-devanagari`; `resolveTemplateSelection` now returns that identity alongside its existing coordinates and original template. An unknown template still returns no selection. No parsing of ID prefixes or glyphs establishes membership. Script text direction is descriptive content metadata and does not control stroke direction or app layout. The icon is explicit text metadata, not a font-independent authored drawing or a new UI control.

Keep Character Template as the existing selectable full-form target with a globally unique stable ID, authored artwork and optional authored stroke sequence. Its `letter` and `transliteration` names remain compatibility fields in this slice. A written form can be a character, marked form, conjunct or word; a Unicode code point is not the general identity model. Do not introduce a separate form entity until reviewed alternate forms require it. Do not re-key current templates. New catalogs should namespace IDs by learning set; existing IDs are grandfathered, immutable identities.

Hiragana and Katakana will be separate Japanese learning sets with independent templates, outlines, stroke sequences, selection and progress. Optional correspondence links belong outside progress and eligibility; shared romanisation does not establish equivalent answers or learning. Register those sets only with reviewed content through #113/#157/#158. Shared experiences and tracer/workspace remain responsible for interaction and geometry. Separate screens or a universal shaping/composition engine are unnecessary for this slice.

## Next migration chunks

1. **Delivered:** additive identity metadata for current sources; unchanged IDs, coordinates, guide references, selection behavior and storage. Catalog-interface tests traverse every delivered template and verify resolution and membership; existing selection/catalog regressions remain applicable.
2. **Delivered — stable lessons and membership:** explicit immutable group IDs and ordered template-ID membership now resolve against one template registry via `createLessonCatalog`. Current authored content remains grouped in the source file; runtime groups resolve references to canonical templates. Numeric picker coordinates/defaults/swipe wrapping remain a compatibility adapter. Only sources with `hasLessons` expose their group ID as `lessonId`; Alphabet/Mātrā/Virāma headings remain display groups, not newly advertised lessons. A template can belong to multiple lessons without copying its content or progress. Audit actual reviewed activity eligibility before publication enforcement; current artwork presence is not proof of review. Test repeated membership, moves, unknown references, duplicate IDs, defaults and order through catalog/selection interfaces.
3. **Implemented — explicit activity pools (#142):** carry selected learning set/lesson across activities, resolve each activity's eligible templates, prompts and answer choices from that selection, and return explicit unavailable states. Introduce reviewed prompt/answer identity and aliases where content needs them; neither romanisation nor glyph equality alone defines correctness. Retain existing Devanāgarī behavior until a deliberate activity-selection migration is covered. Follow the [operational minimum](../agents/lesson-operational-minimum.md): ordinary publication requires three distinct reviewed eligible items per advertised activity and three distinct Flashcard answers. Runtime 0/1/2/3+ pools must never borrow global content. Cover pool construction and publication at module level, and switching/unavailable/one-template Reveal–Retry–disabled Next through activity interfaces. Native input and switching checks supplement simulated tests.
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

This slice changes catalog metadata only, with no Expo/React Native API, rendering, control-placement or persistence changes. Native and browser execution are not claimed. Enlarged-text and screen-reader work remains deferred. At the initial metadata checkpoint, activity pool isolation, publication validation and progress migration were unimplemented; later slice updates below record the subsequent implementation and its limits.

Initial slice validation: iOS/Android Jest presets passed 58 suites / 1,034 tests, including catalog/selection compatibility and the new identity checks. Expo lint, TypeScript (`tsc --noEmit`) and `git diff --check` passed. These are automated checks, not native-device or browser execution.


## Stable membership slice — 30 December 2026

`lessonCatalog.ts` validates unique nonempty template/group IDs, unknown references and duplicate membership within a group at construction. Membership in multiple groups is permitted and returns the same template object. Empty groups are valid infrastructure states, not permission to publish incomplete lessons. Lesson records and their copied membership arrays are frozen; template content remains separately owned.

Current group IDs are explicit authored constants. In particular, `words:group-1` through `words:group-4` are permanent identifiers, not values to recompute or renumber when titles, content or ordering change. Source order and existing group/template order are preserved. Stable IDs are not inferred from titles or current indexes.

`getActiveCharacterGroups` and `getDefaultTemplateId` accept a stable lesson ID as well as the legacy numeric coordinate. Unknown lesson IDs return an empty selection; they never substitute global content. Non-lesson sources continue to use numeric selection. `resolveTemplateSelection(id, lessonId?)` and `getAdjacentTemplateId(id, direction, lessonId?)` can constrain resolution to a membership. Without an explicit membership they preserve the legacy first-match policy; future selected-lesson state must carry its lesson ID when templates are repeated. `getCharacterTemplate` reads canonical content independently of lesson placement. No current content is repeated or moved by this migration.

The new catalog tests replace the old test that mutated exported picker groups as if they owned template content. Equivalent content-revision/move coverage now constructs catalog versions through the authoring interface, including repeated membership, reordered/renamed lessons, preserved template identity, empty/unknown membership and invalid references. Delivered-catalog tests check defaults and wrapping through both stable and legacy numeric selection. Saved progress behavior is unchanged; repeated membership preserving actual stored records remains part of #141's required migration coverage, not a claim established by these catalog tests.

No Expo/React Native API or rendered layout was changed. Native and browser execution are not claimed for this slice; actual-device drawing/rotation remains required when future UI or selected-pool changes are delivered.

Stable-membership validation: iOS/Android Jest presets passed 60 suites / 1,042 tests; Expo lint, TypeScript and whitespace checks passed. Additional Web Jest execution passed 6 suites / 43 tests and failed 2 suites / 9 tests because native `.test.ts` suites are included by the existing Web configuration and `structuredClone` is unavailable there. Tracked separately as [#176](https://github.com/crimplene/alpha-app/issues/176), with reproduction, workaround and covering-test requirements. This is runner evidence, not browser execution. The full default test command is not claimed green.

## Explicit activity selection — #142

The user authorised #142 implementation on 30 December 2026. Activity support now resolves separately from the selected learning set/source/stable lesson. Initial direct entry keeps the existing Alphabet scope; explicitly choosing other content no longer silently substitutes Alphabet questions. Only existing Alphabet Quiz/Flashcards are enabled; other catalogs retain their existing tracing support. Adding further activities requires reviewed prompts/answers and assets.

The picker now carries explicit lesson membership with template identity. Quiz and Flashcard rules receive eligible selected pools. Flashcard sessions retain pool ownership through review, timer/foreground refresh, feedback and mixed practice; their letter-keyed saved format is unchanged. Distinct same-answer forms remain separate items and options are deduplicated by visible answer. Same-glyph recognition targets and ambiguous writing prompts require disambiguation before eligibility. NFC/trim comparison establishes basic display uniqueness, not linguistic equivalence.

The reviewed lesson publication validator and 0/1/2/3+ runtime handling are implemented. The catalog's existing supported pools were audited without inventing a retrospective content-review attestation. There is no authoring/publishing UI to gate; future reviewed lesson publication must call the validator. #141's versioned multi-set progress migration remains separate and required before new colliding sets can ship. See [the #142 report](../reviews/issue-142-implementation.md) for decisions, regression interfaces, legacy-support audit and execution evidence.

## Recognition migration design/planner — #141

The next shared-model slice implements stable recognition identity and a pure lossless migration preview, with a fixed historical Alphabet alias table, versioned reload validation and changed-legacy snapshot detection. [ADR 0003](0003-recognition-progress-migration.md) specifies rollback limits, activation ordering, recovery decisions and the covering integration/native tests. No live storage format or coordinator was changed; #141 remains open for activation and actual-device persistence verification. See [the design/planner report](../reviews/issue-141-design-and-planner.md) for executed evidence.
