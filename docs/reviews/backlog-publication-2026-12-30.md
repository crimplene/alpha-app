# Local backlog publication audit — 30 December 2026

GitHub is the canonical backlog. Reviewed `prompts/prompt.md`, product/offline backlog documents, architecture candidates, UX/colour review manifests and backlog documents, the session handoff, and agreed Maestro actions against all existing GitHub issues (including closed issues). Historical implementation reports and pending-comment files are evidence, not automatically new stories.

## Newly published local stories

| Issue | Story | Local source |
| --- | --- | --- |
| [#160](https://github.com/crimplene/alpha-app/issues/160) | Add native Settings journey with revealed Quiz ink | `docs/reviews/maestro-test-decisions.md, ordered action 2` |
| [#161](https://github.com/crimplene/alpha-app/issues/161) | Verify preference persistence through a real app restart | `docs/reviews/maestro-test-decisions.md, ordered action 3` |
| [#162](https://github.com/crimplene/alpha-app/issues/162) | Add native picker and activity navigation journey | `docs/reviews/maestro-test-decisions.md, ordered action 4` |
| [#163](https://github.com/crimplene/alpha-app/issues/163) | Add native Flashcards answer and navigation smoke journey | `docs/reviews/maestro-test-decisions.md, ordered action 5` |
| [#164](https://github.com/crimplene/alpha-app/issues/164) | Explore Pāli learning content in Devanagari | `prompts/prompt.md: add Pali in Devanagari` |
| [#165](https://github.com/crimplene/alpha-app/issues/165) | Explore future Hindi learning content in Devanagari | `prompts/prompt.md: later add Hindi` |
| [#166](https://github.com/crimplene/alpha-app/issues/166) | Explore Tamil writing and learning requirements | `prompts/prompt.md: add Tamil` |
| [#167](https://github.com/crimplene/alpha-app/issues/167) | Explore Grantha script learning and content scope | `prompts/prompt.md: add Grantha` |
| [#168](https://github.com/crimplene/alpha-app/issues/168) | Explore Korean Hangul recognition and writing | `prompts/prompt.md: initially consider Korean Hangul` |
| [#169](https://github.com/crimplene/alpha-app/issues/169) | Explore Greek recognition and writing requirements | `prompts/prompt.md: initially consider Greek` |
| [#170](https://github.com/crimplene/alpha-app/issues/170) | Explore Cyrillic script learning and language scope | `prompts/prompt.md: initially consider Cyrillic` |
| [#171](https://github.com/crimplene/alpha-app/issues/171) | Review additional future writing-system candidates | `prompts/prompt.md: Latin, Old Norse, Hebrew, Thai, Bengali, Tibetan` |
| [#172](https://github.com/crimplene/alpha-app/issues/172) | Review and extend common Devanagari conjunct practice coverage | `prompts/prompt.md, 2026-12-28: extend practices to all common conjunct consonant groups` |
| [#173](https://github.com/crimplene/alpha-app/issues/173) | Plan a reviewed 100-word Sanskrit yoga practice collection | `prompts/prompt.md, 2026-12-28: top 100 common Sanskrit yoga words` |
| [#174](https://github.com/crimplene/alpha-app/issues/174) | Reassess historical web guide alignment report | `prompts/prompt.md` historical web TODO |

All new issues carry `needs-triage`. #160–#173 carry `enhancement`; native journeys #160–#163 retain P2 as follow-on verification work. #174 carries `bug` to identify the reported issue, but explicitly requires current reproduction; this audit does not establish a current defect. Future language/content explorations have no invented delivery priority and are not `ready-for-agent`.

## Existing stories reconciled

- Separate Hiragana #157, Katakana #158 and Modern Standard Arabic #159 were already published during this session; each now carries `enhancement` and `needs-triage`. #157 remains blocked by #112/#113 and #158 by #112. Shared-model differences and implementation options remain in their stories and #112.
- Product explorations #106–#120, UX findings #121–#142, composition/Word Quiz #143/#144 and colour/native follow-ups #149–#156 already exist; no duplicate stories were created.
- The old architecture proposals are covered by existing issues, including #16–#19, #25–#27, with their delivered work kept closed. Historical source descriptions are not proof those proposals remain unimplemented.
- Native workspace/default-text continuation remains #155 under #128. The four new native journey stories are separate ordered follow-ups; publication does not mean implementation or execution.
- Additional language requirements remain exploration. Kana is the initial additional writing-system work. Do not require completed designs for all candidates before the first Kana slice.

## Decisions preserved

Enlarged-text and screen-reader implementation/verification remain deferred. #121/#122/#156 remain outside `ready-for-agent`; no screen-reader issue was promoted or closed. Default-text readability, target sizes, safe areas and native ink/rotation checks remain active. No app code, dependencies, issue closure or native/browser execution is part of this publication audit.
