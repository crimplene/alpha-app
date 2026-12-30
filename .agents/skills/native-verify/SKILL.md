---
name: native-verify
description: Verify affected Alpha app journeys on native devices with Maestro, isolated fixtures and retained evidence. Use for native layout, input, rotation, restart or persistence verification; Jest-only and documentation tasks do not require a device run.
---

# Native verification

This is a project baseline skill. Work from the repository root. Read [AGENTS.md](../../../AGENTS.md), the [native run guide](../../../docs/agents/native-layout-tests.md) and the [Maestro decisions](../../../docs/reviews/maestro-test-decisions.md). Those documents own the platform matrix, launch contract, assertions and deferrals; this skill coordinates execution.

## Choose the evidence

Match the current agreed acceptance criteria to named scenarios and devices. Reuse existing evidence where the relevant code and preconditions are unchanged. Identify which cases need actual native execution and which belong in deterministic Jest tests. Preserve the enlarged-text and screen-reader deferrals; default-text usability remains current. For persistence, establish explicit isolated data and verify stored results across a real restart; a successful UI assertion alone does not prove durability.

Run the read-only preflight first:

```sh
python3 .agents/skills/native-verify/scripts/native_verify.py preflight --platform ios
# Use --platform android for Android inventory.
```

A blocked preflight identifies missing tools, unavailable devices or execution-context restrictions. Use the approved execution context where needed. Check the installed Maestro before considering installation; identify unavailable platform cells honestly. A preflight result is not a native test pass.

## Run an isolated journey

Inspect the current native hierarchy and source labels before writing selectors. Try one short journey before expanding a matrix. Follow rendered readiness/orientation markers and existing assertions; classify bootstrap/selector problems separately from demonstrated product failures. Run heavy native and Jest suites sequentially.

Use the helper to retain command output, JUnit, Maestro artifacts, a summary and any owned Metro log. `--clone-from` creates/boots an iOS clone and removes only that clone afterward. An existing `--device` must already be available and use `--isolated-session` only when the task context establishes a dedicated test session; it is not a substitute for authorization to seed or clear user data. The helper never installs tools, shuts down original devices or stops existing servers.

```sh
python3 .agents/skills/native-verify/scripts/native_verify.py run \
  --platform ios --clone-from <shutdown-test-simulator-id> \
  --app-id host.exp.Exponent --flow .maestro/expo-quiz-ink.yaml \
  --start-metro --port <unused-task-port> --font-scale <expected-scale> \
  --output /tmp/alpha-native-<unique-run>
```

Without `--start-metro`, supply the exact `--expo-url` when the flow needs one; already-loaded flows may omit it. Android managed-Metro runs require an explicit reachable URL: localhost is not automatically the emulator/physical device's host. Expected font scale is only an input; retain the actual app-observed scale separately.

For storage fixtures, optional `--setup-fixture` and `--check-fixture` Python scripts receive `--platform`, `--device`, `--app-id`, `--project-root` and `--artifacts`. Review them against the active [schema](../../../docs/data-schema.md) and isolated target. Setup seeds/captures originals; verification checks exact expected persisted results/original preservation and exits nonzero on failure. Supply such scripts only when required by the journey. Platform-specific storage paths belong in that fixture, not the general runner. Never derive persistence success from the helper's UI result when fixture verification was not performed.

## Finish with evidence

Inspect the summary, JUnit, native captures, screenshots and fixture output before reporting. Zero executed cases, skipped cases, runner errors, failed fixture checks and failed cleanup do not establish a full pass. Keep native execution, detector replay, Jest dimensions, browser checks and user acceptance distinct.

Move the necessary evidence into the established issue report/evidence directory before temporary files expire. Redact sensitive content before sharing. Record device/OS/build, observed text scale/theme, scenario/orientation, runner outcome, original settings/storage preservation and unverified matrix cells. Preserve user-owned servers and settings; the helper cleans only resources it creates. Report any remaining cleanup explicitly. Continue with [finish-task](../finish-task/SKILL.md) when the authorized implementation task is ready for reconciliation.
