# Product exploration backlog

Published in [product exploration #105](https://github.com/crimplene/alpha-app/issues/105), with grouped child issues #106–#120. GitHub is the canonical backlog. The UX review (#106) is ready to start; the remaining items require further exploration or design before implementation.

## Kana pronunciation support

Tracked in [#115](https://github.com/crimplene/alpha-app/issues/115).

Explore optional pronunciation support for hiragana and katakana after the initial recognition-and-writing experience. Determine the learner goal, recording sources and quality, accessibility alternatives, content scope, and delivery requirements. Audio is outside the initial Kana scope.

## Kana vocabulary learning

Tracked in [#116](https://github.com/crimplene/alpha-app/issues/116).

Explore vocabulary as a separate extension to initial Kana recognition and writing. Determine learner goals, vocabulary selection, meanings and prompts, progression, and how vocabulary activities relate to the existing learning experiences. Vocabulary is outside the initial Kana scope.

## Agreed UX review scope

Tracked in [#106](https://github.com/crimplene/alpha-app/issues/106), with learner study planning in [#107](https://github.com/crimplene/alpha-app/issues/107).

Review iPhone and Android as primary experiences and iPad for appropriate layout and interaction. Web is excluded from this review. Assess learning effectiveness, usability, visual design, and accessibility across complete learner journeys. Include portrait and landscape, enlarged text, light and dark themes, and accessibility checks; distinguish inspection, automated checks, and real-device evidence.

Design primarily for adult beginners without assumed linguistic terminology. Explore optional contextual guidance that can be dismissed and reopened. Produce prioritised findings and sketches or prototypes for substantial interaction changes before implementation. Conduct the review before Kana design.

### Engineering outcomes

The UX review also includes an architectural review, measured statement/branch/function/line coverage with meaningful test gaps, and a concrete plan to remove confirmed redundant code, assets, dependencies and tests in the selected implementation chunks. Assess how UX recommendations and Kana affect existing boundaries. Verify dynamic and configuration references before removal; coverage percentages do not substitute for native or learner evidence.

### Learning goals and review tasks

| Goal | Review task | Evidence to record |
| --- | --- | --- |
| Understand what to practise | Ask a beginner to select a character group and start practising without instructions. | Completion, hesitation, mistaken selections, and explanation of the selected content. |
| Understand stroke starts and direction | Ask the learner to find stroke guides and explain where each stroke begins and proceeds on a simple and a complex template. | Discovery, interpretation errors, and overlap or legibility problems. |
| Distinguish tracing from recall | Ask the learner to practise with a guide, switch to Quiz, draw from the prompt, and reveal the expected form. | Understanding of each experience and whether the reveal helps comparison. |
| Recover while drawing | Ask the learner to erase part of a drawing, resume drawing, clear it, and move to another character. | Tool-state comprehension, accidental loss, control reachability, and recovery. |
| Understand progress and the next step | Ask the learner to complete Flashcard answers and explain their feedback, progress, and what to practise next. | Correct interpretation, uncertainty, and unsupported expectations about writing mastery. |
| Use optional help independently | Ask the learner to dismiss guidance, continue, and reopen an explanation when needed. | Discoverability, interruption, terminology comprehension, and access to help. |
| Access the same learning journeys | Repeat representative tasks with enlarged text, relevant assistive technology, both themes, and rotation on the agreed native devices. | Barriers, clipped or unreachable controls, reading order, contrast, and alternatives to gestures. |

Establish baseline observations before selecting measurable improvement targets. Report task completion, assistance required, errors, and learner explanations; do not infer learning effectiveness from speed alone. Clearly separate inspected findings, automated or simulated checks, and observed device tasks.

Propose a small beginner learner-testing plan. Immediate recognition and unaided writing checks can assess understanding after practice; delayed checks are required to investigate retention. Define participants, content, timing, and success criteria before running that study. Retention benefits remain hypotheses until supported by evidence.

The first deliverable is a prioritised review and proposed experiments. Implementation follows user agreement on selected changes, in small verifiable chunks.

## Agreed Kana direction

Support recognition and writing with romanised prompts. Plan hiragana and katakana with progressively introduced combinations and small forms; validate the first implementation with a small hiragana group. Extract common concepts incrementally from Devanagari and Kana, revisiting abstractions as additional writing systems reveal requirements.


## Published language and content follow-ups — 2026-12-30

GitHub remains canonical. See the [publication audit](reviews/backlog-publication-2026-12-30.md) for sources, labels and scope.

- [#157](https://github.com/crimplene/alpha-app/issues/157): Hiragana, and [#158](https://github.com/crimplene/alpha-app/issues/158): Katakana — associated but separate learning sets.
- [#159](https://github.com/crimplene/alpha-app/issues/159): Modern Standard Arabic; distinguish language and Arabic script requirements.
- [#164](https://github.com/crimplene/alpha-app/issues/164): Explore Pāli learning content in Devanagari.
- [#165](https://github.com/crimplene/alpha-app/issues/165): Explore future Hindi learning content in Devanagari.
- [#166](https://github.com/crimplene/alpha-app/issues/166): Explore Tamil writing and learning requirements.
- [#167](https://github.com/crimplene/alpha-app/issues/167): Explore Grantha script learning and content scope.
- [#168](https://github.com/crimplene/alpha-app/issues/168): Explore Korean Hangul recognition and writing.
- [#169](https://github.com/crimplene/alpha-app/issues/169): Explore Greek recognition and writing requirements.
- [#170](https://github.com/crimplene/alpha-app/issues/170): Explore Cyrillic script learning and language scope.
- [#171](https://github.com/crimplene/alpha-app/issues/171): Review additional future writing-system candidates.
- [#172](https://github.com/crimplene/alpha-app/issues/172): Review and extend common Devanagari conjunct practice coverage.
- [#173](https://github.com/crimplene/alpha-app/issues/173): Plan a reviewed 100-word Sanskrit yoga practice collection.
- [#174](https://github.com/crimplene/alpha-app/issues/174): historical web guide-alignment triage, separate from native UX scope.

Shared-model options and per-set differences feed #112. Future explorations are `needs-triage`, not approved implementation. Existing enlarged-text and screen-reader deferrals supersede historical verification language above. Native journey follow-ups #160–#163 are under #128, separate from #155.
