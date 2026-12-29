# Enlarged system text: very low priority backlog

User decision, 2026-12-29: **enlarged-text work is deferred at very low priority**. Preserve existing support and evidence, but pause further enlarged-text implementation, exploration and device-matrix expansion. Resume only when the user explicitly prioritises it; a generic request for the next task does not authorise selecting this work.

## Current scope

- #156: enlarged Quiz writing-space work is paused in the backlog. Retain the implementation, findings and native captures for future review; do not close it as fully verified.
- #121 and #122: enlarged landscape activity readability and enlarged Quiz prompt/answer layout belong in the same very low priority backlog. Remove them from `ready-for-agent`.
- #155 and #128: defer their enlarged-text portions. Keep ordinary default-text native layout, safe-area, touch-target, ink and rotation verification separate and active. Do not downgrade these broader issues wholesale.
- Use the repository's lowest existing priority, `priority:P3`, for the focused enlarged-text issues. Keep unresolved work open; deferred does not mean fixed or verified.

Enlarged-text checks are no longer a current completion gate for unrelated work. This supersedes the enlarged-text portions of earlier verification instructions and acceptance criteria. Existing text scaling must remain supported; this decision does not authorise capping fonts, removing accessibility behavior, discarding current work or weakening assertions.

Default-text readability, contrast, ordinary touch targets, safe areas and rotation/ink correctness remain current requirements. [Screen-reader work](screen-reader-backlog.md) remains separately deferred under its earlier decision.

## Preserved evidence

The [#156 report](../reviews/issue-156-implementation.md) and [session handoff](../../agents/session-handoff-001.md) retain implementation status, failures and partial coverage. The final compact iPhone SE3 enlarged Quiz journey completed with eight passing captures and exit 0, including Reveal, both rotations, erase, continued drawing and Clear. Guided Tracing had six passing captures. These results do not establish the unfinished default-text or full device matrix, nor justify closing the deferred issues.
