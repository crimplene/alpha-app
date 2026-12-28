#!/usr/bin/env python3
"""Run installed gh with the existing GitHub credential, kept only in memory."""
import os
import shutil
import socket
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


def check_api_dns(arguments, environ):
    """Fail fast for this project's API commands in a DNS-restricted context."""
    if not arguments or arguments[0] not in {'api', 'issue', 'pr', 'repo', 'label'}:
        return
    if any(argument in {'--help', '-h'} for argument in arguments):
        return
    # A configured proxy may resolve the API host remotely. Preserve gh's behavior.
    if any(environ.get(key) for key in ('HTTP_PROXY', 'HTTPS_PROXY', 'ALL_PROXY', 'http_proxy', 'https_proxy', 'all_proxy')):
        return
    # Let gh resolve explicitly selected enterprise/custom hosts itself.
    if environ.get('GH_HOST', 'github.com') != 'github.com' or any(
        argument == '--hostname' or argument.startswith('--hostname=') for argument in arguments
    ):
        return
    try:
        socket.getaddrinfo('api.github.com', 443, type=socket.SOCK_STREAM)
    except OSError:
        raise RuntimeError(
            'GitHub DNS is unavailable in this execution context. Retry through '
            'approved normal-network/Keychain execution; do not reset credentials '
            'or repeat an uncertain mutation without checking its state.'
        ) from None


def main(args=None):
    try:
        binary = shutil.which('gh')
        if not binary:
            raise RuntimeError('GitHub CLI is not installed on PATH. Install it with brew install gh.')
        arguments = sys.argv[1:] if args is None else args
        check_api_dns(arguments, os.environ)
        env = credential_environment(os.environ)
        # exec preserves gh's stdin, output and exit status. Never put a token in
        # arguments, persist it to a file, or automatically retry a mutation.
        os.execve(binary, [binary, *arguments], env)
    except RuntimeError as error:
        print(str(error), file=sys.stderr)
        return 2


if __name__ == '__main__':
    sys.exit(main())
