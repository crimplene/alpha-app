# Screen-reader work: important and deferred

User decision, 2026-12-21: TalkBack and related screen-reader work matter, but are not a current priority. The user needs to establish how to test TalkBack thoroughly. Record future work; do not implement it until explicitly prioritised. This applies to new findings and existing work, including generic requests to move to the next task.

## Current work

- #124: defer further Quiz accessible-answer work and physical VoiceOver/TalkBack verification. The answer-label change has already been written with automated coverage; preserve it, but do not claim user sign-off, actual speech verification or completion. Keep the issue open in the backlog rather than ready for an agent.
- #129: defer nonvisual stroke instructions and screen-reader learning alternatives. Keep design/testing questions in the backlog.
- #128: defer its screen-reader/assistive-technology testing portion while retaining the separate native device/layout matrix. Do not silently abandon layout, enlarged text, safe-area, drawing-tool or rotation checks.

## Before the user chooses to resume

Record and agree a testing protocol: representative devices and Android/iOS and reader versions; setup and restoration; focus order and spoken labels; navigation and gesture conflicts; actual drawing/erase/clear recovery; hidden Quiz/Flashcard answers; feedback and announcements; relevant alternatives; repeatable scenarios, expected results and evidence. Distinguish automated properties, simulator accessibility-tree observations and real reader use. Any voice/pronunciation question is separate from adding pronunciation learning to the product and must not imply that feature is authorised.

Preserve existing accessibility support. Continue ordinary readability, contrast, target-size and native layout work. Future screen-reader findings should reuse these issues where appropriate and remain deferred, rather than triggering opportunistic implementation or imposing new verification work on unrelated tasks.
