import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).with_name('completion_check.py')


class CompletionInventoryTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.git('init', '-q')
        self.git('config', 'user.email', 'fixture@example.invalid')
        self.git('config', 'user.name', 'Fixture')
        (self.root / 'tracked.txt').write_text('original\n')
        (self.root / 'user.txt').write_text('user original\n')
        self.git('add', '.')
        self.git('commit', '-qm', 'fixture baseline')

    def git(self, *args):
        return subprocess.check_output(['git', '-C', str(self.root), *args], text=True)

    def invoke(self, *args):
        result = subprocess.run([sys.executable, str(SCRIPT), '--project-root', str(self.root), *args], capture_output=True, text=True)
        return result, json.loads(result.stdout) if result.stdout else None

    def test_scopes_owned_files_and_preserves_user_changes_and_index(self):
        (self.root / 'tracked.txt').write_text('task change\n')
        (self.root / 'user.txt').write_text('user change  \n\n')
        (self.root / 'new evidence.txt').write_text('proof\n')
        before = self.git('status', '--porcelain')
        result, report = self.invoke('--path', 'tracked.txt', '--path', 'new evidence.txt')
        self.assertEqual(result.returncode, 0)
        self.assertEqual(report['changedFiles'], ['new evidence.txt', 'tracked.txt'])
        self.assertEqual(report['outsideScopeChanges'], ['user.txt'])
        self.assertFalse(report['acceptanceVerified'])
        self.assertFalse(report['testsExecuted'])
        self.assertEqual(self.git('status', '--porcelain'), before)
        self.assertEqual((self.root / 'user.txt').read_text(), 'user change  \n\n')

    def test_new_logs_are_checked_before_staging(self):
        (self.root / 'new.txt').write_text('runner output  \n\n')
        result, report = self.invoke()
        self.assertEqual(result.returncode, 1)
        self.assertEqual(len(report['whitespaceProblems']), 2)
        self.assertIn('new.txt', report['newFiles'])

    def test_binary_artifacts_and_deleted_files_are_inventoried(self):
        (self.root / 'tracked.txt').unlink()
        (self.root / 'image.png').write_bytes(b'\x89PNG\0data')
        result, report = self.invoke()
        self.assertEqual(result.returncode, 0)
        self.assertEqual(report['deletedFiles'], ['tracked.txt'])
        self.assertEqual(report['binaryFilesNotWhitespaceChecked'], ['image.png'])

    def test_committed_changes_use_the_explicit_task_base(self):
        (self.root / 'tracked.txt').write_text('committed task\n')
        self.git('add', 'tracked.txt')
        self.git('commit', '-qm', 'task')
        _, clean = self.invoke()
        _, task = self.invoke('--base', 'HEAD~1')
        self.assertEqual(clean['changedFiles'], [])
        self.assertEqual(task['changedFiles'], ['tracked.txt'])

    def test_outside_repo_paths_and_invalid_revisions_are_rejected(self):
        for args in [('--path', '../outside'), ('--base', 'missing-ref')]:
            with self.subTest(args=args):
                result, _ = self.invoke(*args)
                self.assertEqual(result.returncode, 2)


if __name__ == '__main__':
    unittest.main()
