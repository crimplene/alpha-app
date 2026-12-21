# GitHub access in Codex

For `crimplene/alpha-app`, use the installed GitHub CLI through the repository launcher:

```sh
python3 scripts/github.py issue view 147 --repo crimplene/alpha-app --json state,title,url
python3 scripts/github.py issue close 146 --repo crimplene/alpha-app
```

Run it through the approved normal-network/Keychain execution path when restricted execution cannot resolve GitHub or read Keychain. An explicit user request to close an issue authorizes the close; confirm its resulting state. Follow the [close-task instructions](../../skills/close-task/SKILL.md).

The launcher invokes `gh` from PATH (installed at `/opt/homebrew/bin/gh` on this machine). It honours an existing GH_TOKEN/GITHUB_TOKEN; otherwise it retrieves the existing github.com Git credential from macOS Keychain and supplies GH_TOKEN only to the child process. It does not persist credentials, put them in arguments, change scopes, or automatically retry mutations. Use `--body-file` for multiline comments.

Do not use the obsolete `/tmp/alpha-spec-cli/gh_2.65.0_macOS_arm64/bin/gh` or recreate ad hoc credential scripts. GitHub CLI 2.108.0 was installed through Homebrew on 2026-12-20. Update the normal installation with Homebrew as needed.

## Authentication

The existing credential successfully reads and updates repository issues, but `gh auth login --with-token` rejects it for missing `read:org`. Preserve the credential's existing access. Use the launcher rather than requesting broader scopes or saving a plaintext token. GitHub supports environment-based authentication for headless/scoped-token use: [official auth guidance](https://cli.github.com/manual/gh_auth_login).

If no existing credential can be read, first distinguish restricted Keychain access from an absent sign-in. Do not print credential-helper output. Do not reset or replace working credentials merely because a request times out.

## Connection diagnosis

```sh
python3 scripts/check-github-connection.py --attempts 2 --timeout 8
```

This compares authenticated curl and gh without printing secrets. It now finds the installed CLI on PATH. Use the same approved execution context as the issue operation.

Restricted execution has reproduced failed host lookup and no available DNS configuration; normal-network execution has shown successful DNS, verified HTTPS and authenticated REST/GraphQL requests. Browser success does not prove that a restricted command has the same access.

Normal-network timeouts were also observed before the permanent setup was installed. Their intermittent transport cause was not isolated. Do not claim an expired credential, firewall block or GitHub outage without evidence. Do not change DNS, proxy, firewall rules, TLS verification or access controls to work around a timeout. If a mutation times out, query its state before retrying, to avoid duplicate comments/issues.

## Verified recovery

On 2026-12-20 the new launcher passed repeated fresh-process REST and GraphQL reads in roughly 0.4–0.6 seconds. #146 and #148 were closed and independently confirmed CLOSED. Six launcher tests cover credential reuse, failure/timeout redaction and argument/environment forwarding. See [the recovery report](../reviews/github-recovery-2026-12-20.md).
