# Settings preference isolation (#160)

Run the Settings journey through `.agents/skills/native-verify/scripts/native_verify.py` with both hooks:

```sh
PYTHONDONTWRITEBYTECODE=1 python3 .agents/skills/native-verify/scripts/native_verify.py run \
  --platform ios --clone-from <shutdown-test-simulator-id> \
  --app-id host.exp.Exponent --flow .maestro/expo-settings-quiz-ink.yaml \
  --setup-fixture .maestro/fixtures/issue-160-setup.py \
  --check-fixture .maestro/fixtures/issue-160-check.py \
  --start-metro --port <unused-task-port> --font-scale 1 \
  --output /tmp/alpha-160-<unique-run>
```

The hooks refuse original devices and require a booted clone with the exact name belonging to the helper's output directory. They support the inspected iOS Expo Go, `@sirtwang/alpha-app`-scoped AsyncStorage directory only (the inspected current Expo experience, excluding stale anonymous scopes); ambiguity or unsupported layout fails before mutation. Android setup/restoration needs separate implementation once an actual target is available. The flow's Android Back branch is prepared, not executed evidence.

Setup stops the host in that clone, snapshots the project manifest and external preference bytes, then establishes Charcoal/Medium/Light for deterministic actual drawing. Only `drawing-preferences` and `app-theme` are seeded. Progress, legacy data and other keys/files are preserved. A fresh scoped store without a manifest is supported; restoration returns to that original absence.

After the native flow passes, the check hook stops the clone's host and verifies actual saved Blue/Fine/Dark values and four native ink captures. The existing native checker owns guide-relative geometry checks; the hook additionally requires the same prompt, attempt, IDs/raw styles, expected themes and actual orientations. It restores original preference bytes/presence in `finally`, checks unrelated keys/files stayed unchanged and fails on any discrepancy. Preference restoration leaves unexpected unrelated changes in place and the check fails.

The private backup (`alpha-settings-fixture`, version 1) in the run's temporary output contains original store data and is not a publication artifact. Retain only the result, curated captures, screenshots, runner output and metadata in repository evidence. On a failed flow the post-check does not run; the helper still removes the owned clone, so original device storage is untouched. No restart/persistence or screen-reader acceptance is implied.

Safety checks use a temporary filesystem, not a device:

```sh
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s .maestro/fixtures -p 'test_*.py' -v
```

Those tests cover fresh-store absence, inline/external preference restoration, byte preservation of unrelated progress, current-owner selection in the presence of a stale anonymous experience, refusal of original/non-iOS targets and retention of unexpected progress changes. They do not establish native UI behavior.
