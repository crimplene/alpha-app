# Regular iPhone normal-text evidence — 30 December 2026

Source revision: `fb38fca`. The existing `.maestro/expo-workspace.yaml` aggregate passed unchanged: **exit 0, one successful case, 24 native captures, zero layout errors**, in 465.096 seconds. Application code, test flows, dependencies and schema are unchanged. The native execution slice added evidence/documentation only. A subsequent user-requested tracker wrap-up closed #155 after moving Android to open sub-issue #178; no commit or push was performed.

## Normal text and target

Actual **iPhone 16e simulator**, iOS 26.1 (23B86), Expo Go 58.0.9, Maestro 2.14.0, light theme. Logical dimensions: **390×844 portrait / 844×390 landscape**. All 24 captures report actual RN font scale **1**, meaning normal 1× text in this run.

The raw iOS system category is named `large`. The user asked to reduce text to normal; native capture readback confirmed it was already at normal 1×, so no reduction or system-setting change was necessary. Reports use “normal (1×)” and retain the raw category only for reproducibility. This is not an enlarged-text run. The generic runner summary leaves `observedFontScale` null; actual scale is established by native capture JSON and checked by the flow, independently of its expected input.

## Executed scenarios

| Scenario | Actual native result | Canvas dimensions |
| --- | --- | --- |
| Practice: Alphabet a, Mātrā kḹ, Virāma kh, conjunct kṣa | Each passes in portrait and landscape | 342×342dp portrait; 280×280dp landscape |
| Practice: long Word devanāgarī | Both orientations pass; native draw/erase/continue/Clear counts **2 → 1 → 2 → 0** | 342×457dp portrait; 467×280dp landscape |
| Quiz ink: `alphabet:śa` | Hidden, two native strokes, Reveal comparison, portrait → landscape → portrait with exact guide-relative preservation, erase, continue, Clear; counts **0 → 2 → 2 → 2 → 2 → 1 → 2 → 0** | 342×342dp portrait; approximately 206.33×206.33dp landscape |
| Independent landscape Quiz: `alphabet:ha` | Fresh hidden checkpoint and Reveal comparison pass; empty ink in this independent pair | Approximately 206.33×206.33dp before and after Reveal |

Every capture passes the unchanged required-label, clipping, overlap, native safe-area and 120dp canvas-floor checks. Both Reveal comparisons have `revealCompared: true`. The existing explicit Alphabet setup handles the Word-to-Quiz transition without changing app activity eligibility or switching content during the ink-preservation sequence.

Seven sampled workspace screenshots were visually reviewed: Mātrā portrait, Word portrait/landscape, Quiz portrait Reveal, revealed ink in landscape, and landscape hidden/revealed comparison. They show readable content, visible controls and unclipped guides/ink. All 24 captures have actual native measurement evidence; sampled visual review does not assert separate approval of every PNG or establish learner usability/pixel equivalence.

## Artifacts and validation

- [Raw captures](captures.json), [per-capture summary](capture-summary.json), [JUnit](junit.xml), [runner output](runner.log), [exact command/result/cleanup](run.json).
- [Device/text metadata](metadata.json), [source hashes](source-sha256.json), [validation record](validation.json), [independent cleanup](cleanup.json).
- [All 49 corrected-flow screenshots](screenshots), including reports, unobscured workspaces and dedicated ink screenshots. The return-to-portrait ink check keeps the report open; there is not a separate workspace/report pair for every capture.
- [Current read-only Android preflight](android-preflight.json): Maestro 2.14.0 available, **blocked because `adb` is unavailable**, no Android target enumerated. This is not Android execution or a layout failure, and no toolchain was installed.

`npm run lint` passed without warnings and `npx tsc --noEmit` passed after native execution finished. No product/test-flow defect was found, so no new regression test or Jest execution was needed. No browser or simulated-dimension execution is claimed. Runner-log trailing whitespace/blank lines were normalized without changing results.

Full Metro/driver diagnostics remain in `/tmp/alpha-155-iphone-default-20261230`; temporary files may expire. The durable files here retain all measured captures, screenshots, source identity and runner outcome.

## Cleanup and remaining scope

The helper ran with `--clone-from D67F4DEA-8264-4B2E-816E-0F000A84EB65 --app-id host.exp.Exponent --flow .maestro/expo-workspace.yaml --start-metro --port 8092 --font-scale 1` and the existing Expo automation flags. No storage fixture was used; this is not restart/persistence verification. Only the clone received app input. It was removed, the original regular iPhone remains shutdown, task Metro stopped, and user Metro PID 61689 still listens on 8081. [Independent cleanup verification](cleanup.json) confirms this.

Alongside the retained compact and current iPad evidence, this completes the named iOS normal-text scenario sets. The user subsequently requested wrapping #155 and retaining Android until available: #155 is now CLOSED, with detailed Android phone/tablet verification in [OPEN native sub-issue #178](https://github.com/crimplene/alpha-app/issues/178), blocked on tools/targets and outside `ready-for-agent`. The existing user-reported Android manual checks lack model/OS/exact scale/artifacts and do not populate those cells. Enlarged-text and screen-reader work remain deferred under #128/#156; neither was executed or marked passed. Settings, preference restart, picker/navigation and Flashcards journeys remain separate follow-ups.
