# Devanagari writing practice

The app helps learners practise writing Devanagari characters and Sanskrit words. See the [application data schema](docs/data-schema.md) for fields, relationships and current versus proposed storage formats.

## Language

**Language**:
The language being studied, such as Sanskrit, Pāli, Hindi or Japanese. Different languages can use the same **Script**, and a language can use more than one script.

**Script**:
A system of written signs used to represent a **Language**, such as Devanagari, Hiragana or Katakana. A shared script does not imply shared language content or learning progress.

**Learning Set**:
A defined collection of learning content for a **Language** and **Script**. Hiragana and Katakana are separate, associated learning sets; learning content in one does not automatically establish progress in the other.

**Lesson**:
A grouping of learning content within a **Learning Set**, identified independently of its title and list position. Ordered membership references stable template IDs. The same content can appear in multiple lessons without becoming a different learning item.

**Character Template**:
A selectable entry in a character set for practising a written form, with a guide and an optional authored stroke sequence.

**Guided Tracing**:
Writing practice with a visible character guide and optional stroke-order cues.

**Quiz**:
Writing recall from a prompt, with the guide revealed alongside the learner's drawing after submission.

**Learning-set identity**:
A stable identifier for a language/script content collection, independent of picker categories, lesson position, display text and companion-set correspondences. Current catalog sources explicitly belong to the Sanskrit/Devanāgarī learning set; see [ADR 0002](docs/adr/0002-learning-set-identity.md).


**Activity Pool**:
The eligible Character Templates for one activity within the selected Learning Set and Lesson (or explicit subset). Different activities may have different eligible pools; unavailable activities do not borrow another selection's content. Publication additionally requires the [reviewed operational minimum](docs/agents/lesson-operational-minimum.md).
