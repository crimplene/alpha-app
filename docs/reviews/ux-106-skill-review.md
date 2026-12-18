# Skill-informed follow-up to UX review #106

Triage and design review, not native accessibility certification or a completed learner study. Reviewed code remains `6e0f588`; no product implementation, package or native configuration has changed. This supplements the [initial review](ux-review-106.md).

## Skills applied

- Expo Native UI and its Expo UI/Router references: native presentation, content checks, scalable typography, platform conventions and supported control candidates.
- Expo Design System plus audit/native-pattern references: inventory existing styling before proposing a shared system, measure candidate duplication, and avoid creating speculative primitives.
- Mobile Accessibility, with its knowledge base and core findings contract: independent specialist review of source, existing native screenshots and the accessibility tree. Findings are available as [structured JSON](ux-106-evidence/mobile-accessibility-findings.json).
- UX Researcher & Designer plus usability-testing frameworks: replace leading test instructions with realistic scenarios, explicit observer criteria, neutral moderation and a separate learning-outcome plan. See the [study plan](ux-106-usability-study-plan.md).

The core accessibility renderer ships web/document/Markdown templates, not a native-mobile template. This document is explicitly a triage supplement; it does not apply the renderer's web title, pass/fail verdict or heuristic score to an incomplete native audit. The specialist JSON is validated using the installed core validator.

## Design-system inventory

Scope was located before scanning: root app `.ts`/`.tsx` plus `src/`, excluding declarations, tests, test support, dependencies, scripts and generated artifacts. There is no styling-library configuration or named spacing/type/radius scale. `themeStyles.ts` is an existing light-to-dark colour adapter and must be evolved rather than creating an unrelated second palette. Pen colours are persisted drawing choices, not automatically UI theme tokens.

The [inventory](ux-106-evidence/design-system-inventory.json) records one matching physical line per category. Denominator includes blank/comment lines, matching the skill's simple source-line approach. The whole app has 30 files/6,894 lines, including the large artwork data file; the presentation subset has 12 `.tsx` files/2,784 lines and is the more useful styling comparison.

| Category | Presentation candidate lines | Candidates per 100 presentation lines | Most affected files |
| --- | ---: | ---: | --- |
| Literal hex colours | 113 | 4.1 | CharacterPicker 27; FlashcardsScreen 26; DrawingSettings 24 |
| Raw fontSize entries | 61 | 2.2 | CharacterPicker 16; FlashcardsScreen 12; DrawingSettings 11 |
| Numeric spacing entries | 130 | 4.7 | CharacterPicker 48; DrawingSettings 24; FlashcardsScreen 17 |
| Raw borderRadius entries | 36 | 1.3 | CharacterPicker 8; DrawingSettings 8 |
| Legacy shadow/elevation declarations | 0 | 0.0 | None in this scope |

These are candidate counts, not defect counts or an accessibility score. With no named spacing scale, numeric spacing cannot yet be classified as escaping that scale. Artwork geometry, one-off optical adjustments, content glyph sizes and deliberately stored ink colours require separate treatment; they must not be rounded onto UI spacing/type scales. The whole-app numbers are also recorded so future runs can reproduce the scope rather than improve the apparent result by changing the denominator.

## Presentation and control review

| Existing module | Useful behaviour to preserve | Gap or proposed experiment |
| --- | --- | --- |
| WorkspaceLayout | One owner of controls/canvas allocation; controls can scroll independently of tools | Make large-text mode navigation reflow within available width; measure actual native bounds. Keep the canvas out of a general-purpose scrolling root. |
| Quiz prompt | Recall prompt, explicit Reveal/Retry/Next and retained drawing during Reveal | Separate prompt and answer layout/metrics; add a named single-pointer route to previous Quiz history. Keep immediate character movement and no undo. |
| Pen/Eraser/Clear | Child Text supplies names; selected/disabled states are exposed; Pen cue works in sampled native flow | Confirm minimum effective targets, add appropriate pressed feedback for Pen/Eraser (currently only selection changes), verify cues with relevant access settings. Do not wrap every control merely to extract a component. |
| Template picker | Full-screen safe-area-aware modal; grouped content; selection starts its default template immediately | Preserve intentional source-selection behaviour while testing clearer optional beginner explanations. Check modal focus/return and scaled row/header bounds. Native sheet/menu is a prototype option only if it improves this task. |
| DrawingSettings | Persistent choices; sheet/docked/inline presentations; close/Done and Android dismissal handlers | Explore native sheet/grouped settings controls where they reduce focus/safe-area work; preserve canvas context and cross-platform behaviour. Appearance still needs an entry available in Flashcards. |
| Flashcards | Scrollable content, answer feedback text, saved history and due review rules | Distinguish session and historical recognition progress; assess meaningful screen-reader activity/stimulus rather than exposing the answer as an accessibility shortcut. |

Checks found no current TouchableOpacity family, arbitrary custom fonts, gradients, Alert confirmation flows or legacy shadow declarations in the inspected presentation files. This is not evidence that all native design patterns pass. Rounded cards and borders are review prompts, not independent defects; keep the calm brand treatment when it serves readability and task grouping. The large current heading has an observed space cost at enlarged text, not a reason to mandate a new router/nav hierarchy.

No new control package is installed as part of this review. SDK 58 documentation for [BottomSheet](https://docs.expo.dev/versions/v58.0.0/sdk/ui/universal/bottomsheet/index.md) and [Router Color](https://docs.expo.dev/versions/v58.0.0/sdk/router/color.md) was retrieved while checking the skills. If a native sheet or semantic-colour implementation is selected, verify its actual package types, Expo Go support, platform behaviour and tests at implementation time. `@expo/ui` is absent from the current package manifest. Its native controls are a candidate to evaluate before writing replacements, not a justification for a wholesale migration.

Important constraint: the app has an explicit persisted Light/Dark preference. System-resolving colours must honour that selected app appearance even when it differs from the device setting. Simply substituting system colours or switching to `useColorScheme` would not preserve the current preference contract. Begin with named semantic roles and tested explicit-theme behaviour; decide whether system-following mode is wanted separately.

## Accessibility findings and changes to the initial review

The structured specialist findings retain concrete source locations, remediation and evidence. They are native triage, not a universal WCAG compliance result; manual VoiceOver/TalkBack, focus, announcements and physical hit bounds remain untested. The current accessibility-tree snapshot confirms Pen/Eraser names from their Text children; explicit labels are not required on every such button.

Two findings add precision beyond the initial report:

1. **Previous Quiz history has no single-pointer route.** Practice does offer the picker for single-pointer selection, so do not claim all Practice navigation is gesture-only. Quiz Next is already a button, but Quiz back remains two-finger only. Add a previous action connected to existing history, disabled when no earlier question exists, while retaining the gesture shortcut.
2. **The revealed answer's spoken label omits the answer.** `WritingQuiz.tsx:92` explicitly replaces its character text with “Devanāgarī answer”. Include meaningful answer content/description and verify actual pronunciation/announcements. This is a source-confirmed naming problem; the exact user impact still needs physical screen-reader checks.

The native enlarged-text screenshots and calculated contrast substantiate the prior layout/readability findings. Native target-size recommendations remain marked separately from WCAG AA failures: configured minimum height is not a physical hit-target measurement. The current report's inaccessible stroke-instruction concern remains a design/verification gap rather than proof that one particular nonvisual alternative works.

## Recommended first slice and evidence gate

The first proposed slice remains readable navigation and Quiz layout at enlarged text. Include the related previous-action and revealed-answer naming requirements in its design rather than adding them after the visual layout is settled. Use native bounds/screenshot evidence to reproduce the clipped selector and overlapping forms. Keep state transitions and eligibility in existing writing rules. Prefer the smallest layout change over a new navigation framework.

After selecting that slice, make a focused control/type contract: scalable labels, independent prompt/answer sizing, effective touch targets, selected/disabled/pressed states and meaningful names. Fix demonstrated contrast pairings with named semantic roles. Avoid a giant configurable Button wrapper, replacing the tracer, or applying UI typography rules to Devanagari vector geometry.

The confirmed unused stroke constant can be removed in a separate small cleanup chunk; supported text-artwork compatibility and source assets still need explicit retirement decisions. Keep regression coverage relevant to public behaviour. Coverage figures in the original report remain the measured baseline for this unchanged code; no larger percentage or new native-device coverage is implied by this follow-up.

## Research refinement

The [study plan](ux-106-usability-study-plan.md) separates participant scenarios from observer criteria. It supplies research questions, a pilot, recruitment/access needs, neutral moderation, an assistance log, per-task evidence and analysis gates. No synthetic personas or fabricated participant results were generated.

Adopt the research skill's task/moderation structure, not its generic example percentage thresholds or automatic confidence-by-sample-size labels. Agree numerical improvement targets after the baseline/pilot for the next iteration, then freeze them before that iteration's scored sessions. Keep formative usability and delayed learning assessment separate; recognition and unaided writing are distinct outcomes, and think-aloud performance is not a retention score.

Native Android/iPad/compact-phone and assistive-technology checks, followed by genuine beginner evidence, remain open on #106/#107. No additional native or browser session was run for this skill-informed source pass. Web stays excluded from UX. Recommendations await selection before substantial product changes.
