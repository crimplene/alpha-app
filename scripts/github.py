#!/usr/bin/env python3
"""Run installed gh with the existing GitHub credential, kept only in memory."""
import os
import shutil
import subprocess
import sys


def credential_environment(environ):
    env = dict(environ)
    env['GIT_TERMINAL_PROMPT'] = '0'
    if env.get('GH_TOKEN') or env.get('GITHUB_TOKEN'):
        return env
    try:
        result = subprocess.run(
            ['git', 'credential', 'fill'],
            input='protocol=https\nhost=github.com\n\n',
            text=True, capture_output=True, timeout=8, env=env,
        )
    except subprocess.TimeoutExpired:
        raise RuntimeError('Existing GitHub credential lookup timed out.') from None
    fields = dict(line.split('=', 1) for line in result.stdout.splitlines() if '=' in line)
    if result.returncode or not fields.get('password'):
        raise RuntimeError('Existing GitHub credential is unavailable. Use the approved Keychain/network execution path.')
    env['GH_TOKEN'] = fields['password']
    return env


def main(args=None):
    try:
        binary = shutil.which('gh')
        if not binary:
            raise RuntimeError('GitHub CLI is not installed on PATH. Install it with brew install gh.')
        env = credential_environment(os.environ)
        # exec preserves gh's stdin, output and exit status. Never put a token in
        # arguments, persist it to a file, or automatically retry a mutation.
        os.execve(binary, [binary, *(sys.argv[1:] if args is None else args)], env)
    except RuntimeError as error:
        print(str(error), file=sys.stderr)
        return 2


if __name__ == '__main__':
    sys.exit(main())
