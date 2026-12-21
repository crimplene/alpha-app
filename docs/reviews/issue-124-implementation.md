# #124 — meaningful accessible Quiz answers

DEFERRED BACKLOG by user decision, 2026-12-21. The code below was already written; further implementation and screen-reader verification are paused until explicitly prioritised. No user verification or completion is claimed. See docs/agents/screen-reader-backlog.md.

The revealed Quiz vector now has the accessible name `Devanāgarī answer: <written form>, <romanised name>`, derived from the same Character Template as its visible artwork and prompt. No new pronunciation model, synthetic phonetic description, language setting, automatic announcement or parallel content source was added. CharacterPreview continues to remove the label and SVG and hide the answer from accessibility before Reveal and after Retry/Next/Previous. Visual layout is unchanged.

## Evidence

- Before the fix, the Android App-interface regression failed because the expected complete answer label was absent (the existing label was only Devanāgarī answer). After the fix it passes in both native Jest projects.
- The test enters Quiz from Practice Words to guard against using the Practice selection. It derives each expected form from the Quiz's own Alphabet template, checks the complete revealed name, and checks hidden accessibility properties and absent SVG after Retry, Next and Previous, including queries that include hidden elements.
- Full suite: 902 tests in 44 suites pass across iOS, Android and Web projects. Lint/typecheck and git diff --check pass. These tests inspect rendered interfaces/accessibility props, not screen-reader speech.
- Native iPhone 16e Simulator / iOS 26.1: before Reveal, no answer element; after Reveal, accessibility tree reports `Devanāgarī answer: च, ca`; Retry removes it. No layout changes or settings changes were made for this slice.
- Physical VoiceOver/TalkBack pronunciation, focus and announcements remain unverified. No native Android/tablet or interactive browser check was performed. Simulator accessibility-tree content does not certify actual speech or learning effectiveness.

## User verification

On an iPhone with VoiceOver or Android with TalkBack:

1. Enter Quiz and navigate its controls before Reveal. The answer must not be available or spoken.
2. Reveal, then focus the revealed character. Confirm the answer name includes the actual Devanāgarī form and romanised name, rather than only the generic label. Check the pronunciation is useful with the device's configured voice.
3. Retry, then repeat with Next and Previous. Each fresh/returned question must hide its answer until Reveal.

Record actual speech/focus findings separately from the automated checks. #124 remains open for verification.

The user deferred all current and future TalkBack/screen-reader work on 2026-12-21. The verification steps above are retained as backlog material, not a current testing request. A thorough testing protocol must be agreed before resuming.
