# GitHub and Simulator connection diagnosis — 19 December 2026

## Results

GitHub authenticated access is working again. The existing read-only diagnostic passed three consecutive requests, with both curl HTTP 200 and gh returning crimplene/alpha-app (roughly 0.4–0.7 seconds). Credentials were already available from Keychain; no credential, DNS or TLS settings were changed. Earlier failures included an explicit DNS resolving timeout. The transient DNS failure is no longer reproducing; its underlying network cause is not proven fixed.

Completed the previously authorised #125 close and confirmed CLOSED. Published the queued #145 implementation comment: https://github.com/crimplene/alpha-app/issues/145#issuecomment-7876595071. This publication reports blocked native verification, not completion of the native acceptance matrix.

The Apple Simulator is already running. `xcrun simctl list devices booted` confirms iPhone 16e / iOS 26.1 is Booted. Starting another Simulator is not the missing operation.

## Computer-use failure

The documented `cua.getState()` repeatedly returns empty native/browser inventories, with app discovery timed out and browser access host unavailable. Resetting the JavaScript session did not recover it.

The existing SkyComputerUseService process was listening on its expected protected Unix socket. A targeted TERM/relaunch of only the helper (not ChatGPT, VS Code or Simulator), followed by another fresh JavaScript session, did not recover discovery. The new helper process and socket were confirmed. Both helper app and bundled node runtime pass strict code-signature verification.

Targeted macOS unified logs report `Sender process is not authenticated`, including timestamps before the helper restart. Requests reach the helper but are rejected at session/process authentication. This is more specific than the timeout symptom; it is not evidence that Simulator is unavailable or that the user needs new Screen Recording/Accessibility grants.

Process inspection shows the current node_repl tool servers owned by the Codex runtime in the VS Code extension, while the desktop helper belongs to ChatGPT. This is a possible session-registration mismatch; it does not prove that all IDE computer-use integrations are unsupported. A kernel reset and helper restart alone do not establish a fresh authenticated desktop session.

No authentication checks were disabled, socket permissions widened, tokens fabricated/copied, signatures altered or alternative UI automation used to bypass the rejection. No app data was erased. The still-open Simulator was preserved.

## Recovery requiring a fresh host session

Reopen/resume this project conversation in the ChatGPT desktop app to establish a fresh desktop computer-use session, then retry the documented inventory and Simulator selection. If the user is continuing through VS Code, reload its Codex session after the desktop app reconnects. This is a recovery step to verify, not a claimed successful fix. Restarting the active Codex host from inside the same session would interrupt that session, so the helper-only restart was the limit of automated recovery here.

Official setup reference: https://learn.chatgpt.com/docs/computer-use — Computer Use is configured in the desktop app; use existing app approvals. Do not reset macOS privacy permissions or disable authentication as a generic workaround.

Once `cua.getState()` lists apps and `cua.getApp('com.apple.iphonesimulator')` returns the live window, complete #145's native checks from docs/reviews/issue-145-implementation.md: compact portrait/landscape, default/enlarged text, Guided Tracing and Quiz Reveal, completed ink rotation, operable Pen/Eraser/Clear and safe-area bounds. No native checks should be marked passed until that evidence exists.

## Repeatable GitHub check

`python3 scripts/check-github-connection.py --gh /tmp/alpha-spec-cli/gh_2.65.0_macOS_arm64/bin/gh --attempts 2 --timeout 8`

This intentionally prints only credential availability/timing and redacted transport results; it does not persist credentials.


Recovery confirmed: reopening the conversation in the desktop app restored native Simulator computer-use authentication. iPhone 16e / iOS 26.1 interaction, orientation menus, text-size controls and app checks worked. No credential or security settings were weakened. See issue-145-implementation.md for native verification scope.
