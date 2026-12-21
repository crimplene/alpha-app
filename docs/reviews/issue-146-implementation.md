# #146 — app-wide Settings for ink and pen

User verified and requested closure on 2026-12-20.

Settings is available in the identity header in Practice, Quiz and Flashcards. It contains Appearance, named ink choices and the existing discrete thickness slider. Done, the backdrop and Android Back dismiss it. The title/Done stay outside the scrolling content; safe-area-aware bounds and scrolling accommodate landscape/enlarged text. Opening resets the scroll position. Presentation owns initial and return-focus requests; VoiceOver/TalkBack behaviour still needs manual verification.

Pen selects the drawing tool only. User decision on 2026-12-20: remove its visible colour/thickness summary to keep Pen, Eraser and Clear compact. Current choices remain in Settings; the accessible Pen value still announces them. No new Help preferences or content were added.

## Architecture

AppSettings consumes the existing update/error interfaces from usePreferences; it owns only presentation state and refs. Storage keys, hydration, ordered writes and retry behaviour remain in their existing owner. The toolbar reads current preferences and does not store or write them. Removed DrawingSettings, all inline/docked/sheet branching and the inkSettingsPlacement policy. StrokeOrderControl is now independent of Settings; its drawing-group location and existing preference remain unchanged. Orientation is still explicit for layout and presentation. No dependency added.

## Automated verification

The full configured suite passes 854 tests in 40 suites. New AppSettings-owned tests exercise all three activity entry points, Done/backdrop/Android Back dismissal, compact Pen content and accessible current choices, Pen selecting rather than opening Settings, saved preferences, actual new ink width/colour, and preservation of a revealed Quiz prompt/guide/completed ink. Supplied compact portrait/landscape and wide dimensions at font scales 1/2 cover light and dark themes. These are simulated dimensions, not rendered native bounds.

Existing tests continue to cover relaunch restoration, delayed hydration/merge, ordered writes across unmount/relaunch and read/save failure recovery through Settings. Rotation tests now assert a consistent Settings modal at each size rather than obsolete inline/docked branches. Browser-renderer compatibility tests pass; no interactive browser layout verification was performed.

## Native observations

On iPhone 16e Simulator / iOS 26.1, checked both writing modes in portrait and landscape at starting system text category and three Preferred Text Size increases. Settings opened from Practice, Quiz and Flashcards. Changed colour and appearance; Pen initially reflected the named colour; the visible summary was subsequently removed at the user’s request. A completed Quiz mark and revealed answer survived opening/closing Settings and rotation. Checked an authored Alphabet guide with Stroke order, and confirmed Pen, Eraser, Clear and the indicator fit within the safe area; the final toolbar has no extra summary line. Enlarged portrait content controls use their existing bounded scroll area. In enlarged landscape Settings, scrolling exposed the thickness control while Done stayed visible. Text size, Light appearance and Green/Bold preferences were restored after checks.

Native thickness dragging could not be completed through the automation interface; the slider value stayed Bold. Automated tests verify its change callback and actual ink width, but do not establish native operability. Android phones, iPad, Android tablets, physical devices, and assistive-technology focus/Back interaction remain unverified. This is a partial native matrix, not full device sign-off.

## User verification

On Android/iOS, in normal and enlarged text and portrait/landscape: open Settings from each activity; change colour and thickness; close with Done (and Android Back), confirm new ink matches the selected settings; tap Pen and confirm it selects drawing without opening Settings. In Quiz, reveal a drawing, open/change/close Settings and rotate; ink, guide and reveal state should remain. Relaunch and check saved choices. With TalkBack/VoiceOver, check named controls, selected values and focus return. Include tablet checks when available.

GitHub publication: the implementation comment timed out after 25 seconds even through approved normal-network execution; publication is unconfirmed. Exact comment saved in issue-146-pending-comment.md. No issue closure attempted.


## Compact drawing buttons follow-up

Android feedback identified Pen growing taller due to its summary. Regression scenarios failed against the bottom-aligned tool row before the fix. The common row now stretches equal-height buttons, and the user subsequently requested removing the visible summary entirely. Removed that summary and obsolete toolbar minimum heights so content determines compact height while every button retains a minimum 48-unit target. Tests cover both writing modes at compact portrait/landscape and font scales 1/2; native iPhone screenshots confirm matching edges. Android visual confirmation remains required.

Final compact-button verification: 854 tests / 40 suites pass; lint and typecheck pass without warnings. iPhone Simulator confirms the reduced toolbar height with equal button edges; Android visual recheck is outstanding. No interactive browser check.

User sign-off: all verification accepted on 2026-12-20, including the final ink selection and compact-button refinements. GitHub closure must be confirmed separately.

Closure confirmed 2026-12-20: https://github.com/crimplene/alpha-app/issues/146 is CLOSED following user sign-off.

Final implementation comment published after GitHub setup recovery: https://github.com/crimplene/alpha-app/issues/146#issuecomment-7886744923.
