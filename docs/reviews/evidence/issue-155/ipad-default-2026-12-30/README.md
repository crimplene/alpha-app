# iPad default-text native evidence — 30 December 2026

Base revision: `e6d3b78`. Application code, layouts, storage and dependencies are unchanged. This slice fixes a Maestro content-selection precondition and retains actual native regression/layout evidence. Changes are local and uncommitted; no tracker mutation, commit, push or issue closure was performed.

## Result

The corrected `.maestro/expo-workspace.yaml` aggregate **passes**, exit 0, one successful case, **24 native captures with zero layout errors**, in 432.638 seconds. This is a complete single aggregate run, rather than a combination of partial runs.

Target: isolated **iPad mini (A17 Pro) simulator**, iOS 26.1 (23B86), Expo Go 58.0.9, Maestro 2.14.0, light theme. Real system text category `large` was read on both clones; all captures report actual RN font scale **1**. Logical dimensions are **744×1133 portrait / 1133×744 landscape**. No system settings changed.

| Scenario | Native coverage | Canvas dimensions |
| --- | --- | --- |
| Practice: Alphabet a, Mātrā kḹ, Virāma kh, conjunct kṣa | Each in portrait and landscape; native bounds, required labels, safe areas and clipping/overlap checks pass | 696×696dp portrait; 602×602dp landscape |
| Practice: long Word devanāgarī | Both orientations; native draw/erase/continue/Clear produces mark counts **2 → 1 → 2 → 0** | 696×774.5dp portrait; 777×602dp landscape |
| Quiz ink: `alphabet:ca` | Hidden, two native strokes, Reveal comparison, portrait → landscape → portrait with exact guide-relative preservation, erase, continue, Clear; counts **0 → 2 → 2 → 2 → 2 → 1 → 2 → 0** | 696×696dp portrait; 528×528dp landscape |
| Independent landscape Quiz: `alphabet:da` | Fresh hidden checkpoint and Reveal stability comparison; empty ink in this independent pair | 528×528dp before and after Reveal |

The 120dp canvas floor, native safe-area/clip/text/overlap checks and ink-preservation assertions remain unchanged. Twelve sampled workspace screenshots were visually reviewed: Alphabet portrait, Mātrā/Virāma landscape, conjunct portrait, Word in both orientations, Word draw/erase, Quiz portrait Reveal, landscape revealed ink, and landscape hidden/revealed comparison. They show readable content, visible controls and unclipped guides/ink. All 24 captures have native measurement evidence; sampled screenshot review is not an assertion that every PNG received separate visual approval, nor a learner-usability study or pixel-equivalence test.

## Native regression: explicit Quiz content setup

The first unmodified aggregate reproduced a **test-flow defect**: Practice finished on the Word devanāgarī, then `quiz-ink.yml` entered Quiz and asserted `Reveal answer`. Since #142, activity switches intentionally preserve the selected content. Words currently support tracing only, so the app correctly displayed **“Quiz is unavailable for this selection. Choose content in Practice.”** The test still assumed implicit fallback to Alphabet. No learner-facing product failure was demonstrated; manually selecting Alphabet in Practice was the usable workaround for verification.

The repair adds `.maestro/native-layout/start-alphabet-quiz.yml`, called by both Quiz flows before their fresh attempt. It selects Alphabet through the normal picker, asserts the selected character, then enters Quiz and requires Reveal. It does not modify the app, borrow content automatically, inject test state, clear storage, or change selection after an ink checkpoint.

| Interface / regression level | Unfixed evidence | Fixed evidence |
| --- | --- | --- |
| Actual native aggregate: five Practice forms ending on a Word → Quiz ink | [Red JUnit](red/junit.xml): exit 1, `Reveal answer` absent; [failure screenshot](red/quiz-unavailable.png) confirms the expected unavailable selection. Fourteen prior Practice captures pass but the overall run fails. | [Green JUnit](junit.xml): same aggregate exits 0, all 24 captures pass. Explicit picker selection reaches Quiz and the complete non-empty ink/rotation/editing journey passes. |
| Actual native Quiz ink → independent landscape Quiz, using the second caller | Unmodified aggregate did not reach this path; no red native claim for this second caller. It shared the same implicit-selection setup. | Full corrected aggregate reaches both helper callers; the landscape hidden/revealed pair passes with `revealCompared: true`. |
| Maestro YAML syntax | Not a device-behavior test. | `js-yaml` parses the new helper and both changed callers as two-document Maestro flows. |

The already-existing native aggregate is the regression test for the reported failure. It was executed against the unmodified flow before the fix and rerun against the correction. No shallow source-shape assertion or weakened app assertion was added. The original run remains failed; its successful Practice captures are not presented as a passing suite.

## Retained artifacts

- [Raw native captures](captures.json), [compact per-capture summary](capture-summary.json), [JUnit](junit.xml), [runner output](runner.log), [exact runner command/result/cleanup](run.json).
- [Device/system-text metadata](metadata.json), [source hashes](source-sha256.json), [independent cleanup verification](cleanup.json), [validation record](validation.json).
- [Screenshots](screenshots): all **49 PNGs** from the corrected native run, including workspace/report and dedicated ink screenshots. The portrait-return preservation check keeps the report panel open, so this is not one workspace/report pair per capture.
- [Unfixed run](red): exact command/result, failed JUnit/runner output, device metadata, 14 native captures and the decisive failure screenshot.

The generic helper summary leaves `observedFontScale` null; actual scale 1 is established by capture JSON and asserted by the flow. No storage fixture was requested: this is layout/input/rotation evidence, not restart or persistence verification. Runner logs have trailing whitespace/blank lines normalized without altering outcomes.

Full Metro/driver diagnostics remain in `/tmp/alpha-155-ipad-default-20261230` and `/tmp/alpha-155-ipad-default-fixed-20261230`; temporary files may expire. The durable artifacts here retain the original failure, corrected execution, source identity, all capture measurements and corrected-run screenshots.

## Checks, cleanup and remaining scope

`npm run lint` passed without warnings and `npx tsc --noEmit` passed after native execution finished. No Jest or browser execution is claimed for this slice. The native aggregate supplies the red-before/green-after regression and exercises both changed caller paths. Existing application tests were not changed.

Both runs used `native-verify` with `--clone-from E06E9C19-782A-49FF-A849-D4DC71FD98D2 --app-id host.exp.Exponent --flow .maestro/expo-workspace.yaml --start-metro --port 8092 --font-scale 1`, distinct output paths and the existing Expo automation flags. Both task clones were deleted, the source simulator remains shutdown, task Metro stopped, and user Metro PID 61689 still listens on 8081. Only clone sessions received input; original settings/storage were not targeted. A task-created Python bytecode cache was also removed.

This completes the current iPad default-text scenario set. #155 remains open for the wider matrix: regular-iPhone evidence still needs current-source reconciliation, and Android phone/tablet evidence remains unavailable in the recorded project evidence. No new Android inventory, regular-iPhone, browser, enlarged-text or screen-reader run is claimed. Enlarged-text and screen-reader work remain deferred; subsequent Settings/persistence/picker/Flashcards journeys remain separate.
