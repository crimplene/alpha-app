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

## Mockup review: activity, context and actions

Accepted in the focused mockup review:

- Q1: Practice, Quiz and Flashcards remain directly visible; adapt their layout for enlarged text rather than requiring the focus alternative's activity chooser.
- Q2: landscape uses a compact left sidebar for activity/content controls, with the content-proportioned canvas and drawing toolbar on the right.
- Q3: show selected group/character context outside the canvas, with an explicit Choose character control (Choose word for word content).
- Q4: stroke-guide visibility remains directly accessible. Its location may move. Group related controls in consistent screen regions, as confirmed in Q6 below.
- Q5: Previous, Reveal/Retry and Next form one action group near the Quiz prompt; reflow it at enlarged text sizes rather than allocating another full-width navigation row by default.

Architectural ownership remains shared: the app shell handles activity/system context; WorkspaceLayout allocates available space and control regions; writing/session rules supply actions and eligibility; tracer owns ink/guide alignment. The revised mockup should represent these decisions before implementation. No additional learning mode has been approved: Build a form is an exploratory product idea.

## Related control groups (Q6)

Accepted: keep Pen, Eraser, Clear and Stroke order together as drawing controls. Keep Previous, Reveal/Retry and Next together near the Quiz prompt. Keep Practice/Quiz/Flashcards and Choose character (Choose word for word content) together as activity/content controls.

Keep each group in a predictable location across portrait and landscape, adapting placement and reflow to available space and enlarged text. Retain eligibility rules for Stroke order; grouping does not introduce stroke guides for words. Colour and thickness remain under Settings. The revised mockup must show these three groups before production implementation; exact native sizing and accessibility remain to be verified.

## Enlarged-text verification requirement

Enlarged-text coverage is required for the accepted workspace redesign, not just its HTML mockup.

Automated coverage:
- Exercise real activity/workspace interfaces at default and enlarged font scales, compact portrait and landscape; include Practice, Quiz before/after Reveal, and Flashcards.
- Verify every activity choice and applicable content, Quiz and drawing action remains available and operable. Include Pen, Eraser, Clear and eligible Stroke order; assert labels and selected states, and that Pen only selects the tool.
- Use rendered native bounds/screenshot or equivalent layout evidence to detect clipped/overlapping text, inaccessible controls, safe-area violations and unusable canvas space. Component presence and mocked dimensions alone do not prove layout correctness.
- Cover rotation after Quiz Reveal with existing ink: preserve answer/reveal state and guide/ink alignment. Include long labels and complex character/word artwork.
- Test shared layout decisions through the shared workspace interface; keep experience-specific behaviour assertions with its owning experience. Do not duplicate layout policy per screen.
- For each bug fix, demonstrate the covering regression fails on the unfixed implementation for the reported reason and passes with the fix.

Native verification remains separate: actual iOS/Android system text settings, phone/tablet and both orientations per ADR 0001, with usable touch targets and all controls inside the safe area. Record actual font-scale settings, devices and evidence; distinguish simulated tests, browser mockup inspection and native checks. No native checks or new executable tests are claimed by recording this requirement.

Implementation acceptance: include the automated cases and native evidence with the workspace change. Coordinate #127 (rendered native regression coverage), #128 (native verification), #121/#122 (existing enlarged-text failures) and #131 (workspace proposal).

## Selected-character context preview

Accepted: use a 48–56 pt starting size for the selected-character preview, refined through mockup and native checks with matras and conjuncts. Place it beside the romanised name within the activity/content group; keep Choose character alongside or below when text is enlarged. In Quiz hide the character preview until Reveal to avoid disclosing the answer.

Long-word preview treatment is undecided. The existing mockup contains only a word-proportions placeholder, not a representative long-word mockup. Create and review an actual long-word example before deciding its sizing, wrapping or placement; do not treat the proposed word treatment as accepted.

## Long-word writing area

Confirmed feedback: a word-shaped narrow strip is unsuitable for the writing canvas. Revise the mockup to use the available writing-area height, with the full word outline centred and proportionally contained. Artwork aspect ratio must not dictate a shallow canvas. Exact dimensions remain subject to mockup review and native verification.

## Design direction accepted for implementation planning

The user accepted proceeding with the revised mockup direction, architectural review, four incremental implementation tasks and enlarged-text/native regression coverage. See [implementation plan](ux-106-implementation-plan.md). This accepts the layout direction, including the taller word writing area; native dimensions and usability still require evidence. Word Quiz (#144) remains separate backlog exploration.
