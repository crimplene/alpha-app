# Issue #145 — consistent workspace control groups

Native verification resumed after reopening the desktop app. The iPhone 16e Simulator checks below are complete; the wider device acceptance matrix remains open.

## Changes

- The shared workspace owns activity/content region and drawing-region allocation. Landscape keeps the existing left controls/right writing structure; activity choices stack in the sidebar and for enlarged/compact portrait text. Labels retain text scaling and can wrap; activity buttons have a 48-unit minimum height. A compact identity header replaces the oversized separate title.
- StrokeOrderControl moves out of WorkspaceLayout's general controls column into WritingWorkspace's drawing group with Pen/Eraser/Clear. Explicit enabled/change preference state crosses WorkspaceContext; eligibility remains with writing-session rules. Cue changes preserve existing ink; words, Quiz and Flashcards do not gain stroke guides.
- Pen/Eraser/Clear now have consistent decorative SVG outline icons and persistent visible words. Named actions and selected accessibility state remain explicit, with an additional selected checkmark. Icons use the existing SVG dependency and do not create spoken duplicate labels. Press feedback changes fill rather than fading labels. Existing empty-canvas Eraser/Pen guidance and immediate clearing behaviour remain.
- Quiz shows Previous with Reveal/Retry and Next near the prompt. Previous is disabled at the start, reuses the same session history as swipe/Next, and starts a fresh hidden-answer attempt on navigation. The action group wraps; prompt and answer copy stack independently. Quiz remains alphabet-only.

Settings relocation/current-pen indicator (#146), full selected-content previews (#147), artwork-specific canvas allocation (#148), answer-name correction (#124), palette/guide refinements and optional word Quiz remain separate tasks. The HTML mockup was not copied into production. No new dependency or persistence format was introduced.

## Automated evidence

The new rendered-app regressions failed on unfixed code: four dimension/font-scale cases could not find Stroke order in the existing drawing-tools region; Previous was absent; enlarged activity choices remained a squeezed row. The compact red evidence is in issue-145-evidence/regression-red.txt.

After implementation, all 806 tests across 38 configured suites passed. Then two additional font-scale scenarios were added for Quiz Reveal plus two completed ink marks through portrait-to-landscape resizing: prompt/reveal state, relative ink/guide alignment and direct tool access remain. The final focused iOS/Android run passes 16 tests (eight each). The full suite covered production changes; these additional tests changed no production code. The supplied dimensions/font scales are simulated, not actual native layout bounds. The same public App/workspace interfaces exercise mode navigation, selected tool state, clearing/eraser cue, cue eligibility/ink retention, Quiz history and state transitions. Existing gesture, preference and catalog regressions continue to pass.

Lint and typecheck pass; no warnings. Browser checks: none for this implementation. Native checks: attempted, blocked before app discovery. Source/simulated checks do not establish that all controls fit on a device.

## Outstanding native acceptance matrix

For each iPhone, iPad, Android phone and Android tablet required by ADR 0001, verify compact/regular portrait and landscape with default and enlarged system text. Use Guided Tracing with an authored Alphabet guide, complex content and words (no stroke control), plus Quiz before/after Reveal. Capture rendered bounds/screenshots, confirm no clipped/overlapping text or off-safe-area controls, and confirm a usable canvas. Operate Pen/Eraser/Clear and the stroke switch; inspect icons/words and selected states in both themes. Rotate a multi-stroke drawing after Quiz Reveal, preserve alignment/state, erase and continue drawing. Verify Previous is disabled at the first prompt, enabled after Next/swipe and clears ink/hides the answer when returning. Try the scaled action group, not just the default labels. Record font scale/category, OS, device, orientation and any untested cells.

The bounded portrait controls region remains scrollable to preserve writing space as content grows. Native verification must specifically assess discoverability of all three activity choices and access to content controls at enlarged text; test presence is not proof of simultaneous on-screen visibility. The required rendered evidence is still an acceptance gate, coordinated with #127/#128; do not close #145 from automated tests alone.

A temporary localhost Expo verification session was stopped after the native connection failed. Another independently started `expo .` process was observed on port 8081 and left untouched. No emulator state was changed through an alternate automation tool.

GitHub issue read/update also timed out. The exact implementation/verification comment is saved in issue-145-evidence/pending-github-comment.md for later publication. No closure or status mutation was confirmed.

Connection diagnosis update: GitHub recovered; the queued comment is now published at https://github.com/crimplene/alpha-app/issues/145#issuecomment-7876595071 and #125 is confirmed closed. Simulator is booted, but the computer-use helper rejects the current sender as unauthenticated; see connection-recovery-2026-12-19.md. Native verification remains blocked pending a fresh authenticated host session.


## Native verification after desktop reconnect

Computer-use authentication recovered in the reopened desktop session. On iPhone 16e / iOS 26.1, checked Guided Tracing and Quiz in portrait and explicit landscape orientation, at the starting text category and three Preferred Text Size increases. Text size was restored with three decreases; Stroke order was restored on and Pen selected.

The native landscape check exposed a squeezed Stroke order label. The fix reserves label width, prevents its container shrinking, and moves the drawing controls into separate rows when the available width and text scale require it. Activity choices and template selection also fill the sidebar width. Two new regression cases reproduced the label-width failure before the fix and pass afterwards on both iOS and Android (20 focused shared-control tests passed).

Native observations: activity choices and drawing controls were readable; the canvas remained usable. Quiz Previous/Next navigation and Reveal worked. Two completed ink marks and the revealed guide retained alignment/state after rotation. Enlarged portrait activity choices stack; the bounded content-controls region scrolls rather than forcing every control to be simultaneously visible. At restored text size, Pen, Eraser and Clear operated, and clearing while Eraser was selected showed the Tap Pen cue. This is not a continuous multi-stroke gesture or assistive-technology verification.

No Android, iPad, Android tablet, physical-device or browser check was completed in this session. The full native acceptance matrix above remains required before closing #145. Historical connection-blocked statements above describe the earlier attempt, not the current connection state.

Final automated verification after the native fix: 814 tests across 38 suites passed; lint and typecheck passed with no warnings.


## Quiz Reveal position follow-up

The revealed answer now sits beside the transliteration in a persistent horizontal pair. Its invisible, accessibility-hidden slot reserves the same dimensions before Reveal; the instruction remains present, and Reveal/Retry share one reserved label width. Revealing therefore changes visibility rather than adding vertical content or changing action widths. No answer is exposed to accessibility while hidden.

Regression evidence: eight iOS/Android App scenarios (320×568 and 844×390, font scales 1 and 2) failed before the change because no persistent adjacent answer slot existed, and passed after it. They exercise Reveal/Retry and verify stable answer geometry and hidden-answer accessibility. These are simulated dimensions, not measured native bounds. The web compatibility test checks invisibility and aria-hidden rather than requiring absent content.

Native checks: iPhone 16e / iOS 26.1, Quiz Reveal/Retry in portrait and landscape at starting text size and three Preferred Text Size increases. The answer appeared beside the prompt and canvas/actions remained in place. Rotated the revealed answer to landscape and back. Controls stayed inside the safe area; text size restored. Guided Tracing shared layout was unchanged by this follow-up and was checked in the preceding native pass. Android/tablets remain unverified. Browser checks: none.
