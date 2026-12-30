# Operational minimum for published lessons

User decision, 2026-12-30, shared-model interview Q13. This is an agreed design/content-publication requirement; runtime enforcement has not been implemented or verified by recording it.

An ordinary published lesson must contain **at least three distinct reviewed items eligible for each activity it advertises**. Evaluate each activity's actual eligible pool, not the raw number of catalog entries. Review status and required prompts/assets must be satisfied for that activity. Flashcards must also have at least three distinct valid answer choices; three entries with colliding answers do not satisfy the Flashcard minimum.

Three is an **operational minimum**, not a pedagogical recommendation, an ideal lesson size, a mastery threshold, or evidence of learning effectiveness. Content review determines appropriate lesson size and progression above this floor. Existing published content must be audited before enforcement; this decision does not authorise deleting content or changing its identity/progress.

## Smaller pools

An explicitly selected subset, an authoring/development fixture, or a runtime eligibility reduction can produce a smaller pool. Handle it safely without presenting incomplete authored content as an ordinary complete lesson:

- Flashcards use three distinct answer choices when available and two when exactly two distinct valid answers are available. With fewer than two, no recognition question is generated and the activity explains its unavailability for the selection.
- Writing Quiz can use one eligible template for drawing, Reveal and Retry, with Next unavailable because there is no different eligible item. An empty pool does not generate a question.
- Guided Tracing remains available for eligible templates.
- Keep the selected learning set and lesson across activities. Each activity uses its own eligible content; do not silently substitute another lesson, learning set or global Alphabet pool to fill a question or distractors.

The operational minimum applies to ordinary lesson publication. Smaller-pool handling is resilience and explicit-subset support, not permission to publish a one-item lesson as complete or pad it with duplicate items/answers. A future dedicated single-item learning format requires a separate decision.

## Required covering tests for implementation

These cases are requirements, not claims of existing passing coverage:

- Publication validation accepts three distinct reviewed eligible items for every advertised activity, and rejects a lesson where filtering leaves any advertised activity below three.
- Flashcard validation rejects three entries that yield fewer than three distinct valid answer choices, including duplicate prompt/answer cases requiring disambiguation.
- Selected subset/runtime pools of 0, 1, 2 and 3 or more items are handled through the relevant activity interface; Flashcard choices are distinct and limited to the eligible selection.
- A one-template writing Quiz supports drawing, Reveal and Retry, disables Next and never draws from another pool; an empty pool does not generate a prompt.
- Switching activities retains learning set/lesson selection and explains unavailable activities without silently changing pools.
- Repeated lesson membership and lesson moves do not duplicate or reset the same item's progress within its language/learning set.

Coordinate design and implementation in #112/#142, first Hiragana planning #113, and companion learning-set stories #157/#158. Preserve current data and shared workspace/tracer ownership. Product bug fixes require red-before/green-after regressions and relevant checks. Enlarged-text and screen-reader work remains deferred.


## Implementation update — #142, 30 December 2026

Reviewed per-activity publication validation and explicit runtime pool handling are now implemented in `activityPools.ts` and the shared activity rules. Future lesson publication must use that validator; no publishing UI currently exists. Existing activity support is explicitly grandfathered and audited, without inventing a new linguistic review or enabling unreviewed activities. See [the implementation and evidence report](../reviews/issue-142-implementation.md) for interface coverage, native versus simulated evidence and remaining limits. Multi-set progress migration remains #141; current same-set repeated membership/moves have compatibility coverage.
