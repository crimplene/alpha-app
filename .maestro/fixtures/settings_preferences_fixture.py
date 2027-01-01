"""#160: preferences only, exclusively in an owned iOS simulator clone."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import subprocess

KEYS = ('drawing-preferences', 'app-theme')
BASELINE = {'drawing-preferences': json.dumps({'inkColor': '#27312D', 'penWidth': 4, 'showStrokeOrder': True}), 'app-theme': 'light'}


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def external_file(store, key):
    # The installed RNCAsyncStorage native implementation uses MD5 filenames.
    return store / hashlib.md5(key.encode()).hexdigest()


def read_value(store, manifest, key):
    value = manifest.get(key)
    return external_file(store, key).read_text() if key in manifest and value is None else value


def write_manifest(store, manifest):
    temp = store / 'settings-fixture-manifest.tmp'
    temp.write_text(json.dumps(manifest, ensure_ascii=False))
    temp.replace(store / 'manifest.json')


def snapshot_and_seed(store):
    existed = (store / 'manifest.json').exists()
    raw = (store / 'manifest.json').read_bytes() if existed else b'{}'
    manifest = json.loads(raw)
    if not isinstance(manifest, dict):
        raise ValueError('Expected a project AsyncStorage manifest object')
    saved = {'format': 'alpha-settings-fixture', 'version': 1, 'manifestExisted': existed, 'rawManifest': base64.b64encode(raw).decode(), 'manifest': manifest,
             'files': {p.name: digest(p) for p in store.iterdir() if p.is_file() and p.name != 'manifest.json'},
             'externalPreferences': {key: base64.b64encode(external_file(store, key).read_bytes()).decode()
                                     for key in KEYS if key in manifest and manifest[key] is None}}
    write_manifest(store, {**manifest, **BASELINE})
    return saved


def restore_preferences(store, saved):
    current = json.loads((store / 'manifest.json').read_text())
    unrelated = lambda values: {k: v for k, v in values.items() if k not in KEYS}
    pref_files = {external_file(store, k).name for k in KEYS}
    files = {p.name: digest(p) for p in store.iterdir() if p.is_file() and p.name not in pref_files | {'manifest.json'}}
    expected_files = {k: v for k, v in saved['files'].items() if k not in pref_files}
    unchanged = unrelated(current) == unrelated(saved['manifest']) and files == expected_files
    for key in KEYS:
        path = external_file(store, key)
        if key in saved['externalPreferences']:
            path.write_bytes(base64.b64decode(saved['externalPreferences'][key]))
        elif path.exists():
            path.unlink()
        if key in saved['manifest']:
            current[key] = saved['manifest'][key]
        else:
            current.pop(key, None)
    if unchanged:
        if saved['manifestExisted']:
            (store / 'manifest.json').write_bytes(base64.b64decode(saved['rawManifest']))
        else:
            (store / 'manifest.json').unlink()
    else:
        # Preserve unexpected non-preference changes as evidence, then fail.
        write_manifest(store, current)
    restored = json.loads((store / 'manifest.json').read_text()) if (store / 'manifest.json').exists() else {}
    exact = all((k in restored) == (k in saved['manifest']) and restored.get(k) == saved['manifest'].get(k)
                and (k not in saved['externalPreferences'] or external_file(store, k).read_bytes() == base64.b64decode(saved['externalPreferences'][k])) for k in KEYS)
    return {'unrelatedDataUnchanged': unchanged, 'preferencesRestoredExactly': exact}


def require_owned_clone(platform, target):
    if platform != 'ios' or target.get('state') != 'Booted' or not target.get('name', '').startswith('Alpha native verify '):
        raise ValueError('Settings fixtures require an owned, booted iOS clone; never use an original device')


def verify_captures(path):
    records = [json.loads(line.split('NATIVE_LAYOUT_CAPTURE ', 1)[1]) for line in path.read_text().splitlines() if 'NATIVE_LAYOUT_CAPTURE ' in line]
    assert len(records) == 4, f'Expected four executed captures, got {len(records)}'
    first = records[0]['capture']
    assert records[0]['inkAction'] == 'save' and records[1]['revealCompared'] is True
    assert len(first['drawing']['marks']) == 2
    assert all(m['color'] == '#27312D' and m['width'] == 4 for m in first['drawing']['marks'])
    for i, result in enumerate(records):
        capture = result['capture']
        assert not result['errors'] and capture['viewport']['fontScale'] == 1
        assert capture['quizPromptId'] == first['quizPromptId']
        assert capture['drawing']['attemptId'] == first['drawing']['attemptId']
        assert [(m['id'], m['color'], m['width']) for m in capture['drawing']['marks']] == [(m['id'], m['color'], m['width']) for m in first['drawing']['marks']]
        if i:
            assert capture['revealed'] and capture['drawing']['guideVisible']
    assert records[2]['inkAction'] == records[3]['inkAction'] == 'preserve'
    assert [r['capture']['theme'] for r in records] == ['light', 'light', 'dark', 'dark']
    assert records[2]['capture']['viewport']['width'] > records[2]['capture']['viewport']['height']
    assert records[3]['capture']['viewport']['width'] < records[3]['capture']['viewport']['height']
    return {'captures': 4, 'actualFontScale': 1, 'promptAndAttemptRetained': True, 'exactInkChecksPassed': True}


def find_project_store(container):
    from urllib.parse import unquote
    candidates = [p for p in container.rglob('RCTAsyncLocalStorage*')
                  if p.is_dir() and p.name in ('RCTAsyncLocalStorage', 'RCTAsyncLocalStorage_V1')
                  and tuple(unquote(str(p.parent)).split('/')[-3:]) == ('ExponentExperienceData', '@sirtwang', 'alpha-app')]
    if len(candidates) != 1:
        raise ValueError(f'Expected one @sirtwang/alpha-app scoped AsyncStorage directory; found {len(candidates)}')
    return candidates[0]


def main(mode):
    parser = argparse.ArgumentParser()
    for name in ['platform', 'device', 'app-id', 'project-root', 'artifacts']:
        parser.add_argument('--' + name, required=True)
    args = parser.parse_args()
    if args.platform != 'ios':
        raise ValueError('Only iOS owned-clone fixtures are currently supported')
    devices = json.loads(subprocess.check_output(['xcrun', 'simctl', 'list', 'devices', '--json']))['devices']
    target = next(d for ds in devices.values() for d in ds if d['udid'] == args.device)
    require_owned_clone(args.platform, target)
    if target['name'] != f'Alpha native verify {Path(args.artifacts).name}':
        raise ValueError('The clone must belong to this exact runner output directory')
    if args.app_id != 'host.exp.Exponent':
        raise ValueError('This fixture supports only the inspected Expo Go storage layout')
    # Quiesce this clone only. Terminate may return nonzero when already stopped.
    subprocess.run(['xcrun', 'simctl', 'terminate', args.device, args.app_id], capture_output=True)
    container = Path(subprocess.check_output(['xcrun', 'simctl', 'get_app_container', args.device, args.app_id, 'data'], text=True).strip()).resolve()
    artifacts = Path(args.artifacts)
    backup = artifacts / 'settings-private-backup.json'
    if mode == 'setup':
        store = find_project_store(container)
        saved = snapshot_and_seed(store)
        saved.update({'device': args.device, 'storeRelativePath': str(store.relative_to(container))})
        backup.write_text(json.dumps(saved))
        backup.chmod(0o600)
        print('Seeded controlled preferences in the owned clone; original values backed up. No progress keys changed.')
        return
    saved = json.loads(backup.read_text())
    assert saved.get('format') == 'alpha-settings-fixture' and saved.get('version') == 1
    assert saved['device'] == args.device
    store = (container / saved['storeRelativePath']).resolve()
    assert store.is_relative_to(container)
    result = {}
    try:
        manifest = json.loads((store / 'manifest.json').read_text())
        drawing = json.loads(read_value(store, manifest, 'drawing-preferences'))
        assert drawing == {'inkColor': '#4577A8', 'penWidth': 2, 'showStrokeOrder': True}, drawing
        assert read_value(store, manifest, 'app-theme') == 'dark'
        result.update(verify_captures(artifacts / 'metro.log'))
        result['nativeControlPreferencesVerified'] = True
    finally:
        result.update(restore_preferences(store, saved))
        (artifacts / 'settings-fixture-result.json').write_text(json.dumps(result, indent=2) + '\n')
    assert result['unrelatedDataUnchanged'] and result['preferencesRestoredExactly'], result
    print(json.dumps(result))
