# Share the tracer across writing experiences

Guided Tracing, Free Practice, and Quiz use one tracer across Alphabet, Mātrā, Virāma, conjuncts, and words. Character sets supply templates, the tracer owns drawing and guide alignment, and each experience controls prompts, guide visibility, and feedback. This gives learners consistent controls and makes rotation behavior a single responsibility across all experiences.

## Implementation approach

Prefer tracer-bullet implementation. Start with one character in one experience and build the thinnest working path through character selection, guide rendering, drawing input, and rotation. Verify that path through the app on iOS and Android, then add the other experiences and character sets in small end-to-end slices through the same tracer. This lets real device behavior and the needs of each experience shape the shared interface as it grows.

## Experience behavior

- Guided Tracing shows the guide. Stroke-order cues start enabled, remember the learner's preference across launches, and are available for templates with an authored sequence. Hiding the cues keeps the guide visible.
- Free Practice lets learners toggle the guide while retaining their ink.
- Quiz shows the prompt before submission and reveals the guide alongside the submitted drawing. Retry starts a fresh attempt with the guide hidden. Next advances the quiz. The first version uses visual comparison and defers similarity scoring until its meaning and implementation are settled.
- Changing the character or experience starts a fresh drawing after confirmation when ink is present. Changing guide or cue visibility preserves the drawing.

## Native layout and rotation

- Verify all three experiences in portrait and landscape on iPhone, iPad, Android phones, and Android tablets. Web is outside this verification scope.
- Rotation preserves completed ink, its alignment with the guide, the selected character, tool settings, and quiz state, including a revealed answer.
- Adapt controls to available space. Keep pen, eraser, and clear directly accessible. Group pen width and colour in Ink settings on compact layouts and expose them beside the canvas when space permits. Keep the guide visible while learners access drawing tools and quiz actions.
