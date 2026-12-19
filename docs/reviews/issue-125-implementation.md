# Issue #125 — readable secondary text

Implemented shared semantic interface colours in the existing themeStyles entry point. `getThemeStyles` accepts explicit per-style text roles; its returned type includes role-supplied colours. Primary/selected roles retain the existing identity. Secondary text uses #425648 light / #BBCABE dark. App activity/template labels, picker context/transliterations/components/lesson numbers, Settings summaries and Flashcard statistics/loading copy use these roles. Repeated page, canvas, selected and control surfaces use named roles without changing their existing colours.

Affected labelled controls use a pressed background instead of whole-control opacity, keeping label contrast during pressing. Tracing artwork, stroke cues, disabled-only text, saved ink identities and preference loading/writing are separate. Existing dark-mode literal mappings remain only for unmigrated styles; the four migrated faint text mappings were removed. No new theme store, layout, routing or system-appearance override was introduced. Increased-contrast settings still need native verification under #128; this change does not claim new platform-specific increased-contrast support.

## Regression evidence

The regression exercises the rendered App/CharacterPicker/Flashcards interfaces and reads the label's actual resolved foreground and nearest painted background. It checks enabled mode/template labels, picker subtitle/source/transliterations/components/lesson selection and recognition statistics in light/dark. On unfixed production code: four failed, two passed; failures were actual contrast violations (3.11:1 activity, 3.16:1 picker subtitle, 3.81:1 dark selected picker copy, 3.46:1 statistics), not missing imports or invented interfaces. See issue-125-evidence/regression-red.txt. After the fix all six pass.

Additional public theme-interface coverage verifies that explicit text roles work independently of source literal colour and meet an unrounded 4.5:1 threshold on page/canvas/control/selected/pressed surfaces in both themes. Artwork/opacity and Gold preference/display identities remain independent. Existing preference and theme-switch regressions also pass.

Final full suite: 794 tests, 38 suites, all passed across configured iOS, Android and Web Jest projects. Web project results are automated tests, not browser UX verification. Coverage: 97.77% lines, 95.33% statements, 96.94% functions, 89.27% branches. Lint and typecheck pass without warnings. The final post-test adjustment corrected TypeScript return typing only; lint/typecheck were rerun successfully.

## Native spot-check and remaining verification

Observed updated native picker in iPhone 16e Simulator / iOS 26.1, portrait, existing/default text setting, light and dark app themes. Picker source labels, subtitle and tile transliterations are visibly stronger. Settings changes work and the original Light preference was restored. The initially inspected simulator was receiving a stale Metro bundle; restarted the existing localhost Expo server with a cleared cache and reloaded before observing the fixed result. Expo remains running at localhost:8081.

This is a simulator spot-check, not physical-device verification. No Android native, tablet, enlarged-text, increased-contrast, outdoor or assistive-technology checks were completed in this change. No workspace sizing/control placement changed. Follow #128 for the broader device matrix.

Manual sign-off: in Light and Dark, inspect enabled unselected activity tabs and Template label; open the picker and inspect source names, subtitle, unselected lesson numbers, transliterations and conjunct components (including selected tiles); open Settings and inspect inactive theme/thickness labels; open Flashcards and inspect saved recognition statistics. Press and hold applicable controls briefly to check labels remain readable during feedback. Confirm changing the app theme preserves ink and saved preferences, and reopen/relaunch to confirm the selected theme persists. Inspect on Android as well as iPhone; report any enlarged-text/increased-contrast concerns separately.

#125 remains open for user verification. Guide visibility (#149), Gold ink (#150), palette polish (#151) and selected-tool redesign (#145/#133) retain their own scope.
