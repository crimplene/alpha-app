# Architecture candidates

Recorded on 10 December 2026 from the architecture review of Guided Tracing, Alphabet Quiz, and the shared tracer. All four are open proposals. [ADR 0001](adr/0001-share-the-tracer-across-writing-experiences.md) defines the behavior to preserve.

## Give each writing attempt one owner

**Strong.** Recommended first because Guided Tracing and Quiz already share rules for when to clear ink, and upcoming Virāma work depends on those rules.

[App](../App.tsx) coordinates canvas clears across mode changes, template changes, Retry, and Next. [Writing Quiz](../WritingQuiz.tsx) owns the prompt and reveal state, while the [shared tracer](../TracerCanvas.tsx) owns ink and alignment. Put the rules for when a writing attempt starts in one module, keeping ink and alignment in the shared tracer.

Verify that switching modes, picking a different template, swiping to another template, choosing Retry, and choosing Next start a fresh drawing. Verify that selecting the same template, revealing the answer, toggling stroke-order cues, and rotating preserve completed ink.

## Give drawing settings one layout owner

**Strong.** [App](../App.tsx) coordinates the settings header, disclosure state, sidebar, and modal. A module that owns placement and disclosure would give phone and tablet layouts one place to change while sharing the same settings values and controls.

Verify compact portrait, compact landscape, and wide landscape. Include rotation with settings open. In compact landscape, the revealed guide and ink stay visible while settings are open. Pen, Eraser, and Clear remain directly accessible.

## Keep ink and guide geometry together

**Worth exploring.** The [tracer](../TracerCanvas.tsx) calculates guide bounds for rendering and calculates scale again when it remaps ink on resize. Erasing also relies on rendered coordinates and stroke width. Give the tracer one internal geometry module for guide placement, ink projection, and hit testing.

Verify vector guides, text guides, and drawings without a guide. Include rotation before and after Quiz Reveal, repeated rotations, and erasing after rotation.

## Give preferences one persistence owner

**Worth exploring.** [App](../App.tsx) coordinates restoration, saves, and errors for both drawing and appearance preferences. A shared edit flag for ink colour and pen width can suppress restoration of the untouched field when the learner edits the other field before loading finishes.

Give one preferences module ownership of merging edits during restoration, ordering saves, and reporting errors. Preserve the existing [drawing preferences](../drawingPreferences.ts) and [appearance preferences](../appearancePreferences.ts) storage formats. Verify a delayed read with one field edited, rapid changes followed by relaunch, and read and write failures.

## Give Character Template artwork a guide-only module

**Implemented locally.** [The artwork module](../characterGuideArtwork.ts) holds the Alphabet and Virāma outlines. The scoring reference points had no runtime consumer and were removed. All 82 paths and aspect ratios were verified against the original assets.

## Verify guide assets through the catalog and fit through the tracer

**Worth exploring.** Check every Virāma guide through the catalog. Verify representative phone and tablet fit and alignment through the shared tracer, and keep an app-level picker test and native visual checks. This would reduce repeated picker setup while retaining coverage for all 34 forms.

## Give Quiz ownership of prompt selection and history

**Worth exploring.** Give Quiz its own eligible prompt pool and session history so Next and the proposed swipe navigation in [#24](https://github.com/crimplene/alpha-app/issues/24) share progression. Preserve the current Alphabet pool and prevent immediate repeats. Keep the canvas reset policy with [#16](https://github.com/crimplene/alpha-app/issues/16).
