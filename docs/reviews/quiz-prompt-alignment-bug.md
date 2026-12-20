Part of #145.

Android verification: after Quiz Reveal the Devanāgarī answer appears beside the IAST prompt, but is smaller and appears top aligned. Buttons, Retry, rotation, navigation and drawing controls otherwise verified by the user.

Expected: consistent type size and aligned script baselines in portrait/landscape, including enlarged text, with no Reveal layout jump.

Reproduce: Quiz → Reveal; compare the two characters. Current portrait sizes are 34/30 and landscape 32/26, with separate line heights and centred text boxes.

Fix: share prompt typography between scripts, align their baselines, remove Android extra font padding. Add App-level regressions for both orientations and default/enlarged font scales. Android visual sign-off remains required.

Implementation: removed separate answer font sizes and line heights; both scripts share the same typography, use baseline alignment and disable extra Android font padding. Shared line height leaves room for Devanāgarī marks. Persistent hidden answer sizing remains, preserving Reveal layout stability.

Evidence: eight App regressions failed on the original size mismatch (both native projects, compact portrait/landscape, font scales 1/2); all 830 tests across 38 suites now pass. Lint and typecheck pass without warnings. These tests verify typography and layout contracts, not device font metrics.

Native: refreshed iPhone 16e / iOS 26.1 bundle and inspected revealed ra/र in portrait/landscape, at starting text category and three system text-size increases; pair aligned, controls readable and inside safe area. Revealed state survived rotation. Restored text size and portrait. Android visual sign-off remains required. Browser verification: none. Guided Tracing shared layout is unchanged by this isolated Quiz typography fix.
