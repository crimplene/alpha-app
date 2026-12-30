#!/usr/bin/env python3
"""Preflight and run isolated Maestro journeys; clean up only owned resources."""
import argparse
import json
import os
from pathlib import Path
import re
import shutil
import signal
import socket
import subprocess
import sys
import time
import urllib.request
import xml.etree.ElementTree as ET


def command(argv, cwd=None, timeout=60):
    result = subprocess.run(argv, cwd=cwd, text=True, capture_output=True, timeout=timeout)
    if result.returncode:
        raise RuntimeError(f'{argv[0]} failed: {result.stderr.strip() or result.stdout.strip()}')
    return result.stdout.strip()


def maestro_path(root, requested=None):
    candidates = [requested] if requested else [root / '.expo/test-tools/maestro/bin/maestro', shutil.which('maestro')]
    for candidate in candidates:
        if candidate and Path(candidate).is_file() and os.access(candidate, os.X_OK):
            return str(Path(candidate).resolve())
    raise RuntimeError('Installed Maestro not found; check the current execution context before installation.')


def preflight(root, platform, requested=None):
    result = {'kind': 'preflight', 'platform': platform, 'devices': [], 'problems': []}
    try:
        result['maestro'] = maestro_path(root, requested)
        result['maestroVersion'] = command([result['maestro'], '--version'])
        if platform == 'ios':
            data = json.loads(command(['xcrun', 'simctl', 'list', 'devices', 'available', '--json']))
            result['devices'] = [dict(device, runtime=runtime) for runtime, devices in data['devices'].items() for device in devices]
        else:
            adb = shutil.which('adb')
            if not adb:
                raise RuntimeError('adb unavailable; Android SDK/target or approved execution context is required.')
            result['adb'] = adb
            for line in command([adb, 'devices', '-l']).splitlines():
                fields = line.split()
                if len(fields) >= 2 and fields[1] == 'device':
                    result['devices'].append({'udid': fields[0], 'state': 'Booted', 'details': ' '.join(fields[2:])})
        if not result['devices']:
            raise RuntimeError('No available native targets found.')
    except (OSError, ValueError, RuntimeError, subprocess.TimeoutExpired) as error:
        result['problems'].append(str(error))
    result['status'] = 'blocked' if result['problems'] else 'ready'
    return result


def junit_result(path):
    cases = list(ET.parse(path).getroot().iter('testcase'))
    failed = sum(case.find('failure') is not None or case.find('error') is not None or case.get('status') in ('ERROR', 'FAILED') for case in cases)
    skipped = sum(case.find('skipped') is not None or case.get('status') == 'SKIPPED' for case in cases)
    return {'cases': len(cases), 'failed': failed, 'skipped': skipped, 'passed': bool(cases) and not failed and not skipped}


def stop_owned(process):
    if process and process.poll() is None:
        os.killpg(process.pid, signal.SIGTERM)
        try:
            process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            os.killpg(process.pid, signal.SIGKILL)
            process.wait(timeout=5)


def start_metro(root, port, output):
    with socket.socket() as probe:
        probe.bind(('127.0.0.1', port))  # Refuse an occupied port; never stop its owner.
    manager = ['bun', 'run'] if (root / 'bun.lock').exists() else ['npm', 'run']
    log = (output / 'metro.log').open('w')
    process = subprocess.Popen(manager + ['start:native-layout', '--', '--port', str(port), '--localhost'], cwd=root,
                               env=dict(os.environ, EXPO_NO_DEV_MENU='1', CI='1'), stdout=log, stderr=subprocess.STDOUT,
                               stdin=subprocess.DEVNULL, start_new_session=True)
    log.close()
    try:
        deadline = time.monotonic() + 60
        while time.monotonic() < deadline:
            if process.poll() is not None:
                raise RuntimeError('Task Metro exited; inspect metro.log.')
            try:
                with urllib.request.urlopen(f'http://127.0.0.1:{port}/status', timeout=1) as response:
                    if b'packager-status:running' in response.read():
                        return process
            except OSError:
                pass
            time.sleep(0.2)
        raise RuntimeError('Task Metro did not become ready; inspect metro.log.')
    except BaseException:
        stop_owned(process)
        raise


def run_fixture(path, args, device, output, name):
    if not path:
        return 'not_requested'
    path = Path(path).resolve()
    if not path.is_file() or path.suffix != '.py':
        raise ValueError('Fixture hooks must be explicit existing Python files.')
    with (output / f'{name}.log').open('w') as log:
        result = subprocess.run([sys.executable, str(path), '--platform', args.platform, '--device', device,
                                 '--app-id', args.app_id, '--project-root', str(args.project_root), '--artifacts', str(output)],
                                cwd=args.project_root, stdout=log, stderr=subprocess.STDOUT, timeout=60)
    if result.returncode:
        raise RuntimeError(f'{name} failed; inspect {name}.log.')
    return 'passed'


def run(args):
    output = args.output.resolve()
    output.mkdir(parents=True, exist_ok=False)  # Evidence is never overwritten.
    report = {'kind': 'native-run', 'status': 'failed', 'platform': args.platform, 'cleanupErrors': [],
              'expectedFontScale': args.font_scale, 'observedFontScale': None,
              'fixtureSetup': 'pending' if args.setup_fixture else 'not_requested',
              'fixtureVerification': 'pending' if args.check_fixture else 'not_requested'}
    clone, booted, metro, maestro = None, False, None, None
    try:
        check = preflight(args.project_root, args.platform, args.maestro)
        report['preflight'] = check
        if check['status'] != 'ready':
            raise RuntimeError('; '.join(check['problems']))
        device = args.clone_from or args.device
        target = next((entry for entry in check['devices'] if entry['udid'] == device), None)
        if not target:
            raise ValueError('Choose an exact available device ID from preflight.')
        report['sourceDevice'] = target
        flow = args.flow.resolve()
        if not flow.is_file():
            raise ValueError('Choose one existing journey flow, not a directory of fixture-dependent flows.')
        if args.clone_from:
            if args.platform != 'ios' or target['state'] != 'Shutdown':
                raise ValueError('Clone mode requires a shutdown iOS source; original devices are never stopped.')
        elif not args.isolated_session or target['state'] != 'Booted':
            raise ValueError('Existing-device runs require an already booted isolated test session and --isolated-session.')
        if args.start_metro and args.platform == 'android' and not args.expo_url:
            raise ValueError('Supply an explicit Android-reachable --expo-url for managed Metro.')
        if args.clone_from:
            candidate = command(['xcrun', 'simctl', 'clone', device, f'Alpha native verify {output.name}'])
            if not re.fullmatch(r'[0-9A-Fa-f]{8}(?:-[0-9A-Fa-f]{4}){3}-[0-9A-Fa-f]{12}', candidate):
                raise RuntimeError('Unexpected clone ID; inspect simulator inventory before manual cleanup.')
            clone = candidate
            device = clone
            report['ownedClone'] = clone
            command(['xcrun', 'simctl', 'boot', clone])
            booted = True
            command(['xcrun', 'simctl', 'bootstatus', clone, '-b'], timeout=240)
        report['device'] = device
        if args.setup_fixture:
            report['fixtureSetup'] = 'running'
        report['fixtureSetup'] = run_fixture(args.setup_fixture, args, device, output, 'fixture-setup')
        if args.start_metro:
            metro = start_metro(args.project_root, args.port, output)
        url = args.expo_url
        if args.start_metro and not url:
            url = f'exp://127.0.0.1:{args.port}?__expo_disable_fab=1&__expo_disable_auto_launch=1&__expo_disable_onboarding=1'
        env_args = ['-e', f'APP_ID={args.app_id}', '-e', f'RUN_LABEL={output.name}']
        if args.font_scale is not None:
            env_args += ['-e', f'FONT_SCALE={args.font_scale}']
        if url:
            env_args += ['-e', f'EXPO_URL={url}']
        argv = [check['maestro'], '--device', device, 'test', '--config', str(args.project_root / '.maestro/config.yaml'),
                *env_args, '--debug-output', str(output / 'maestro'), '--format', 'JUNIT', '--output', str(output / 'junit.xml'), str(flow)]
        report['command'] = argv
        env = dict(os.environ)
        env.setdefault('MAESTRO_DRIVER_STARTUP_TIMEOUT', '240000')
        with (output / 'runner.log').open('w') as log:
            maestro = subprocess.Popen(argv, cwd=args.project_root, env=env, stdout=log, stderr=subprocess.STDOUT,
                                       stdin=subprocess.DEVNULL, start_new_session=True)
            report['maestroExitCode'] = maestro.wait(timeout=args.timeout)
        report['junit'] = junit_result(output / 'junit.xml')
        if report['maestroExitCode'] or not report['junit']['passed']:
            raise RuntimeError('Maestro failed, skipped cases, or executed no passing cases; inspect runner.log/JUnit.')
        if args.check_fixture:
            report['fixtureVerification'] = 'running'
        report['fixtureVerification'] = run_fixture(args.check_fixture, args, device, output, 'fixture-check')
        report['status'] = 'passed'
    except (OSError, ValueError, RuntimeError, subprocess.TimeoutExpired, ET.ParseError) as error:
        report['problem'] = str(error)
        for field in ['fixtureSetup', 'fixtureVerification']:
            if report[field] in ('running', 'pending'):
                report[field] = 'failed' if report[field] == 'running' else 'not_run'
    finally:
        for name, process in [('Maestro', maestro), ('Metro', metro)]:
            try:
                stop_owned(process)
            except (OSError, subprocess.TimeoutExpired) as error:
                report['cleanupErrors'].append(f'{name}: {error}')
        if clone:
            if booted:
                try:
                    command(['xcrun', 'simctl', 'shutdown', clone])
                except (OSError, RuntimeError, subprocess.TimeoutExpired) as error:
                    report['cleanupErrors'].append(f'clone shutdown: {error}')
            try:
                command(['xcrun', 'simctl', 'delete', clone])
            except (OSError, RuntimeError, subprocess.TimeoutExpired) as error:
                report['cleanupErrors'].append(f'clone delete: {error}')
        if report['cleanupErrors']:
            report['status'] = 'failed'
        (output / 'summary.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps(report, indent=2))
    return 0 if report['status'] == 'passed' else 1


def parser():
    root = argparse.ArgumentParser(description=__doc__)
    subs = root.add_subparsers(dest='mode', required=True)
    for mode in ['preflight', 'run']:
        sub = subs.add_parser(mode)
        sub.add_argument('--project-root', type=Path, default=Path.cwd())
        sub.add_argument('--platform', choices=['ios', 'android'], required=True)
        sub.add_argument('--maestro')
        if mode == 'run':
            targets = sub.add_mutually_exclusive_group(required=True)
            targets.add_argument('--device')
            targets.add_argument('--clone-from')
            sub.add_argument('--isolated-session', action='store_true')
            sub.add_argument('--app-id', required=True)
            sub.add_argument('--flow', type=Path, required=True)
            sub.add_argument('--output', type=Path, required=True)
            sub.add_argument('--expo-url')
            sub.add_argument('--font-scale')
            sub.add_argument('--start-metro', action='store_true')
            sub.add_argument('--port', type=int, default=8092)
            sub.add_argument('--timeout', type=int, default=900)
            sub.add_argument('--setup-fixture', type=Path)
            sub.add_argument('--check-fixture', type=Path)
    return root


def main():
    args = parser().parse_args()
    args.project_root = args.project_root.resolve()
    if args.mode == 'preflight':
        result = preflight(args.project_root, args.platform, args.maestro)
        print(json.dumps(result, indent=2))
        return 0 if result['status'] == 'ready' else 2
    try:
        return run(args)
    except FileExistsError:
        print('Choose a new --output directory; existing evidence is preserved.', file=sys.stderr)
        return 2


if __name__ == '__main__':
    sys.exit(main())
