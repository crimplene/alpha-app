# Build a form — product idea

Tracked in [#143](https://github.com/crimplene/alpha-app/issues/143).

Part of #105

Group: Learning experience / writing systems and content.
Status: exploratory product idea, not an approved implementation or a fourth top-level mode. No delivery priority is implied.

## Idea
Let learners select or arrange meaningful components to produce a written form, with feedback explaining the combination. This explores understanding composition alongside Guided Tracing, writing recall and recognition. Start as a lesson activity/prototype before deciding whether a new top-level mode is justified.

## Applicability
- Devanagari: consonant plus vowel sign, or reviewed consonant combinations; for example क + ि produces कि. Display position must not be confused with input/character order.
- Kana: reviewed small-kana combinations and voicing-mark activities; for example き + ゃ gives きゃ. This is not the same assembly rule as Devanagari.
- Hangul: initial consonant and vowel, with an optional final consonant, arranged into a syllable block. Unicode describes these distinct roles: https://www.unicode.org/faq/korean.html .
- Arabic: potential activities about joining context and appropriate forms; not arbitrary concatenation of independent glyph pictures. See https://unicode.org/versions/Unicode17.0.0/core-spec/chapter-9/ .
- Other systems may support relevant diacritic or form-combination activities, but eligibility and learning value must be established per system. Do not force every alphabet or character into this activity.

## Architectural view
Explore a shared activity interface for component selection/arrangement, prompts, attempts and feedback, with writing-system-specific content, valid combinations, ordering/spatial rules and reviewed expected output supplied separately. Distinguish Unicode encoding, visual shaping and pedagogical components. Reuse stable content IDs; define how attempts/progress relate to existing recognition and writing records rather than inferring mastery. Keep content packages independent of base interaction, in line with #112/#114. Do not build a universal rule engine before a concrete first slice.

## Questions before implementation
Which learning objective and writing system should validate the first slice? Supply components or ask for recall? Tap-to-select, accessible arrangement or another interaction? How to handle distractors/invalid combinations? What explanatory feedback and progress are meaningful? Is it a lesson activity or a separately justified mode? How will content be reviewed?

## Verification
Pilot with adult beginners using neutral tasks. Review linguistic correctness per writing system. Test single-pointer and assistive-technology operation, RTL/spatial arrangements where relevant, small/empty eligible content sets, and native default/enlarged text/orientation. Separate immediate task success from evidence of lasting learning. No efficacy claim or implementation is approved by this idea.
