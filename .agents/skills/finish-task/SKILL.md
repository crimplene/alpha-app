---
name: finish-task
description: Reconcile an Alpha app task's implemented scope, checks, evidence and authorized issue progress before reporting completion or preparing a commit. Use at task completion; use the separate handoff or close-task workflow when those actions are requested.
---

# Finish the authorized task

This is a project baseline skill. Use the current user decisions, [AGENTS.md](../../../AGENTS.md) and the associated issue's live acceptance criteria. Preserve existing authorization; finishing a task does not itself authorize commit, push, deployment, closure, unrelated issue edits or resuming deferred work.

## Account for the scope

Identify the task's base revision and owned files, including new evidence, scripts and documentation. Preserve changes that belonged to the user or another task. Reconcile older issue wording with the current agreed ADR/scope before deciding what remains. For data changes, revisit compatibility/release expectations under the existing policy rather than silently reinstating superseded migration requirements.

The read-only helper inventories changed and untracked files and checks new text artifacts as well as tracked diffs:

```sh
python3 .agents/skills/finish-task/scripts/completion_check.py --base <task-base> \
  --path <task-file-or-directory> --path <another-task-path>
```

Omitting `--path` inventories the whole tree. Use explicit paths when unrelated changes exist. For already committed work, choose the revision before that work, not HEAD. The JSON is an inventory/whitespace result, not a claim that acceptance, tests or native checks passed. Inspect staged changes separately before an authorized commit; retain relevant new artifacts and keep user-owned files outside the task untouched.

## Reconcile evidence

For each acceptance criterion, identify implemented behavior and its evidence or the concrete remaining gap. Apply the project's regression, fix-or-file, schema and native rules. Keep pure planning, runtime activation, automated tests, native/browser execution and user sign-off separate. Read [native-verify](../native-verify/SKILL.md) when affected behavior requires native checks; documentation or pure-module work does not acquire an unrelated device gate.

Run lint and typecheck as required by AGENTS.md, plus meaningful tests/checks for the affected interfaces. Use focused tests during iteration and the appropriate broader check after the final relevant changes; reuse still-valid results rather than rerunning unchanged full suites as a ritual. Name excluded/broken runner projects and tracked workarounds explicitly. Apply code review when requested or warranted by the change, against the recorded base and current agreed specification. Review any fixes it produces with their required regression evidence.

## Reconcile the issue and report

For issue-based implementation, follow the established [agent workflow](../../../docs/agents/agent-instruction.md), [issue conventions](../../../docs/agents/issue-tracker.md) and [GitHub access path](../../../docs/agents/github-access.md). Complete associated progress updates already authorized by that workflow: summarize behavior, source revision/local state, executed checks/evidence and unresolved blockers. If the request authorized only a local review, prepare the update text instead of publishing it. Re-read before updating so other edits survive; verify the resulting remote state and check it before retrying an uncertain mutation.

Avoid leaving delivered behavior described as missing implementation. Record remaining verification precisely and suggest readiness/dependency/estimate changes supported by it; change them only within the task's authorized scope. Follow the separate [close-task](../../../skills/close-task/SKILL.md) workflow when closure is explicitly requested. A passing subset or committed slice alone does not close an issue or remove a blocker.

The completion summary should state what changed, validation and material gaps, commit/local state, and any task-created resources still running. Link the established report rather than duplicating its diary. Keep release migration/recovery, enlarged-text and screen-reader work deferred as recorded. When a handoff is requested, use the installed handoff skill to update the existing active file with a short continuation account and links.
