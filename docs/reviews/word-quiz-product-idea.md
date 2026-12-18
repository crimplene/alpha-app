# Word Quiz — vocabulary product idea

Tracked in [#144](https://github.com/crimplene/alpha-app/issues/144).

Part of #105

Group: Learning experience / vocabulary
Status: exploratory product idea; not approved implementation or an expansion of the current alphabet Quiz.

## Goal
Explore a word Quiz that helps beginners build vocabulary: connect a written word with its meaning and recall it over time. The idea arose while reviewing long-word Practice mockups. Current Quiz is alphabet-only; words in the mockup's Quiz were an error, not existing functionality.

## Explore
- Meaning-to-word recall, word-to-meaning recognition, and optionally writing a word from a meaning prompt. Simply copying a romanised word is writing/reading practice and does not by itself demonstrate vocabulary knowledge.
- Start with a small, reviewed set of Sanskrit words already present in Devanagari Practice. Assess applicability to future writing systems/languages, including Kana; coordinate #116 rather than duplicating its future Kana content scope.
- Decide translation/meaning language, multiple meanings, contextual usage, distractors, feedback, review scheduling and progression. Pronunciation remains a separate future capability.
- Decide whether this is a Quiz lesson type within existing navigation, rather than adding another top-level mode.

## Architectural view
Keep word identity, language, written form, transliteration and meaning distinct from vector drawing artwork. Reuse shared workspace, prompt/reveal/attempt transitions and content delivery where appropriate; retain vocabulary-specific assessment/progress separately from handwriting recall and character recognition. Do not extend the alphabet pool implicitly or equate script with language. Coordinate #112, #114 and #116 as the requirements become concrete.

## Verification before implementation/sign-off
- Clarify the intended vocabulary outcome, first content set and task design with learners; review linguistic accuracy.
- Prototype actual long words in portrait/landscape and enlarged text. Keep prompts/answers readable without splitting words arbitrarily, and keep the canvas usable when writing is part of the task.
- Verify hidden-answer behaviour, accessible prompts/feedback and usable controls on iOS/Android. Add behavioural coverage for pool eligibility, prompt/answer leakage, scoring/review and persistence once specified; every bug fix requires a red/green regression.
- Evaluate delayed meaning recall separately from usability and immediate quiz accuracy; make no vocabulary-learning efficacy claim without evidence.

Open product decisions remain unresolved. No production changes are requested by this issue.

