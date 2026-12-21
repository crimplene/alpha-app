import io
import subprocess
import unittest
from unittest.mock import patch

import github


class GitHubCredentialTests(unittest.TestCase):
    def test_existing_environment_credentials_do_not_read_keychain(self):
        for key in ['GH_TOKEN', 'GITHUB_TOKEN']:
            with self.subTest(key=key), patch.object(github.subprocess, 'run') as run:
                self.assertEqual(github.credential_environment({key: 'existing'})[key], 'existing')
                run.assert_not_called()

    def test_keychain_credential_only_enters_child_environment(self):
        parent = {'PATH': '/tools'}
        result = subprocess.CompletedProcess([], 0, 'username=user\npassword=private-value\n', '')
        with patch.object(github.subprocess, 'run', return_value=result) as run:
            env = github.credential_environment(parent)
        self.assertEqual(parent, {'PATH': '/tools'})
        self.assertEqual(env['GH_TOKEN'], 'private-value')
        self.assertEqual(run.call_args.kwargs['input'], 'protocol=https\nhost=github.com\n\n')
        self.assertEqual(run.call_args.kwargs['env']['GIT_TERMINAL_PROMPT'], '0')

    def test_failed_lookup_does_not_disclose_helper_output(self):
        result = subprocess.CompletedProcess([], 1, 'password=private-value\n', 'private-error')
        with patch.object(github.subprocess, 'run', return_value=result):
            with self.assertRaises(RuntimeError) as raised:
                github.credential_environment({})
        self.assertNotIn('private', str(raised.exception))

    def test_lookup_timeout_has_a_safe_actionable_error(self):
        with patch.object(github.subprocess, 'run', side_effect=subprocess.TimeoutExpired('git', 8)):
            with self.assertRaisesRegex(RuntimeError, 'lookup timed out'):
                github.credential_environment({})

    def test_dispatch_preserves_arguments_without_token_in_argv(self):
        with patch.object(github.shutil, 'which', return_value='/tools/gh'), patch.object(github, 'credential_environment', return_value={'GH_TOKEN': 'private-value'}), patch.object(github.os, 'execve') as execute:
            github.main(['issue', 'view', '147'])
        execute.assert_called_once_with('/tools/gh', ['/tools/gh', 'issue', 'view', '147'], {'GH_TOKEN': 'private-value'})

    def test_missing_cli_has_an_install_instruction(self):
        with patch.object(github.shutil, 'which', return_value=None), patch('sys.stderr', new_callable=io.StringIO) as error:
            self.assertEqual(github.main([]), 2)
            self.assertIn('brew install gh', error.getvalue())


if __name__ == '__main__':
    unittest.main()
