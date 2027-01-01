import json
from pathlib import Path
import tempfile
import unittest
from settings_preferences_fixture import external_file, find_project_store, require_owned_clone, restore_preferences, snapshot_and_seed


class PreferenceIsolationTests(unittest.TestCase):
    def test_accepts_a_fresh_project_store_and_restores_absent_manifest(self):
        with tempfile.TemporaryDirectory() as directory:
            container = Path(directory)
            store = container / 'Documents/ExponentExperienceData/@sirtwang/alpha-app/RCTAsyncLocalStorage'
            store.mkdir(parents=True)
            self.assertEqual(find_project_store(container), store)
            saved = snapshot_and_seed(store)
            self.assertTrue((store / 'manifest.json').exists())
            self.assertEqual(restore_preferences(store, saved), {'unrelatedDataUnchanged': True, 'preferencesRestoredExactly': True})
            self.assertEqual(list(store.iterdir()), [])

    def test_uses_current_owner_scope_when_an_old_anonymous_experience_exists(self):
        with tempfile.TemporaryDirectory() as directory:
            container = Path(directory)
            current = container / 'Documents/ExponentExperienceData/@sirtwang/alpha-app/RCTAsyncLocalStorage'
            stale = container / 'Documents/ExponentExperienceData/@anonymous/alpha-app-old/RCTAsyncLocalStorage'
            current.mkdir(parents=True)
            stale.mkdir(parents=True)
            self.assertEqual(find_project_store(container), current)
            self.assertEqual(list(stale.iterdir()), [])

    def test_restores_absent_and_inline_preferences_without_changing_progress_bytes(self):
        with tempfile.TemporaryDirectory() as directory:
            store = Path(directory)
            raw = b'{"drawing-preferences":"{ \\"inkColor\\": \\"#C18A35\\", \\"penWidth\\": 7 }","recognition-progress-v2":null}'
            (store / 'manifest.json').write_bytes(raw)
            progress = external_file(store, 'recognition-progress-v2')
            progress.write_bytes(b'original progress, including unsupported data')
            saved = snapshot_and_seed(store)
            changed = json.loads((store / 'manifest.json').read_text())
            changed.update({'drawing-preferences': '{"inkColor":"#4577A8","penWidth":2}', 'app-theme': 'dark'})
            (store / 'manifest.json').write_text(json.dumps(changed))
            self.assertEqual(restore_preferences(store, saved), {'unrelatedDataUnchanged': True, 'preferencesRestoredExactly': True})
            self.assertEqual((store / 'manifest.json').read_bytes(), raw)
            self.assertEqual(progress.read_bytes(), b'original progress, including unsupported data')

    def test_restores_original_external_preference_file_after_native_replaces_it(self):
        with tempfile.TemporaryDirectory() as directory:
            store = Path(directory)
            (store / 'manifest.json').write_text('{"drawing-preferences":null,"app-theme":"dark"}')
            pref = external_file(store, 'drawing-preferences')
            original = b'{"inkColor":"#27312D","extension":"' + b'x' * 2000 + b'"}'
            pref.write_bytes(original)
            saved = snapshot_and_seed(store)
            pref.unlink()
            result = restore_preferences(store, saved)
            self.assertTrue(result['preferencesRestoredExactly'])
            self.assertEqual(pref.read_bytes(), original)
            self.assertIsNone(json.loads((store / 'manifest.json').read_text())['drawing-preferences'])

    def test_reports_unexpected_progress_changes_without_overwriting_them(self):
        with tempfile.TemporaryDirectory() as directory:
            store = Path(directory)
            (store / 'manifest.json').write_text('{"recognition-progress-v2":"before"}')
            saved = snapshot_and_seed(store)
            changed = json.loads((store / 'manifest.json').read_text())
            changed['recognition-progress-v2'] = 'unexpected change'
            (store / 'manifest.json').write_text(json.dumps(changed))
            result = restore_preferences(store, saved)
            self.assertFalse(result['unrelatedDataUnchanged'])
            self.assertTrue(result['preferencesRestoredExactly'])
            self.assertEqual(json.loads((store / 'manifest.json').read_text()), {'recognition-progress-v2': 'unexpected change'})

    def test_refuses_original_shutdown_and_non_ios_targets(self):
        for platform, target in [('ios', {'name': 'Issue 155 compact iPhone SE', 'state': 'Booted'}),
                                 ('ios', {'name': 'Alpha native verify test', 'state': 'Shutdown'}),
                                 ('android', {'name': 'Alpha native verify test', 'state': 'Booted'})]:
            with self.assertRaises(ValueError):
                require_owned_clone(platform, target)


if __name__ == '__main__':
    unittest.main()
