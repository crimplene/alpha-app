# GitHub access in Codex

For `crimplene/alpha-app`, use GitHub CLI for issue work. An explicit request to close an identified issue authorizes the close. Follow the [close-task skill](../../skills/close-task/SKILL.md) and confirm the resulting issue state. Use an existing approved execution path when available.

## Set up read-only queries

Install `gh` on your PATH and run `gh auth login` in your terminal. Keep the credential in macOS Keychain. If the Codex sandbox blocks Keychain access, allow the specific issue query commands to run outside the sandbox.

In a local Codex setup that supports command rules, add the following to `~/.codex/rules/default.rules` and start a new session. The commands must match the configured argument order.

```python
prefix_rule(
    pattern = ["gh", "issue", "list", "--repo", "crimplene/alpha-app"],
    decision = "allow",
)
prefix_rule(
    pattern = ["gh", "issue", "view", "--repo", "crimplene/alpha-app"],
    decision = "allow",
)
```

```sh
gh issue list --repo crimplene/alpha-app
gh issue view --repo crimplene/alpha-app 37
```

These prefixes cover issue queries. An issue close requires a write-capable credential and its own execution approval if the sandbox blocks access. Managed permission policies may control whether local rules apply. [Codex command rules](https://developers.openai.com/codex/rules) · [GitHub CLI setup](https://docs.github.com/en/github-cli/github-cli/quickstart)

## Alternative for commands that stay inside the sandbox

Allow network access to GitHub and supply `GH_TOKEN` to the process through a secret manager. Scope a fine-grained token to `crimplene/alpha-app`, with **Issues: read** for queries or **Issues: write** if it must close issues. Keep the token out of the repository, rules files, and command output. [Codex sandbox and network controls](https://developers.openai.com/codex/agent-approvals-security) · [GitHub CLI environment variables](https://cli.github.com/manual/gh_help_environment) · [GitHub issue permissions](https://docs.github.com/en/rest/issues/issues#update-an-issue)


## Connection diagnosis confirmed 2026-12-20

In the restricted execution context, host lookup failed and `scutil --dns` reported no available configuration. The same checks with approved normal-network execution showed a reachable resolver; authenticated curl returned HTTP 200 and `gh api` returned the correct repository in under a second. Existing Keychain credentials worked. Browser access does not demonstrate that a restricted CLI process has equivalent network access.

When a GitHub query times out, run `scripts/check-github-connection.py` through the approved normal-network execution path before changing authentication. Use that path for authorized issue operations if restricted DNS/Keychain access fails. Keep credentials in memory and out of command arguments, logs and files. Do not change DNS, disable certificate checks, rotate credentials or request a fresh sign-in based only on a timeout. Earlier normal-network attempts also timed out intermittently; this successful probe does not establish a permanent fix for all network interruptions.
