Published 2026-12-19: https://github.com/crimplene/alpha-app/issues/145#issuecomment-7876595071

Implemented control grouping for #145: compact activity/content context with reflowing activity choices; shared drawing group containing icon+word Pen/Eraser/Clear plus eligible Stroke order; explicit selected/pressed feedback; Previous, Reveal/Retry and Next grouped at the Quiz prompt. Session/ink/guide ownership and alphabet-only Quiz are preserved. Settings/previews/canvas-allocation slices remain #146–#148.

Regression evidence: six rendered-app cases failed on unfixed code for missing grouping/Previous and squeezed enlarged navigation. All 806 tests across 38 suites pass after the production change. Added two more Quiz Reveal+completed-ink rotation cases; final focused iOS/Android run passes 16 cases total. Lint/typecheck pass.

NATIVE VERIFICATION BLOCKED: computer-use native pipe startup failed; app discovery timed out and browser host was unavailable. No native bounds/screenshots or actual default/enlarged portrait/landscape pass is claimed. The dimension/font-scale tests are simulated. Required iPhone/iPad/Android phone/tablet checks remain an acceptance gate, including control/canvas safe areas and rotation after Quiz Reveal. Leave open pending rendered-native verification.

Details: docs/reviews/issue-145-implementation.md and issue-145-evidence/regression-red.txt. Temporary verification Expo session stopped; an independently started expo process was left alone.
