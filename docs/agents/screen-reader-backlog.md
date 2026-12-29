# Screen-reader work: important and deferred

User decision, 2026-12-21: TalkBack and related screen-reader work matter, but are not a current priority. The user needs to establish how to test TalkBack thoroughly. Record future work; do not implement it until explicitly prioritised. This applies to new findings and existing work, including generic requests to move to the next task.

## Current work

- #124: defer further Quiz accessible-answer work and physical VoiceOver/TalkBack verification. The answer-label change has already been written with automated coverage; preserve it, but do not claim user sign-off, actual speech verification or completion. Keep the issue open in the backlog rather than ready for an agent.
- #129: defer nonvisual stroke instructions and screen-reader learning alternatives. Keep design/testing questions in the backlog.
- #128: defer its screen-reader/assistive-technology testing portion while retaining the separate native device/layout matrix. Keep default-text layout, safe-area, drawing-tool and rotation checks active. Enlarged-text work was subsequently [deferred at very low priority](enlarged-text-backlog.md) by the user on 2026-12-29.

## Deferred observation from #155

On iOS 26.1 / Expo Go 58.0.9 / Maestro 2.14.0, native automation intermittently returned an almost empty hierarchy while the picker was visibly rendered, including after rotation/modal sequences. Screenshots and runner/hierarchy failures are retained with [the #155 evidence](../reviews/issue-155-implementation.md). A [similar upstream Fabric Modal report](https://github.com/react/react-native/issues/58361) exists; this app's root cause is not established. Investigating a documented Maestro snapshot option for ordinary native test execution does not establish VoiceOver behavior or fix/verify screen-reader support. Reader impact and any application-level remedy remain deferred until the agreed testing protocol and explicit prioritisation are in place. Preserve existing accessibility properties.

## Before the user chooses to resume

Record and agree a testing protocol: representative devices and Android/iOS and reader versions; setup and restoration; focus order and spoken labels; navigation and gesture conflicts; actual drawing/erase/clear recovery; hidden Quiz/Flashcard answers; feedback and announcements; relevant alternatives; repeatable scenarios, expected results and evidence. Distinguish automated properties, simulator accessibility-tree observations and real reader use. Any voice/pronunciation question is separate from adding pronunciation learning to the product and must not imply that feature is authorised.

Preserve existing accessibility support. Continue ordinary readability, contrast, target-size and native layout work. Future screen-reader findings should reuse these issues where appropriate and remain deferred, rather than triggering opportunistic implementation or imposing new verification work on unrelated tasks.
