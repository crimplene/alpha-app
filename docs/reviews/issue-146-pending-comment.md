Published final verified result: https://github.com/crimplene/alpha-app/issues/146#issuecomment-7886744923. Historical draft below is superseded by that final comment.

User decision update: remove the visible colour/thickness summary from Pen so Pen, Eraser and Clear remain compact. Settings retains colour/thickness choices. This supersedes the indicator wording below. Final tests: 854 / 40 suites pass; lint/typecheck clean. Android recheck remains.

Implemented #146; ready for user verification.

- Settings is reachable from Practice, Quiz and Flashcards, with Appearance, named ink choices and pen thickness. Removed the separate Ink & pen row, inline/docked controls and placement policy.
- Pen stays a drawing action and shows the colour name/thickness, also exposed as its accessible value. Existing preference persistence, ordered writes and errors remain in usePreferences. Stroke order is now independent of Settings.
- Settings owns dismissal/Back and focus requests, uses safe-area bounds, scrollable content and a persistent Done header.

Validation: 846 tests / 40 suites pass; lint and typecheck pass without warnings. New owner-module tests cover activity entry points, dismissal, current-choice indicator, real ink colour/width, and preserving revealed Quiz attempts. Existing hydration, relaunch, write-order and storage-failure tests pass through the new entry point.

Native iPhone 16e / iOS 26.1 checks: both writing modes, portrait/landscape, starting and enlarged system text, light/dark views, all activity Settings access, colour/appearance changes, preserved completed Quiz mark/Reveal through Settings and rotation, authored guide and toolbar fit. Enlarged landscape Settings scrolls to thickness with Done still visible. Native slider adjustment could not be completed through automation (value stayed Bold); callback/ink-width behaviour is covered by automated tests. Android/tablets and VoiceOver/TalkBack focus/Back remain unverified; no interactive browser layout check. Preferences/text size restored.

Details and user steps: docs/reviews/issue-146-implementation.md. Keeping #146 open for sign-off.
