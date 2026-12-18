# Native UX and engineering review — #106

Date: 18 December 2026. Code reviewed: `6e0f588` (includes #103 and #104). [Tracking issue](https://github.com/crimplene/alpha-app/issues/106); [product backlog](https://github.com/crimplene/alpha-app/issues/105).

Status: initial evidence-backed review delivered. Native Android/iPad, compact-phone coverage, assistive-technology operation and beginner studies remain outstanding. This report is not device or learning-effectiveness sign-off. No product redesign or cleanup has been implemented.

The shared drawing experience is a useful foundation. The most immediate problems are enlarged-text layout, light-theme readability, and the lack of a clear beginner route from choosing content to practice and review. Address those before adding another writing system. Keep the shared tracer, the vector artwork and the pure Flashcard rules; evolve their content and presentation interfaces incrementally for Kana.

A later [skill-informed follow-up](ux-106-skill-review.md) adds the design-system inventory, structured native accessibility findings and a [pilot-ready usability-study plan](ux-106-usability-study-plan.md).

## Evidence and limits

| Evidence | Work performed | Limits |
| --- | --- | --- |
| Code inspection | Practice, picker, drawing/erasing, stroke guides, Quiz, Flashcards, settings, navigation, content identity and persistence | Predicts risks; does not establish learner comprehension or native rendering on every device. |
| Native iOS simulator | Current workspace loaded through Expo at `exp://127.0.0.1:8081`; Metro confirmed a fresh iOS bundle. iPhone 16e, iOS 26.1. Template/source selection, drawing, eraser plus Clear, Pen cue, Quiz Reveal and rotation, dark-theme Flashcards, settings, and enlarged-text Practice/Quiz inspected | A simulator with mouse input is not physical-device touch, performance, handwriting or a VoiceOver test. Existing Flashcard answers were not changed. |
| Enlarged native text | Increased Simulator Preferred Text Size five steps relative to its starting setting, then restored by five decreases | Exact OS category/font scale was not captured. Screenshots establish the observed failures, not a claim about every accessibility size. |
| Automated checks | Full configured Jest suite; additional isolated iOS and Android preset runs; lint; normal TypeScript check | Presets do not boot iOS or Android. SVG and safe-area rendering are mocked in the app suite. |
| Simulated dimensions | Existing tests exercise supplied phone/tablet dimensions, font scales and layout events, including rotation after Reveal | They assert structure, geometry and state, not actual native frame placement or readable pixels. |
| Browser checks | None | Web is excluded from this UX review. The existing web regression suite remains part of the repository checks. |
| Native Android/iPad and compact phones | Not yet performed | No Android tooling was found on PATH. The native pass used the available booted iPhone, not an iPad or a compact phone. |
| Accessibility operation | Native accessibility tree inspected; roles, labels and states checked in code | VoiceOver, TalkBack, Switch Control/Access, external keyboard and actual reduced-motion behaviour remain to test. |
| Learning effectiveness | Goals, tasks and study protocol below | No beginner participants or delayed retention study. No learning benefit is claimed. |

Theme was restored to light and text size and device orientation to their starting state. Practice was left on the sampled conjunct. The floating blue gear in screenshots belongs to Expo Go, not the product; it is excluded from UX findings.

Evidence: [default Practice](ux-106-evidence/practice-default-portrait.png), [enlarged Quiz portrait](ux-106-evidence/quiz-large-text-portrait.png), [enlarged Quiz landscape](ux-106-evidence/quiz-large-text-landscape.png), [Practice accessibility tree](ux-106-evidence/practice-accessibility-tree.txt).

## Prioritised findings

Priority reflects learner impact and confidence, not an approved implementation order. “Observed” means this review's native pass; “code-confirmed” means a concrete implementation fact; “hypothesis” requires validation.

| ID | Priority / evidence | Finding and learner impact | Proposed outcome |
| --- | --- | --- | --- |
| U1 | High; observed | At enlarged text in landscape the mode selector clips the Flashcards label. The selector is a single row inside a narrow sidebar that scrolls vertically, so vertical scrolling cannot recover the clipped right-hand content. | Make every mode fully readable and operable at enlarged text. Let the shared workspace choose a wrapping/stacked or alternative navigation presentation. |
| U2 | High; observed | After Quiz Reveal, enlarged romanised prompt and Devanagari answer overlap in portrait. Two forms that should support comparison become visually entangled. | Give prompt, answer and actions independent layout space and reliable script metrics. Avoid using reduced text scaling as the solution. |
| U3 | Medium; calculated and code-confirmed | Several active light-theme labels have low contrast: inactive mode/source text `#7E877F` on `#E9ECE6` ≈3.11:1; transliteration `#858B84` on `#FFFEFC` ≈3.46:1; component text `#929790` on `#FFFEFC` ≈2.95:1. Small beginner-critical cues become difficult to read. | Establish semantic text/surface colours and check every state in both themes; improve text contrast without darkening the entire tracing guide. |
| U4 | Medium; code-confirmed | Mode buttons have 34-unit minimum height, template controls fixed 40/36, Quiz buttons minimum 38 and tool buttons minimum 42. No `hitSlop` is provided for these controls. Some controls are smaller than platform comfort recommendations. | Establish effective touch targets and spacing, then verify rendered bounds on native devices at default and enlarged text. Preserve usable canvas space. |
| U5 | Medium; observed plus hypothesis | A fresh Practice canvas offers drawing, while learning starts through a compact “Template / Choose” control. Category terms such as Mātrā and Saṃyuktākṣara assume knowledge. Selecting a source immediately closes the picker and starts its first template, so browsing the source requires reopening it. | Prototype an optional beginner starting route, plain-language descriptions and a clearly labelled “Start this group” versus “Browse” choice. Test comprehension. Source-selection immediacy is an intentional existing decision, not a regression to silently reverse. |
| U6 | Medium; code-confirmed and observed | Stroke-order controls exist only for authored templates. Current coverage is 5/48 Alphabet, 13/13 Mātrā, 34/34 Virāma and 50/50 conjuncts; words intentionally have none. The unexplained disappearing control can look like lost functionality. | Explain availability and the meaning of dots, numbers and arrows through optional, reopenable help. Keep the approved static cue design and do not add word stroke order. |
| U7 | Medium; code-confirmed | The gesture-navigation hint only becomes visible with no selected guide; once a template exists, the two-finger action is only in the canvas accessibility hint. Practice has no visible adjacent-character controls; Quiz has Next but no visible previous action. | Explore discoverable, accessible adjacent navigation with optional contextual help. Keep immediate movement with no confirmation or undo, as previously decided. The picker is an alternative selection route, but not equivalent to a quick adjacent action. |
| U8 | Medium; observed / design gap | The native Practice accessibility tree contains the toggle and transliteration, but no actionable stroke sequence or Drawing canvas node. SVG numbers and arrows carry the learning instruction visually. | Define an accessible instruction alternative and explicit canvas semantics. Test actual VoiceOver/TalkBack focus, drawing gestures and navigation before claiming accessibility. Do not make the whole canvas one accessible element without checking whether that hides useful descendants. |
| U9 | Medium; code-confirmed | Appearance is nested inside Ink & pen, which is entirely absent in Flashcards. A Flashcard learner must leave the activity to change the app theme. | Prototype a small app-level Settings/Appearance entry available in all modes; keep drawing settings local to writing. Decide separately whether following system appearance is desired. |
| U10 | Medium; code-confirmed / hypothesis | Flashcards show “Success / Failure” and historical identification counts, but do not explain session totals versus saved recognition history or what review scheduling means. Practice has no equivalent progress claim; Quiz offers visual comparison without assessment. | Clarify recognition versus writing, current-session versus saved progress and what to do next. Explore supportive wording. Do not invent handwriting mastery or add a score without its separate design decision. |
| U11 | Low–medium; observed / hypothesis | Brand plus large “Devanāgarī practice” heading occupy substantial portrait space; at enlarged text the title dominates the bounded controls area. Selected lesson/group context remains hidden behind the picker. | Prototype a compact contextual heading prioritising current content and activity. Preserve orientation support and optional guidance. Measure readability and usable canvas area rather than minimising all chrome. |

Code evidence: `App.tsx:68–159, 222–305`; `src/WorkspaceLayout.tsx:10–19, 33–70, 118–174`; `WritingQuiz.tsx:83–129, 141–215`; `CharacterPicker.tsx:27–29, 48–56, 111–152, 389–404, 476–592`; `DrawingSettings.tsx:118–191, 269–284, 300–320, 450–454`; `TracerCanvas.tsx:108–197, 228–272, 294–312, 357–400`; `FlashcardsScreen.tsx:127–179, 200–260`; `characterCatalog.ts:20–127`.

Contrast values were computed from source sRGB colours using relative luminance; they are not screenshot measurements. Android recommends 4.5:1 for normal small text and 48dp touch targets. Apple lists 44×44pt as the default iOS/iPadOS control size, with context-dependent smaller minimums. These are design inputs, not a blanket claim that every smaller control violates an accessibility standard. Sources: [Android app accessibility](https://developer.android.com/guide/topics/ui/accessibility/apps?hl=en), [Android accessibility design](https://developer.android.com/design/ui/mobile/guides/foundations/accessibility), [Apple accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility), [Apple typography](https://developer.apple.com/design/human-interface-guidelines/typography).

## Architectural review

### Preserve the deep modules already earning their keep

- **Shared workspace and tracer:** `WorkspaceLayout` owns space allocation and control placement; `TracerCanvas` renders guides/ink, with gestures and ink separated behind narrow interfaces. Fix U1/U2 through this shared ownership, not separate phone/Quiz/Kana canvases. This follows [ADR 0001](../adr/0001-share-the-tracer-across-writing-experiences.md).
- **Pure Flashcard rules:** `flashcardSession.ts` and `flashcardScheduling.ts` express transitions and scheduling independently of native storage. `flashcardProgress.ts` serialises persistence and publishes shared progress. Keep these seams and their concurrency regressions.
- **Vector data and authored cues:** `characterGuideArtwork.ts` contains current vector artwork and sequences; `StrokeOrderGuide` owns cue presentation. Preserve a single artwork reference for guide sizing and future comparison.

### Concrete changes to investigate

| Concern | Current evidence | Incremental proposal / safeguard |
| --- | --- | --- |
| Typography-aware workspace decisions | Workspace layout considers width/height and orientation; the mode selector has no alternative to its horizontal row. Fixed template heights and independent prompt/answer Text metrics are distributed across presentation files. | Workspace receives explicit available space, orientation and text needs; choose presentation accordingly. Define a small shared control/text contract with native bounds checks. Preserve sheet/docked/inline as presentation choices. |
| System/content identity | `CHARACTER_SOURCES` identifies Devanagari content types; App title, picker accessibility labels, Quiz wording and icon are script-specific. | In #112 separate writing-system identity from content grouping. Start with Devanagari and the selected hiragana group; keep script-specific lessons and explanations in their content module. Do not generalise everything into a universal alphabet schema first. |
| Question-pool seam | WritingQuiz imports `ALPHABET_CHARACTERS`; Flashcard questions/review import `FLASHCARD_CHARACTERS` globally. Both stay Alphabet-only regardless of Practice selection. | Before #113, define explicit eligible content for each experience. Pass a validated pool or focused question adapter into the existing rules. Specify 0/1/2-entry behaviour and duplicate romanised prompts before using small groups. Keep current Devanagari pools unchanged until that design is settled. |
| Progress identity | Template IDs are stable and app-wide unique, but Flashcard state, answer comparison and storage use display `letter` strings. This is deliberate in ADR 0001 for existing data. | Kana is the trigger to revisit that ADR decision: design stable progress identity and migrate existing Devanagari records without loss. Do not silently reuse the display glyph as identity for multiple scripts/form variants. |
| Semantic theme contract | `getThemeStyles` translates literal colour strings through lookup maps. Callers must know the right literal to get a dark equivalent; “secondary text” has no single contract. | Introduce semantic tokens as a small colour/readability chunk with explicit state tests. Avoid a generic design-system dependency or rewriting all styles at once. |
| App settings versus drawing settings | Appearance lives inside `DrawingSettings`; the shell suppresses the whole module in Flashcards. | Extract shared app preferences presentation while retaining the existing persistence interface. Keep ink/width controls with the writing workspace and make appearance reachable in all modes. |
| Content delivery | All five sources import artwork eagerly through one catalog/artwork module. | Design separately versioned content interfaces in #114 after the small Kana slice demonstrates actual variation. This is future package design, not evidence that current bundle performance is poor; no runtime memory/bundle profile was taken. |

No new router, state library or drawing dependency is justified by this review. Keep route modules in `src/app`. Update ADR 0001 if pool/progress semantics change; its allowance for text guides in other current sets no longer describes the all-vector catalog accurately and should be clarified during cleanup.

## Coverage and test quality

All checks passed on the reviewed code:

| Run | Suites / tests | Statements | Branches | Functions | Lines |
| --- | --- | --- | --- | --- | --- |
| Full configured suite (iOS, Android, Web presets) | 35 / 773 | 95.32% | 89.09% | 96.93% | 97.76% |
| iOS preset alone | 17 / 384 | 95.32% | 89.09% | 96.93% | 97.76% |
| Android preset alone | 17 / 384 | 95.32% | 89.09% | 96.93% | 97.76% |

Aggregate counters: 876/919 statements, 768/862 branches, 253/261 functions and 786/804 lines. Isolated preset results are identical for this source set; they are not measurements of the native binaries. The remaining five tests belong to the Web project and do not constitute browser UX inspection.

Coverage scope is root `*.ts`/`*.tsx` and `src/**/*.{ts,tsx}`. Test/support files, artwork-generation scripts, assets, native configuration and external/native implementation are outside that collection. Pure data initialisation can be covered without proving glyph correctness or native legibility. The suite requires 60% lines/statements; no new arbitrary target is proposed.

`npm run lint` passed without warnings. `tsc --noEmit` passed. An additional stricter unused-declaration scan (`tsc --noEmit --noUnusedLocals --noUnusedParameters`) flagged `CONJUNCT_SSA_BODY` at `characterGuideArtwork.ts:1290`; this is a cleanup finding, not a failure of the normal typecheck.

| Journey / risk | Existing meaningful protection | Missing protection / proposed addition |
| --- | --- | --- |
| Guide fits and ink stays aligned | Catalog-wide vector geometry, stroke badge/arrow bounds, Virāma mark alignment, ink reprojection and app rotation regressions | Native frame/screenshot checks at enlarged text and after Reveal; glyph rasterisation remains outside mocked SVG. |
| Workspace stays usable | Simulated dimensions/fontScale 1 and 2, structural separation of tools and scrollable controls | The test supplies canvas dimensions itself and does not measure actual text bounds. Add native assertions that every mode/action is visible, non-overlapping and tappable, and the canvas has useful size. U1/U2 demonstrate this gap. |
| Touch and gestures | Boundary clipping, interrupted swipes, drawing-contact ownership and shared app flows | Native multi-touch and assistive-technology gesture checks. Target genuinely untested ownership/error paths in `tracerGestures` (87.32% lines, 82.97% branches), not unreachable or arbitrary branches to improve a percentage. |
| Flashcard review/progress | Pure transitions, due-time refresh, storage failures and mounted-session concurrency | Learner understanding of review/session/history and screen-reader operation; new multi-system pool/identity migration tests before Kana. |
| Settings | Restored preferences, pending edits/writes, error handling, responsive presentation | Actual safe-area/modal focus and enlarged-text interaction. Normal branch gaps in `usePreferences` (81.25%) and `useFlashcardSession` (82.22%) merit behaviour-led inspection, not blanket extra tests. |
| Accessibility | Label/state queries in tests | Contrast, effective hit-target bounds, focus order, reading of guides, reduced motion and meaningful nonvisual activity alternatives. |

Every implemented bug fix needs a regression that fails on the unfixed implementation for the reported reason, then passes with the fix. For rendered failures, use the actual native interface as the deciding evidence; a component test that merely checks style values cannot prove the native problem is fixed. Keep component and pure tests for the state/contracts they genuinely cover.

## Redundant-code removal plan

No code, dependencies or assets were deleted during this review. Cleanup belongs in selected, verified implementation chunks; distinguish established dead code from supported compatibility behaviour.

| Candidate | Evidence | Removal decision / verification |
| --- | --- | --- |
| `CONJUNCT_SSA_BODY` (`characterGuideArtwork.ts:1290–1306`) | Non-exported declaration; no references; strict TypeScript unused scan flags it. | Confirmed dead constant. Remove in a small cleanup chunk. Compare exported catalog/guide data before/after and run tests/lint/typecheck; no runtime behaviour should change. |
| `assets/splash-icon.png` | No reference found in repository source/config/scripts; `app.json` has no splash configuration referring to it. | High-confidence unused asset candidate. Check external build/branding use before deleting; it may still be an authoring deliverable. |
| Text-guide representation/rendering | All 165 current templates are vector; `TextArtwork`, text font sizing and TracerCanvas text-guide overlay have no catalog producer. | Candidate legacy path, not proven needless for the future interface. Decide whether text guides are supported in #112. If unsupported, remove the type, geometry branch, overlay and obsolete styles together; preserve vector/ink behaviour with catalog/interface tests. |
| Flashcard text-glyph fallback | Current Flashcard pool is all vector. `FlashcardsScreen` still supports text artwork. | Coordinate with the same artwork contract decision; do not remove only one side of the interface. |
| `flashcardStats` scheduling re-exports | Production consumers now use `flashcardScheduling`; a compatibility test still uses the old `recordFlashcardAttempt` export. | Retain until compatibility is explicitly retired; not an accidental unused import. If retired, update consumers and replace the compatibility-only assertion with direct public storage/rules coverage. |
| Theme/button style repetition | Several presentation files repeat colours, pressed opacity and action surfaces. | Consolidate only the shared contract selected for U3/U4; avoid a generic wrapper whose interface is as complex as the styles it replaces. |

No direct dependency is proven unused by this scan. React DOM/Web remain needed by the configured web build/tests even though web is excluded from UX; Expo Router relies on its associated native/linking modules; the slider has a live settings caller. `jest-expo` is test infrastructure currently listed under production dependencies: assess moving it to devDependencies as package hygiene, not deleting it. Keep source icon SVGs and Noto licence material; generation tools and licences are not redundant merely because runtime does not import them.

## Proposed experiments and implementation chunks

These are review recommendations awaiting selection, not changes already made.

1. **Readability and native layout:** U1/U2 first, then U3/U4. Preserve text scaling; adapt navigation and prompt layout; verify native bounds rather than style declarations. Collect before/after screenshots on the agreed devices and run the failing regression on the old layout. Keep ADR workspace ownership.
2. **Optional beginner route and content context:** prototype U5/U6/U7/U11 together. Explain what to do, current group and guide availability; make help optional/reopenable. Keep immediate character movement and the no-undo decision. Test the source-selection behaviour before changing it.
3. **Global appearance and progress comprehension:** prototype U9/U10 with an app-level settings entry and clear session/history labels. Keep recognition separate from writing mastery. Existing storage remains intact.
4. **Accessibility operation:** define guide descriptions/alternative activities and focus behaviour, then test VoiceOver/TalkBack and accessible navigation. Do not promise equivalent visual tracing through a label alone.
5. **Measured cleanup:** remove the confirmed unused stroke constant, resolve the asset/artwork support decisions, and consolidate only the selected shared styles. Retain meaningful geometry, concurrency and public-interface regressions. No test deletions just to reduce counts.
6. **Kana preparation:** #112 then #113, informed by this review; explicitly decide writing-system identity, question pools, romanisation, progress migration and authored content review. Keep pronunciation/vocabulary separate.

Illustrative layout experiments (not final visual designs):

```text
Default portrait                       Enlarged text / narrow space
[Devanagari · current group] [Settings] [Devanagari · current group]
[Practice] [Quiz] [Flashcards]           [Choose activity: Quiz v] [Settings]
[Choose character] [Guide cues]         [Prompt: ṛ]
[Prompt / answer, when in Quiz]         [Answer: ऋ] (after Reveal)
[                                      [Reveal/Retry] [Next]
           Writing canvas              [     Writing canvas     ]
                                 ]     [Pen] [Eraser] [Clear]
[Pen] [Eraser] [Clear]                  [Optional help]
```

An activity chooser is one prototype option, not a prescribed new modal. Compare it with stacked/wrapping navigation: the test is whether all three experiences remain discoverable and usable with less crowding. A compact heading must still communicate the selected writing system/group; it should not simply remove context.

## Goals, native review tasks and learner study

| Goal | Task | Record |
| --- | --- | --- |
| Know what to practise | Start a chosen group from the initial screen without verbal instruction | Completion, assistance, hesitation, wrong choices, and the learner's explanation of selected content. |
| Understand the guide | Find guides; identify the start, sequence and direction on a simple and complex template | Discovery and interpretation errors; whether optional help resolves confusion. |
| Distinguish tracing from recall | Trace, switch to Quiz, draw, Reveal, explain the comparison and retry | Mode comprehension and what the learner thinks the app assessed. |
| Recover while drawing | Erase part, resume Pen, Clear, then select another character | Tool-state comprehension and recovery; all controls inside the safe area. |
| Understand progress | Answer a correct and incorrect Flashcard in disposable test data; explain score, history and Review due | What is recognised versus mastered, and what to practise next. |
| Access optional guidance | Dismiss help, continue, reopen it deliberately | Discoverability, interruption and terminology understanding. |
| Access the same journeys | Repeat representative tasks with enlarged text, both themes, portrait/landscape and relevant assistive technology | Clipping, overlap, contrast, focus, touch target bounds, gesture alternatives and required assistance. |

Native matrix still required: compact and regular iPhone; Android phone; iPad; Android tablet per ADR 0001. For each writing experience test default and enlarged text in portrait and supported landscape, settings open/closed, stroke cues on/off, and rotation after Quiz Reveal with multiple completed strokes near guide and canvas edges. Check selected character, ink alignment, active tool, settings and Reveal state survive; operate Pen/Eraser/Clear inside the safe area. Avoid unsupported upside-down iPhone orientation when interpreting transient simulator screenshots.

Recruit a small formative sample of adult beginners (for example 4–6 volunteers with varied device/access needs); this is a qualitative defect-finding exercise, not a statistically powered learning study. Start with existing Devanagari tasks; add the first Kana group once available. Use consented disposable test data and record assistance/errors/comprehension, not speed alone. Agree targets after baseline rather than inventing pass rates now.

For learning effectiveness, use matched, unfamiliar character groups, an immediate recognition/unaided-writing check after practice and delayed checks (proposed next day and one week, subject to participant availability). Control or record prior knowledge, exposure and intervening practice. Keep recognition and writing results separate. Establish an expert-reviewed writing rubric before rating writing; do not use an unvalidated similarity score as the outcome. Treat results as exploratory until sample size and study design justify stronger claims. #107 owns detailed study design and measurable targets.

## Next review gate

Select the first improvement chunk after reading these findings. Keep #106 open until the remaining native/accessibility checks are recorded or explicitly moved into tracked follow-up tasks with their limitations accepted. This review does not sign off Kana architecture or the effectiveness of a redesigned experience.
