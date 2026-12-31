# Activity availability evidence

Runner output is retained with colour escapes and trailing whitespace removed; assertions/results are unchanged.

See [the implementation report](../../activity-availability.md) for scope, decisions and verification limits. Jest results use simulated native environments; native directories retain actual Maestro execution and rendered measurements.

- [Router regression before the fix](jest-red.txt): five failures for enabled unsupported controls / navigation to `/quiz`.
- [Focused iOS/Android tests](jest-focused.txt): six suites / 224 tests pass.
- [Original native transition failure](native-red/junit.xml), [screenshot](native-red/unavailable-quiz.png) and [runner summary](native-red/summary.json).
- [Compact main native journey](compact-main/junit.xml), [14 captures](compact-main/captures.json), [runner summary](compact-main/summary.json) and [screenshots](compact-main/screenshots). Passed at the first implementation checkpoint; subsequent layout work changes only the sidebar allocation while an availability notice is present. Supported Alphabet Practice/Quiz branches are unchanged.
- [Stroke order native regression](compact-stroke-order-red/junit.xml), [two captures](compact-stroke-order-red/captures.json) and [failure screenshot](compact-stroke-order-red/failure.png): the initial notice allocation leaves the Mātrā landscape Stroke order control outside the safe area.
- [Android preflight](android-preflight.json): blocked because adb is unavailable. No Android native acceptance is claimed.

- [Fixed source-layout journey](compact-sources/junit.xml), [six captures](compact-sources/captures.json), [runner summary](compact-sources/summary.json) and [screenshots](compact-sources/screenshots): Mātrā, Virāma and conjuncts in portrait/landscape pass with the final notice/sidebar width.
- [Full iOS/Android Jest run with coverage](jest-full.txt): 68 suites / 1,168 tests pass.

- [Final compact journey](final-compact/junit.xml), [14 captures](final-compact/captures.json), [analysis](final-compact/analysis.json), [runner summary](final-compact/summary.json) and [screenshots](final-compact/screenshots): pass with the final consistent sidebar width.
- Final router regression: [five expected failures on unfixed App/workspace](jest-red-final.txt), followed by [12 passing tests with the exact fixed source restored](jest-green-final.txt).

- [Final iPad journey](final-ipad/junit.xml), [14 captures](final-ipad/captures.json), [analysis](final-ipad/analysis.json), [runner summary](final-ipad/summary.json) and [screenshots](final-ipad/screenshots): pass.
- [Focused Web app Jest](jest-web-app.txt): one suite / five tests pass; no browser execution is claimed.
- [Device metadata](device-metadata.json) and [final source hashes](source-sha256.json).

- [Final compact landscape Reveal comparison](final-landscape/junit.xml), [two captures](final-landscape/captures.json), [runner summary](final-landscape/summary.json) and [screenshots](final-landscape/screenshots): pass, including `revealCompared: true`.
