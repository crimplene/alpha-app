# Revised native layout — review artifact

Open [the local preview](http://127.0.0.1:8766/layout-proposal.html), or run `python3 -m http.server 8766 --bind 127.0.0.1 --directory docs/reviews/mockups` from the repository root.

Standalone, throwaway, in-memory visual study for #131. This revision replaces the earlier task-first/focus alternatives with the accepted layout in [layout decisions](../ux-106-layout-decisions.md).

- Activity tabs and explicit Choose character/Choose word controls form one group.
- Previous, Reveal/Retry and Next form one group beside the Quiz prompt.
- Pen, Eraser, Clear and eligible Stroke order form one drawing group beneath the canvas.
- Colour and thickness live in Settings; Pen only selects the tool and displays current preferences.
- Landscape uses a left sidebar and a centred square character canvas; word proportions are wider.
- Toolbar actions use illustrative icons plus persistent labels.

Board controls switch portrait/landscape, light/dark, enlarged text and character/long words. Activity buttons, tool selection, stroke order, Quiz Reveal/Retry and Settings update local illustrative state. Three portrait panels show Practice, revealed Quiz and enlarged text. Landscape shows the interactive first panel; switch its activity to inspect Quiz or Flashcards. Long-word examples use actual vector outlines for देवनागरी (devanāgarī), प्राणायाम (prāṇāyāma) and प्रत्याहार (pratyāhāra), copied from `WORD_GUIDES` in `characterGuideArtwork.ts` into `word-examples.json` and embedded in the standalone HTML. Select an example from the board dropdown. Source artwork is derived from Noto Sans Devanagari; see `assets/licenses/Noto-Sans-Devanagari-OFL.txt`. The existing character vector is copied from `template-a.json`.

The selected-character context now uses a larger vector preview beside the name; enlarged text increases its size. Word previews use a full-width row, a proposed treatment still awaiting review. Quiz previews and canvas artwork hide before Reveal and after Retry. Words do not expose Stroke order. Browser inspection covered actual long-word artwork in portrait/default and enlarged panels, landscape/default and enlarged text, and hiding the answer through Quiz Retry. This is not native application verification. Native safe areas, default/enlarged text, screen readers and rotation after Quiz Reveal remain required during implementation. There is no drawing, persistence, handwriting scoring or production source change.

`layout-proposal-initial.png` is historical evidence of the original proposal, not this revision. The live HTML is the current review artifact. Keep the prototype separate from production implementation and archive it on a throwaway branch when the design is settled.

Long-word canvas revision: reserve the available workspace height for handwriting instead of sizing the canvas to the outline’s aspect ratio. Centre and contain the complete vector guide inside that taller area. This responds to the narrow-strip feedback; the word artwork itself retains its proportions.

Scope correction: the current app’s Quiz draws from `ALPHABET_CHARACTERS` (WritingQuiz.tsx). The mockup now limits long-word examples to Practice; switching to Quiz or Flashcards shows alphabet context/artwork. A word Quiz is an exploratory idea, not an approved feature. The earlier word Quiz rendering was a mockup error.

The revised design direction is accepted for implementation planning. See [the architecture, delivery sequence and verification matrix](../ux-106-implementation-plan.md), tracked as #145–#148 under #131. The prototype remains a visual reference; native dimensions and behaviour require implementation evidence.
