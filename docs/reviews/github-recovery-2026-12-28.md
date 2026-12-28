# GitHub connection recovery — 28 December 2026

## Cause isolated and working path

The restricted command context cannot resolve api.github.com or even example.com. Approved normal-network/Keychain execution can see the system resolver, resolve both hosts and complete verified HTTPS. The existing GitHub credential works for repository reads and writes. No re-login, expanded token scope, stored credential, DNS, proxy, firewall, TLS or system permission setting was changed.

On 26 December a fresh approved diagnostic context restored access; on 28 December two authenticated curl/gh probe rounds passed again (curl HTTP 200 and gh returned crimplene/alpha-app, roughly 0.4–0.8 seconds). REST and GraphQL reads and issue creation succeeded. The recovery is the explicit approved execution context, not a claim that updating credentials or a CLI binary repaired DNS. A reusable approval prefix alone does not prove working networking; it also succeeded after recovery and was not established as the cause of earlier failures.

A later #149 close attempt received a TCP connection reset. An independent GraphQL read showed #149 was still OPEN, so it was safe to retry the close without republishing its comment. This transient transport failure is distinct from restricted-context DNS failure. No automatic mutation retries were added.

## Launcher improvement and regression

scripts/github.py now performs a DNS preflight for the project's GitHub API command families before credential lookup or gh dispatch. In a DNS-restricted context it exits immediately with an approved normal-network/Keychain instruction rather than hanging in gh. It does not attempt to change sandbox permissions itself.

The new regression was run against the old launcher: it failed because the launcher dispatched gh despite simulated DNS failure (None returned instead of safe error code 2). After the fix, 10 Python tests pass. They cover fail-fast DNS, no credential read/dispatch on that failure, existing environment/Keychain credential handling, secret-safe errors, argument forwarding, offline/help commands, custom hosts and proxy environments. A configured proxy remains owned by gh because it may resolve the target remotely.

The real restricted command now exits with the actionable message; fresh approved commands successfully created and queried the backlog issues. Existing credential values never entered process arguments, output or files.

## Approval-service interruption

The attempted first issue creation on 26 December was rejected before execution because automatic approval review reached its usage limit. The message explicitly said it was a review failure, not a determination that the action was unsafe. No bypass was attempted. After the user's retry on 28 December, repository state was checked to confirm no duplicate issue had been created, then publication succeeded through the approved path.

## Published backlog

- [#153](https://github.com/crimplene/alpha-app/issues/153), P1 / ready-for-agent: missing required native measurements must fail; first follow-up.
- [#154](https://github.com/crimplene/alpha-app/issues/154), P2 / ready-for-agent: non-empty native Quiz ink through Reveal/rotation; second follow-up.
- [#155](https://github.com/crimplene/alpha-app/issues/155), P2 / needs-triage: focused native device matrix; follows and is natively blocked by #153/#154.

#153/#154 are confirmed children of #127. #155 is a child of #128. The broader #128 priority remains P1, and screen-reader work remains deferred. The issue bodies include architectural ownership and concrete verification/regression requirements. See [the prioritised review record](review-c8eb5dd-backlog.md).

The previously authorised closures of user-verified #127 and #149 were completed on 28 December. Independent GitHub reads confirmed both are CLOSED. The follow-up backlog remains open separately.

Validation: all 10 launcher tests passed, including the regression confirmed failing before the fix. Project lint and TypeScript checks completed successfully with no warnings or errors. No mobile layout or runtime code changed in this recovery.

## Repeat in a future session

1. Run python3 scripts/check-github-connection.py --attempts 2 --timeout 8 in the intended execution context.
2. If DNS is restricted, request approved normal-network/Keychain execution (Codex exec_command sandbox_permissions require_escalated). Do not reset valid credentials or weaken network/TLS settings.
3. Confirm the repository with python3 scripts/github.py repo view --json nameWithOwner.
4. Use scripts/github.py for operations, with --body-file for multiline content. Verify every mutation independently. After an uncertain result, read state/search before retrying.
5. If automatic approval review fails, stop that action and report the exact stated reason; retry only after resolving the review-service problem or receiving guidance.

The detailed standing instruction is [GitHub access in Codex](../agents/github-access.md).
