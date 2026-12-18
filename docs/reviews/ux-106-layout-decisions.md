# UX layout decisions

## Landscape canvas proportions

Accepted: the landscape mockup canvas is too wide for a single character. Size and centre the writing area according to the selected Character Template: approximately square for individual characters, wider when word artwork requires it. Do not stretch every canvas across the available landscape width.

Architectural ownership: shared WorkspaceLayout owns available-space allocation and control placement; the tracer continues to own guide/ink alignment using the same vector geometry. Keep orientation, available space and presentation explicit. Preserve completed ink and Quiz Reveal state across rotation and sizing changes. Verify single characters, complex forms and long words on native phone/tablet layouts at default/enlarged text sizes. Exact dimensions require a revised mockup and native checks.

## Pen colour and thickness

Accepted: move colour and pen-thickness options into Settings. Keep Pen, Eraser and Clear directly accessible. Tapping Pen selects drawing only; it must not also open settings. Keep a small, readable indicator of the current colour/thickness on Pen. Settings remains reachable from every activity; drawing preferences can be grouped separately from app appearance/help.

Architectural ownership: settings presents the existing preference interface; retain persisted values, ordered writes and errors. Drawing-tool selection stays separate from preference editing. Settings changes preserve the current attempt and guide/ink alignment.

## Unsettled suggestions

No additional options have been approved for relocation. Consider appearance and optional-help preferences in Settings. Stroke-guide visibility, activity/character navigation and Quiz actions remain task-local unless a later decision changes that.

## Drawing toolbar: icon plus word

Accepted: use a simple icon plus a persistent visible word label for each drawing-toolbar action: Pen, Eraser and Clear. Do not replace these labels with icon-only controls or hide their meaning behind a tooltip/long press.

Pen and Eraser retain clear selected states and meaningful spoken names; Clear remains distinct as an action that removes the whole drawing. Tapping Pen selects drawing only. Colour/thickness stay under Settings, with a small readable current-choice indicator on Pen. Preserve direct access, usable native touch targets and text scaling.

Architectural ownership: share the toolbar presentation/state contract across writing experiences while leaving ink, erasing and attempt transitions in their existing modules. Use appropriate platform icons or a consistent reviewed symbol set; decorative icons must not create duplicate screen-reader announcements. No new drawing or navigation framework is implied.

Rationale: visible labels reduce icon ambiguity for beginners. Expert references: [NN/G Icon Usability](https://www.nngroup.com/articles/icon-usability/), [Apple Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons), and [NN/G Evaluating Icons](https://www.nngroup.com/articles/how-to-test-digital-icons/). Specific icon choices still require recognition/interpretation checks and native light/dark, enlarged-text and accessibility verification. This decision does not establish that the toolbar has passed those checks.
