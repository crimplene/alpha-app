# Compact default-text native evidence — 30 December 2026

Source revision: `55bd054`. This task adds evidence and documentation only; application code, Maestro flows, dependencies and schema are unchanged. The pre-existing `agents/session-handoff-001.md` edit is preserved. No commit, push, issue closure or tracker mutation is part of this slice.

## Target and results

Actual iPhone SE (3rd generation) **simulator**, iOS 26.1 (23B86), Expo Go 58.0.9, Maestro 2.14.0, light theme. Real system text category `large` was read on each isolated clone; every capture reports actual RN font scale **1**. Viewports are 375×667 portrait and 667×375 landscape. Settings were not changed. The source simulator was shutdown and never used as the execution target.

| Journey | Native outcome | Coverage |
| --- | --- | --- |
| Existing `.maestro/expo-practice.yaml` | Exit 0, one passing case, 14 captures, zero native layout errors | Alphabet a, Mātrā kḹ, Virāma kh, conjunct kṣa and Word devanāgarī, each in both orientations; native draw/erase/continue/Clear on the Word in portrait, observed mark counts **2 → 1 → 2 → 0**. |
| Existing `.maestro/expo-quiz-landscape.yaml` | Exit 0, one passing case, two captures, zero native layout errors | Fresh landscape Quiz `alphabet:pa`, hidden checkpoint then Reveal stability comparison; canvas remains **211×211dp**, final `revealCompared: true`. Empty ink in this independent comparison. |
| Reused #142 compact Quiz ink journey | Previously executed, eight passing native captures | Actual two-stroke input, Reveal, portrait → landscape → portrait with exact guide-relative preservation, erase, continued drawing and Clear. See the separate evidence below; this task did not rerun it. |

Practice character canvases are **288.5×288.5dp portrait / 285×285dp landscape**. The long Word has **327×340.5dp portrait / 412.5×285dp landscape**. Native checks retain safe-area, clipping, required text measurements, overlap and 120dp canvas-floor assertions. All 16 newly executed captures have empty error lists.

All 16 unobscured workspace screenshots were visually reviewed: selected content, guides, chooser and drawing controls are readable and visible in the named orientations; no new product failure was observed. Disabled Clear with empty ink is expected; actual Clear operation is established by native input and the mark-count assertions. Screenshots complement measurements and input; they are not pixel goldens or learner-usability research.

## Evidence and reuse

- [Practice raw native captures](practice-captures.json), [compact summary](practice-capture-summary.json), [JUnit](practice.xml), [runner output](practice-runner.log), [helper run/command/cleanup](practice-run.json).
- [Landscape raw native captures](landscape-captures.json), [JUnit](landscape.xml), [runner output](landscape-runner.log), [helper run/command/cleanup](landscape-run.json).
- [Device and validation metadata](metadata.json), [second-clone system setting/runtime readback](landscape-metadata.json), [source hashes](source-sha256.json), [independent cleanup check](cleanup.json).
- [Workspace/report screenshots](screenshots): 32 original PNGs, one unobscured workspace and one report per new capture. Names identify form/orientation or tool action.
- Reused #142 [final native captures](../../issue-142/final-native-captures.json), [summary](../../issue-142/final-native-summary.json), [JUnit](../../issue-142/final-compact-default.xml) and [source hashes](../../issue-142/source-sha256.json). The last eight captures are Quiz. `WritingQuiz.tsx`, `CharacterPicker.tsx`, `useWritingAttempt.ts` and `src/app/quiz.tsx` match those hashes. Workspace, tracer and native test-support/flow sources have no changes since the #142 baseline `c599ca8`. The subsequent `App.tsx` change supplies versioned recognition scope to Flashcards; it does not alter the reused writing/layout journey.

The compact default scenario set is therefore covered by **14 new Practice + 2 new landscape Reveal + 8 retained #142 Quiz ink captures** across separate passing runs. This is not a claim that a new single aggregate 24-capture suite ran. The earlier #155 compact rotation failure remains historical; its missing default-text cells are now covered. The native helper leaves `observedFontScale` null in its generic summaries; scale 1 is established by actual capture JSON, independently of its expected input.

Full task output remains under `/tmp/alpha-155-compact-practice-20261230` and `/tmp/alpha-155-compact-landscape-20261230`, including Metro and driver diagnostics; those temporary paths may expire. Durable artifacts here retain every measured capture, workspace/report screenshot, command and case result needed for this result.

Retained runner logs have trailing blank lines/whitespace normalized; command outcomes and content are unchanged.

## Validation, cleanup and remaining scope

`npm run lint` passed without warnings and `npx tsc --noEmit` passed, after the Practice native run finished. No application or flow fix was necessary, so no new Jest regression or full-suite execution is claimed. Existing #142 interface/native tests are reused as identified above. No browser execution or simulated-dimension run occurred in this slice.

Both journeys used the native-verify helper with `--clone-from 425E9CBC-4C74-4C2E-ADD3-772051B3B7E2 --start-metro --port 8092 --font-scale 1`, their named existing flow, `--app-id host.exp.Exponent`, and distinct output paths. The helper retained all Expo automation launch parameters. No storage fixtures were supplied and this is not a persistence test. Only copied clone sessions received app input. Both clones were removed, task Metro stopped, the source remains shutdown, and user Metro PID 61689 still listens on 8081; [independent verification](cleanup.json) confirms this.

#155 remains open for the wider matrix. Android phone/tablet evidence is still unavailable in the recorded project evidence; no new Android inventory or Android acceptance is claimed here. Regular-iPhone/iPad evidence was not rerun against today's source. Enlarged-text and screen-reader work remain deferred; neither is marked passed. Settings, restart preferences, picker/navigation and Flashcards journeys remain separate follow-ups.
