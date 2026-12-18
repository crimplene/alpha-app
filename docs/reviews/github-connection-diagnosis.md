# GitHub connection diagnosis — 18 December 2026

The earlier intermittent `error connecting to api.github.com` could not be reproduced during this diagnostic session. No root-cause fix is claimed.

Observed facts:

- The restricted sandbox previously failed DNS resolution for api.github.com. Approved commands outside it can connect. Browser access is a separate execution environment.
- No HTTP/HTTPS/ALL_PROXY/NO_PROXY environment variables or macOS proxy configuration were present in the checked environment.
- curl reached GitHub using valid TLS (verification result 0); DNS resolved api.github.com and an authenticated request to this repository returned HTTP 200.
- The CLI is an arm64 `gh` 2.65.0 binary under `/tmp/alpha-spec-cli/gh_2.65.0_macOS_arm64/bin/gh`; it is not on PATH. CLI age is a maintenance concern, not a demonstrated cause.
- Bare gh has no configured login and GH_TOKEN/GITHUB_TOKEN are unset by default. Existing workflows supply GH_TOKEN from the credential helper. Calling bare gh without that step produces a distinct authentication-setup error, not the previously reported connection error.
- Credential retrieval completed in roughly 0.04–0.06 seconds and the credential worked. No credential was displayed or saved.
- Fifteen consecutive authenticated CLI read checks passed: explicit-URL REST, relative REST, GraphQL repository lookup and the original shell command pattern. Sample requests completed in roughly 0.3–0.6 seconds. REST/GraphQL alone is therefore not an established explanation for the historical intermittency.
- The earlier automatic-approval usage-limit failure was a separate tool execution failure: the command was not run. Do not confuse it with a GitHub outage or bypass approval checks.

Run the saved read-only diagnostic when a failure recurs:

```sh
python3 scripts/check-github-connection.py --gh /tmp/alpha-spec-cli/gh_2.65.0_macOS_arm64/bin/gh
```

Run it using the approved network/credential execution path when the sandbox blocks access. It obtains an existing token via environment or the credential helper, holds it only in memory, compares curl and gh against the same authenticated repository endpoint, records timing and returns nonzero on failure. It does not change accounts, credentials, permissions, DNS, proxy settings or certificate validation. It does not write to GitHub.

Interpretation: both network clients failing suggests checking the shared network/DNS path; curl succeeding while gh fails narrows investigation to the CLI execution path; a 401/403 or missing-credential result is an authentication/authorisation case rather than proof of a DNS failure. Preserve the diagnostic output and timestamp before retrying. A successful later retry does not establish the cause of a previous failure.

No new app regression or source-code fix is involved. The diagnostic is an environment probe; external-network availability is not a deterministic application unit test.
