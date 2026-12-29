Read Agents folder and the issue's acceptance criteria.

Read only the architectural documentation and source files relevant to this issue.

Follow existing architectural patterns.

Implement the changes using TDD.

Maestro is installed and available for native end-to-end tests. Resolve its executable in the current session; do not assume it is missing or reinstall it without checking. Follow [the native run guide](native-layout-tests.md) and the agreed [Maestro decisions and actions](../reviews/maestro-test-decisions.md). Keep Jest for deterministic logic and failure permutations; use Maestro for the agreed native journeys. Report actual execution separately from authored flows.

Run the relevant tests.

Avoid unrelated refactoring.

Report any architectural concerns separately.

Update the issue with implementation progress and outstanding concerns.
