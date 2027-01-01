# Maestro test decisions and actions

Agreed with the user on 28 December 2026 after reviewing Jest tests, test support and existing Maestro flows. This records planned work; it does not claim new flows were implemented or executed.

## Decisions

- Keep Jest coverage and supplement it with a small Maestro suite for actual native input, layout, navigation, modal behavior, storage persistence and lifecycle interactions.
- Keep geometry, catalog completeness, scheduling, malformed storage, delayed writes and gesture cancellation permutations in Jest, where inputs and timing can be controlled precisely.
- Reuse the existing native checker and reusable flows. WorkspaceLayout owns allocation, Quiz owns experience state and the tracer owns guide/ink geometry.
- Prioritise #155 workspace coverage and Settings with existing Quiz ink. The subsequent actions below are ordered follow-ups, not additional acceptance criteria for #155.
- Keep native captures, actual Maestro execution, user verification, recorded-data replay, browser checks and simulated Jest dimensions distinct. A written or parsed flow is not execution evidence.
- Use separate default/enlarged system-text runs and record actual font scale and device metadata. Retain runner output, captures and screenshots. Restore changed device settings.
- Restart/persistence journeys must preserve app storage. Do not clear the user's Expo Go data to establish test preconditions; use a dedicated test session/device or explicit isolated setup.
- TalkBack/VoiceOver remains deferred. Selecting controls by existing labels does not constitute screen-reader verification.

## Published follow-ups

The local actions below are now tracked on GitHub: [#160 Settings](https://github.com/crimplene/alpha-app/issues/160), [#161 restart persistence](https://github.com/crimplene/alpha-app/issues/161), [#162 picker/navigation](https://github.com/crimplene/alpha-app/issues/162), and [#163 Flashcards](https://github.com/crimplene/alpha-app/issues/163), under #128. Follow the order after #155 default-text workspace evidence. Publication does not mean the flows were written or executed. The 2026-12-29 enlarged-text deferral supersedes the enlarged-text portions below; screen-reader work remains separately deferred.

## Ordered actions

1. [ ] Expand workspace coverage for #155 (flows implemented; iPad default suite passed, enlarged evidence and unavailable cells tracked in [the #155 report](issue-155-implementation.md)): Alphabet and complex forms in portrait/landscape, long Words, actual enlarged text, native bounds and operable controls across the required device matrix. Reuse the existing Quiz ink rotation journey.
2. [ ] Add a Settings journey with existing revealed Quiz ink: open Settings, rotate, scroll, change colour/thickness/theme using real controls, dismiss, and verify prompt, attempt, revealed state and ink survive. Include actual slider input and Android Back dismissal.
   iOS default-text status, 1 January 2027: implemented and executed on compact/regular iPhone and iPad simulators, including actual slider input, modal-open rotation, scrolling, Done/backdrop dismissal and exact ink/state checks with preference restoration. [#160 report](issue-160-settings-journey.md). Android Back remains unavailable/unverified, so this full-scope checkbox stays open.

3. [ ] Add preference persistence through a real app restart: colour, thickness, theme and eligible Stroke order. Verify saved selections return without clearing storage; do not assert ink persistence across restart unless product requirements establish it.
4. [ ] Add picker and mode navigation coverage: scroll/select templates, verify a different template clears ink, switch modes, and check Android Back/modal dismissal through the real navigation stack.
5. [ ] Add a Flashcards smoke journey: answer, verify feedback and locked choices, reach Next in enlarged landscape, advance, leave and return. Avoid assuming a random card identity or wall-clock due schedule; establish deterministic preconditions for exact progress assertions.

## Implementation prerequisites

- Maestro is installed and available. Resolve its executable in the current session; the prior successful runner was Maestro 2.14.0 at `/tmp/154-maestro/maestro/bin/maestro`, which is a temporary path, not a permanent dependency.
- Follow [the native run guide](../agents/native-layout-tests.md), including opt-in instrumentation and Expo launch options. Keep device availability and execution approvals explicit.
- Current ink checkpoint/preservation assertions are Quiz-specific. Extend the existing test seam appropriately before asserting Guided Tracing ink preservation; do not duplicate projection logic or inject marks instead of native drawing input.
- Prefer existing labels and stable identifiers over fixed screen coordinates. Run each added journey on actual available native targets and report unavailable cells honestly.
- For a product bug, demonstrate the required regression red before the fix and green after. Run relevant tests, lint and typecheck for resulting changes.
