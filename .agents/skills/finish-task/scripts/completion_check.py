#!/usr/bin/env python3
"""Read-only change/whitespace inventory; not an acceptance or test verdict."""
import argparse
import json
from pathlib import Path
import subprocess
import sys


def git(root, *args):
    result = subprocess.run(['git', '-C', str(root), *args], capture_output=True, text=True, check=True)
    return result.stdout


def inventory(root, base='HEAD', paths=None):
    root = Path(git(root, 'rev-parse', '--show-toplevel').strip())
    git(root, 'rev-parse', '--verify', f'{base}^{{commit}}')
    scoped = []
    for path in paths or []:
        resolved = (root / path).resolve()
        if not resolved.is_relative_to(root):
            raise ValueError('Task paths must stay inside the repository.')
        scoped.append(str(resolved.relative_to(root)))
    tracked = set(filter(None, git(root, 'diff', '--name-only', '-z', base, '--').split('\0')))
    untracked = set(filter(None, git(root, 'ls-files', '--others', '--exclude-standard', '-z').split('\0')))
    all_changes = tracked | untracked

    def included(path):
        return not scoped or any(path == prefix or prefix == '.' or path.startswith(prefix + '/') for prefix in scoped)

    selected = sorted(path for path in all_changes if included(path))
    warnings = []
    diff = subprocess.run(['git', '-C', str(root), 'diff', '--check', base, '--', *(scoped or ['.'])],
                          capture_output=True, text=True, check=False)
    if diff.returncode:
        warnings.extend((diff.stdout or diff.stderr).strip().splitlines())
    new_files, binary, missing = [], [], []
    for path in selected:
        file = root / path
        if not file.exists():
            missing.append(path)
            continue
        if file.is_symlink():
            continue  # Inventory links without reading an out-of-tree target.
        if path not in untracked:
            continue
        new_files.append(path)
        data = file.read_bytes()
        try:
            if b'\0' in data:
                raise UnicodeError()
            text = data.decode('utf-8')
        except UnicodeError:
            binary.append(path)
            continue
        lines = text.splitlines()
        for index, line in enumerate(lines, 1):
            if line != line.rstrip(' \t'):
                warnings.append(f'{path}:{index}: trailing whitespace in new text')
        if len(lines) > 1 and not lines[-1].strip():
            warnings.append(f'{path}:{len(lines)}: new blank line at EOF')
    return {'kind': 'completion-inventory', 'root': str(root), 'head': git(root, 'rev-parse', 'HEAD').strip(),
            'base': base, 'scope': scoped or ['whole working tree'], 'changedFiles': selected,
            'newFiles': new_files, 'binaryFilesNotWhitespaceChecked': binary, 'deletedFiles': missing,
            'outsideScopeChanges': sorted(all_changes - set(selected)), 'whitespaceProblems': warnings,
            'inventoryStatus': 'needs_attention' if warnings else 'checked',
            'acceptanceVerified': False, 'testsExecuted': False, 'remoteStateVerified': False}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--project-root', type=Path, default=Path.cwd())
    parser.add_argument('--base', default='HEAD')
    parser.add_argument('--path', action='append', default=[])
    args = parser.parse_args()
    try:
        result = inventory(args.project_root, args.base, args.path)
    except (ValueError, subprocess.CalledProcessError) as error:
        print(str(error), file=sys.stderr)
        return 2
    print(json.dumps(result, indent=2))
    return 1 if result['whitespaceProblems'] else 0


if __name__ == '__main__':
    sys.exit(main())
