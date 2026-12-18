#!/usr/bin/env python3
"""Read-only curl/gh differential. Never print or persist credentials."""
import argparse
import concurrent.futures
import json
import os
import shutil
import subprocess
import time


def run_probe(command, env, timeout, secret, stdin=None):
    started = time.monotonic()
    try:
        result = subprocess.run(command, input=stdin, env=env, text=True,
                                capture_output=True, timeout=timeout)
        # Commands intentionally return only an HTTP code or repository name.
        output = (result.stdout + result.stderr).replace(secret, '<REDACTED>').strip()
        return {'exit': result.returncode, 'seconds': round(time.monotonic() - started, 3),
                'output': output[:1000]}
    except subprocess.TimeoutExpired:
        return {'exit': None, 'seconds': round(time.monotonic() - started, 3),
                'output': 'Timed out; process terminated.'}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--gh', default=shutil.which('gh'))
    parser.add_argument('--attempts', type=int, default=2)
    parser.add_argument('--timeout', type=int, default=20)
    args = parser.parse_args()
    if not args.gh or not os.path.isfile(args.gh):
        parser.error('gh is not on PATH; pass --gh /absolute/path/to/gh')
    if args.attempts < 1 or args.timeout < 1:
        parser.error('attempts and timeout must be positive')
    env = os.environ.copy()
    env['GIT_TERMINAL_PROMPT'] = '0'
    token = env.get('GH_TOKEN') or env.get('GITHUB_TOKEN')
    started = time.monotonic()
    if not token:
        try:
            result = subprocess.run(['git', 'credential', 'fill'],
                                    input='protocol=https\nhost=github.com\n\n',
                                    env=env, text=True, capture_output=True, timeout=args.timeout)
            fields = dict(line.split('=', 1) for line in result.stdout.splitlines() if '=' in line)
            token = fields.get('password')
        except subprocess.TimeoutExpired:
            print(json.dumps({'credential': 'lookup timed out; no credential output retained'}))
            return 2
    print(json.dumps({'timestampUTC': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
                      'credentialAvailable': bool(token),
                      'credentialLookupSeconds': round(time.monotonic() - started, 3)}), flush=True)
    if not token:
        return 2
    env['GH_TOKEN'] = token
    # Keep credentials out of process arguments and disk. curl receives its header via stdin.
    curl_config = json.dumps('Authorization: Bearer ' + token)
    curl = ['curl', '--silent', '--show-error', '--connect-timeout', '5',
            '--max-time', str(args.timeout), '--config', '-', '--output', '/dev/null',
            '--write-out', '%{http_code}', 'https://api.github.com/repos/crimplene/alpha-app']
    gh = [args.gh, 'api', 'repos/crimplene/alpha-app', '--jq', '.full_name']
    healthy = True
    for attempt in range(1, args.attempts + 1):
        with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
            curl_result = pool.submit(run_probe, curl, env, args.timeout + 1, token,
                                      'header = ' + curl_config + '\n')
            gh_result = pool.submit(run_probe, gh, env, args.timeout, token)
            c, g = curl_result.result(), gh_result.result()
        passed = c['exit'] == 0 and c['output'] == '200' and g['exit'] == 0 and g['output'] == 'crimplene/alpha-app'
        healthy = healthy and passed
        print(json.dumps({'attempt': attempt, 'curl': c, 'gh': g, 'passed': passed}), flush=True)
    return 0 if healthy else 1


if __name__ == '__main__':
    raise SystemExit(main())
