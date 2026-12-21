# #148 — character and word canvas allocation

User verified and requested closure on 2026-12-20. The user explicitly selected this slice before #147; selected-content previews are unchanged.

## Result and ownership

WritingWorkspace measures the remaining writing-surface region after prompt and drawing controls have been allocated. Individual Character Templates receive a centred square bounded by both available dimensions. Words use the full remaining width and height; their artwork aspect ratio never reduces the canvas to a strip. Existing tracerGeometry proportionally fits the complete outline inside that frame. No duplicate word fitting, route-specific size policy or new dependency was added.

The writing session exposes an explicit character/word canvas need; Alphabet Quiz always uses character sizing, including before Reveal. Workspace sizing does not depend on answer visibility, Stroke order visibility or Settings presentation. The tracer retains its existing measured-canvas resize, ink transforms, gestures and attempt state. Drawing controls stay outside the fitted canvas, directly accessible in the safe area.

## Automated evidence

The initial workspace-allocation regression failed on the unfixed app because the real workspace exposed no content-sized canvas frame. After implementation, the App-level cases pass for measured compact portrait, compact landscape, enlarged font scales (1/2) and a wide viewport. They select actual Alphabet, complex Mātrā, Virāma and conjunct entries and devanāgarī/prāṇāyāma/pratyāhāra from their catalog lessons. Character frames fit square; word frames retain all available height; vector bounds remain contained; words have no Stroke order; Quiz Reveal preserves allocation.

Additional App integration cases draw two completed line strokes, reveal, resize the actual allocated frame through portrait/landscape, compare ink coordinates relative to guide scale, erase a stroke and continue drawing. These run in both native test projects at font scales 1/2. Existing gesture, ink, preference and rotation tests remain in the full suite.

Final suite: 868 tests in 42 suites passed. Lint and typecheck passed with no warnings. These dimension/font-scale tests are simulated interface checks, not native layout measurements. No interactive browser verification was performed.

## Native evidence and limits

Checked iPhone 16e Simulator / iOS 26.1 in Light appearance. Default and three Preferred Text Size increases were inspected for Quiz and word layouts in portrait and landscape; text size and portrait orientation were restored afterwards. Screenshots in the computer-use trace show the centred square character canvas, full-height word canvas and readable/accessible drawing controls within the safe area. Enlarged portrait content controls retain their scrollable region.

Quiz: a completed line and separate marks remained aligned with the revealed va guide after rotation to landscape. Erasing removed the line after resize while leaving the other marks. Continuous further-line input through automation was inconsistent; automated integration coverage verifies continued drawing after erase, and a physical-device follow-up is still required.

Guided Tracing: inspected complete complex kḹ / कॣ and kṣa / क्ष outlines and cues in square portrait canvases. Inspected devanāgarī in portrait/landscape at default/enlarged text, and prāṇāyāma and pratyāhāra in default portrait. All three words were completely contained; the writing surface remained tall rather than following the word's shallow outline shape. Automated cases cover all three words at every supplied dimension.

Android phone, iPad, Android tablet, physical-device, dark-theme layout and assistive-technology checks remain unverified for this slice. This is partial native evidence, not completion of ADR 0001's full matrix.

## User verification

1. In Practice select Alphabet a, a complex Mātrā such as kḹ, and a conjunct such as kṣa. In portrait and landscape confirm the canvas is approximately square, centred, complete and usable; Pen/Eraser/Clear and eligible Stroke order remain reachable.
2. Under Words, try devanāgarī (lesson 1), prāṇāyāma and pratyāhāra (lesson 3). The full word should fit in a tall writing area, without cropping or a narrow-strip canvas. Words do not gain Quiz or Stroke order.
3. In Alphabet Quiz, draw multiple strokes, Reveal and rotate both ways. Confirm prompt/reveal state and drawing/guide alignment; erase and continue drawing. Reveal itself should not change canvas allocation.
4. Repeat at enlarged system text and on available Android/iOS phones and tablets. Check both themes, safe areas and usable controls.

GitHub publication: the implementation comment timed out after 15 seconds; publication is unconfirmed. The exact comment is saved in issue-148-pending-comment.md. No closure attempted.

User sign-off: all verification accepted on 2026-12-20, including the final ink selection and compact-button refinements. GitHub closure must be confirmed separately.

Closure confirmed 2026-12-20: https://github.com/crimplene/alpha-app/issues/148 is CLOSED following user sign-off.
