# Proposed native layout — review artifact

Open `layout-proposal.html` directly, or run `python3 -m http.server 8766 --bind 127.0.0.1 --directory docs/reviews/mockups` from the repository root and open http://127.0.0.1:8766/layout-proposal.html.

This is a standalone, in-memory visual study for #131, not a new web product or Expo route. It does not draw, persist progress, score handwriting or replace native verification. It uses a copied snapshot of the current authored `alphabet:a` vector artwork; `template-a.json` records that extraction.

The recommended task-first layout provides a compact writing-system/group header, app-wide Settings and optional Help, activity tabs, character context, discoverable guides, a shared drawing area and direct Pen/Eraser/Clear controls. Quiz separates the prompt and revealed answer and exposes Previous/Next. Enlarged labels stack rather than clipping. The focus alternative explores placing the activity choice in the header. Compare discovery against canvas space before choosing.

Controls are illustrative. Click activity buttons, Settings/Help/Pen, theme and orientation, or choose an activity from the focus header. The bottom state text distinguishes the local mockup from real learner activity. Quiz Reveal shows the expected outline; authored stroke cues are a Practice feature. Flashcards shows a solid character with no tracing cues. Any implementation must retain the existing mode/attempt/persistence contracts and follow the shared-workspace architectural view in #131.

The browser pass confirmed that the initial board renders. This is browser inspection of a design artifact, not browser or native verification of the application. No production layout has changed. Native default/enlarged text, safe areas, screen-reader behaviour and rotation remain required after implementation.

The snapshot image `layout-proposal-initial.png` captures the initial visual pass before the mockup was corrected to keep Practice-only stroke cues out of Quiz/Flashcards. Use the HTML as the current proposal; the image is historical review evidence, not the selected design.

## Subsequent accepted decisions

See [layout decisions](../ux-106-layout-decisions.md): landscape canvas proportions should follow selected content, and colour/thickness move under Settings. Pen remains a tool selector only, with a current-choice indicator. This mockup predates those decisions and is not the final selected layout.
