# GitHub command recovery — 20 December 2026

## Completed

- Installed the normal Homebrew GitHub CLI and upgraded it to 2.108.0. It is available at /opt/homebrew/bin/gh on PATH; future work no longer depends on the temporary 2.65.0 binary from January 2025.
- Added scripts/github.py to invoke installed gh with the existing GitHub credential loaded from Git's macOS Keychain helper into the child environment only. It honours pre-existing token environment variables. No token is written to a file or command argument; no access scope was added.
- Documented the launcher as the project issue-tracker entry point. It must still run through approved normal-network/Keychain execution when restricted execution lacks that access.
- Closed #146 and #148 following the user's sign-off and independently confirmed both CLOSED.
- Published the final #146 implementation/verification update: https://github.com/crimplene/alpha-app/issues/146#issuecomment-7886744923.

## Evidence

Restricted execution reproduced failed address lookup and unavailable DNS configuration. Approved normal-network execution returned valid DNS, verified HTTPS connections to github.com/api.github.com and authenticated REST and GraphQL responses. No DNS, proxy, TLS, firewall or permission settings were changed. The GitHub-specific Little Snitch log query returned no relevant entries; it did not establish a firewall cause.

The existing credential works for repository issue reads and writes, but gh auth login --with-token rejects it because it lacks read:org. No new login or broader token was created. Environment-based authentication is supported for headless/scoped-token usage by https://cli.github.com/manual/gh_auth_login. The launcher gives one repeatable entry point for that existing credential rather than ad hoc scripts.

Five fresh-process launcher checks passed: CLI version, REST repository lookup, GraphQL reads of #146 and #148 (CLOSED), and #147 (OPEN). Network reads took approximately 0.4–0.6 seconds. The subsequent #146 comment write succeeded with the new launcher. Six Python tests pass for credential reuse, error/timeout redaction and child argument/environment forwarding. Lint and typecheck pass without warnings.

The intermittent normal-network DNS/transport failures were not captured with sufficient detail to identify their underlying cause. Updating the CLI and fixing its installation/authentication path establishes a supported working setup; it does not prove the old CLI caused those timeouts or that restricted network access has changed. Do not mistake a single timeout for invalid credentials or automatically repeat mutations without checking their result.

## Remaining publication

Publishing the final #148 implementation comment was rejected before execution because automatic approval review hit its usage limit. The stated error explicitly described a review-service failure, not an unsafe action. The issue itself is already confirmed CLOSED. The final comment text is saved in /tmp/148-final-publication.md and docs/reviews/issue-148-pending-comment.md; publication remains unconfirmed.
