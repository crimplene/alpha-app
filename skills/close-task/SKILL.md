---
name: close-task
description: Close an identified GitHub issue when the user explicitly asks to close it. Use for requests such as “close #36” or “close them” when the preceding conversation identifies the issues.
---

An explicit close request authorizes closing the identified issue. Proceed directly. Ask for clarification only when the issue or repository cannot be identified from the request and context.

1. Resolve the repository and issue number from the request and current workspace. Follow the repository's issue tracker conventions for the closure reason and any comment.
2. Run `gh issue close <number> --repo <owner>/<repo>`. Include the reason or a brief verification summary when the repository calls for it. Use an available approved execution path. Actual sandbox, authentication, and execution approvals still apply.
3. Confirm the closed state with `gh issue view <number> --repo <owner>/<repo> --json state,url`. If it was already closed, report that state.
