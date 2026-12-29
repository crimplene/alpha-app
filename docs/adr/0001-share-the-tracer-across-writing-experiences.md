# Share the tracer across writing experiences

Guided Tracing and Quiz use one tracer across Alphabet, Mātrā, Virāma, conjuncts, and words. Character sets supply templates, the tracer owns drawing and guide alignment, and each experience controls prompts, guide visibility, and feedback. This gives learners consistent controls and makes rotation behavior a single responsibility across all experiences.

The character catalog supplies the same Alphabet outlines to Guided Tracing and Quiz and supplies Virāma outlines through the same catalog. When designing the catalog, account for future character sets such as Latin, Runic, and Ancient Greek. Adding those sets is future work.

Every selectable template in the current Devanagari Alphabet and Virāma sets requires a vector outline. The other current sets may continue to use text guides. A template can offer an outline for tracing before its stroke sequence is authored.

The catalog refactor preserves the existing picker groups, default character for each lesson, swipe order and wrapping, and Alphabet Quiz character pool.

The catalog identifies each character template by a stable ID that is unique across all character sets and lessons. Different sets can use the same display text while supplying their own guide and stroke sequence.

An entry keeps its ID when its display text or outline changes or when it moves to another lesson within the same set. The picker, swipe navigation, and Quiz use template IDs for selection. Persisted Flashcard progress keeps its current format. Revisit that format when Flashcards needs to distinguish entries across character sets.

## Implementation approach

Prefer tracer-bullet implementation. Start with one character in one experience and build the thinnest working path through character selection, guide rendering, drawing input, and rotation. Verify that path through the app on iOS and Android, then add the other experiences and character sets in small end-to-end slices through the same tracer. This lets real device behavior and the needs of each experience shape the shared interface as it grows.

Start with Alphabet and refine the rollout in these increments:

1. Use one Alphabet character in Guided Tracing. Verify selection, outline rendering, and drawing through the normal app flow.
2. Rotate that drawing on iOS and Android. Verify that the ink stays aligned with the outline, then extend the verified path to the remaining Alphabet characters in small groups.
3. Use one Alphabet character to verify the stroke-order toggle once its sequence is authored. Start with static numbered cues that show the start, traceable path, and direction of each stroke. Verify those cues before extending coverage. Verify that toggling preserves the outline and ink and that the preference survives a relaunch.
4. Apply the shared guide path to Alphabet Quiz. Verify reveal and retry.
5. Add Virāma outlines to drawing practice in the increments described below.

## Experience behavior

- Guided Tracing shows the guide. Stroke-order cues start enabled, remember the learner's preference across launches, and are available for templates with an authored sequence. Hiding the cues keeps the guide visible.
- Stroke-order animation is a future goal. The first version presents the authored sequence with static paths, numbered starts, and direction arrows.
- Guided Tracing covers writing with a guide, and Quiz covers writing from memory. The separate Free Practice experience was removed.
- Quiz shows the prompt before submission and reveals the guide alongside the submitted drawing. Retry starts a fresh attempt with the guide hidden. Next advances the quiz. The first version uses visual comparison and defers similarity scoring until its meaning and implementation are settled.
- Changing the writing experience or moving to another character through the picker or a swipe starts a fresh drawing immediately. Changing guide or cue visibility preserves the drawing.

## Virāma guides

Every selectable Virāma character template supplies a vector outline of the full consonant with its Virāma mark, such as ख्. The shared tracer sizes and positions the outline and keeps the learner's ink aligned with it. A coverage test checks that each selectable character has a vector guide.

After Alphabet, start with one Virāma outline in drawing practice. Verify that ink drawn near the Virāma mark stays aligned with the outline across portrait and landscape, including on iOS and Android. Extend coverage to the remaining selectable Virāma characters. Virāma Quiz prompts are a later slice.

Virāma outlines are available for tracing as soon as they are added. When a template has an authored stroke sequence, Guided Tracing lets learners turn the cues on or off. The toggle preserves the outline and existing ink and uses the saved Guided Tracing stroke-order preference.

## Native layout and rotation

User decision, 2026-12-29: [enlarged-text work is deferred at very low priority](../agents/enlarged-text-backlog.md). Preserve its existing behavior and evidence; default-text layout and rotation verification remains active. Earlier enlarged-text verification requirements below are future backlog scope until explicitly reprioritised.

- Verify both writing experiences in portrait and landscape on iPhone, iPad, Android phones, and Android tablets. Web is outside this verification scope.
- Rotation preserves completed ink, its alignment with the guide, the selected character, tool settings, and quiz state, including a revealed answer.
- Adapt controls to available space. Keep pen, eraser, and clear directly accessible. The accepted UX direction moves pen width and colour into app-wide Settings at every size, with compact drawing buttons; colour and thickness are selected in Settings. Pen selects the drawing tool only. Keep eligible Stroke order directly reachable; no stroke guides for words. The 2026-12-21 user review simplifies landscape: Stroke order sits with selected content in the sidebar, while Pen, Eraser and Clear are the only bottom-row controls. Portrait retains Stroke order beside the drawing tools. Drawing buttons use icon plus word without tick decorations; their selected state remains exposed to assistive technology. See [the accepted UX implementation plan](../reviews/ux-106-implementation-plan.md); #146 implements app-wide Settings and retires the old inline/docked ink controls. Pen remains a drawing action. The 2026-12-20 user decision removes its visible colour/thickness summary to keep all three drawing buttons compact. Keep the guide visible while learners access drawing tools and quiz actions.

The 2026-12-21 #147 verification found that bounding the entire portrait header also clipped the selected word and chooser. WorkspaceLayout now bounds only app identity and activity choices in portrait; selected content occupies a separate non-shrinking slot before the canvas. Landscape keeps selected content and Stroke order in its scrollable sidebar. Activity choices use a wrapping horizontal row, preserving compact sizing until enlarged labels require wrapping. The shared workspace owns these slots and orientation decisions.

The user accepted a simpler Practice display on 2026-12-21: show the Devanāgarī form only as the tracing guide inside the canvas, and the romanised name only outside beside the chooser. Do not duplicate either as a selected-content preview or canvas caption. Keep the secondary content-group label and explicit Choose character/Choose word action. Quiz retains its separate prompt and revealed-answer behavior.

Pen recovery: when Eraser is selected, a completed gesture that removes no ink offers Tap Pen to draw, including when drawing remains. Successful erasing remains quiet unless it empties the canvas. The cue never switches tools automatically, disappears when Pen is selected, and has reserved space within the shared drawing-control layout rather than overflowing a tool slot.

The #156 enlarged-text layout uses available space relative to system text size to select a constrained presentation. The shared workspace puts activity choices before app identity in its bounded controls, reserves enough sidebar width for selected content and Stroke order, and places a Quiz prompt beside the writing area in constrained landscape. Drawing tools stack within that writing area when the prompt sits beside it. Experiences supply content and state; they do not calculate device-specific sizing. Moving keyed header sections preserves an open Settings modal, and resizing preserves Quiz state and tracer-owned ink. Font scaling and the native canvas/bounds checks remain unchanged.

## Guide and learner ink visibility

For #149, the user selected option C on 2026-12-26: a stronger filled guide plus a narrow canvas-coloured separation around learner ink. Theme rendering roles own the guide hue/opacity and separation colour/width; tracer geometry and stored marks are unchanged. All separation underlays render before all coloured ink so crossings retain earlier strokes. Hidden Quiz guides do not add separation. Preserve existing stroke-order cues. Option B (the stronger guide without separation) is the recorded fallback if native review rejects C; no automatic fallback or new settings control is needed. See [the comparison and decision](../reviews/issue-149-options.md).

## Rendered native layout regression checks

#127 adds an opt-in development checker over the actual workspace. Existing native nodes register only while it is enabled; it captures window bounds and text-line layout, checks safe-area/clip/overlap/canvas constraints, and compares pre/post-Reveal bounds. Test-support owns reporting and assertions. It does not replace native layout with mock dimensions or move sizing into routes. Keep ordinary/release builds uninstrumented. Repeatable Maestro flows are optional drivers of these assertions; authored YAML is not execution evidence. See [the run guide](../agents/native-layout-tests.md) for commands, thresholds and evidence distinctions. Device coverage remains the native matrix above; screen-reader work remains deferred.
