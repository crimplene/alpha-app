import io
import socket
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
        with patch.object(github.shutil, 'which', return_value='/tools/gh'), patch('socket.getaddrinfo', return_value=[]), patch.object(github, 'credential_environment', return_value={'GH_TOKEN': 'private-value'}), patch.object(github.os, 'execve') as execute:
            github.main(['issue', 'view', '147'])
        execute.assert_called_once_with('/tools/gh', ['/tools/gh', 'issue', 'view', '147'], {'GH_TOKEN': 'private-value'})

    def test_dns_failure_stops_before_credentials_or_dispatch(self):
        with patch.object(github.shutil, 'which', return_value='/tools/gh'), patch('socket.getaddrinfo', side_effect=socket.gaierror('lookup failed')), patch.object(github, 'credential_environment', return_value={}) as credential, patch.object(github.os, 'execve') as execute, patch('sys.stderr', new_callable=io.StringIO) as error:
            result = github.main(['issue', 'view', '127'])
        self.assertEqual(result, 2)
        credential.assert_not_called()
        execute.assert_not_called()
        self.assertIn('normal-network', error.getvalue())

    def test_offline_cli_arguments_do_not_require_dns(self):
        for arguments in [['--version'], ['help'], ['issue', '--help']]:
            with self.subTest(arguments=arguments), patch.object(github.shutil, 'which', return_value='/tools/gh'), patch('socket.getaddrinfo') as dns, patch.object(github, 'credential_environment', return_value={}), patch.object(github.os, 'execve'):
                github.main(arguments)
                dns.assert_not_called()

    def test_explicit_hosts_remain_owned_by_gh(self):
        for arguments, environ in [(['api', '--hostname', 'example.test', '/meta'], {}), (['api', '--hostname=example.test', '/meta'], {}), (['issue', 'view', '1'], {'GH_HOST': 'example.test'})]:
            with self.subTest(arguments=arguments, environ=environ), patch('socket.getaddrinfo') as dns:
                github.check_api_dns(arguments, environ)
                dns.assert_not_called()

    def test_configured_proxy_can_resolve_github_remotely(self):
        for key in ['HTTPS_PROXY', 'https_proxy', 'ALL_PROXY', 'all_proxy', 'HTTP_PROXY', 'http_proxy']:
            with self.subTest(key=key), patch('socket.getaddrinfo') as dns:
                github.check_api_dns(['issue', 'view', '127'], {key: 'http://proxy.test:8080'})
                dns.assert_not_called()

    def test_missing_cli_has_an_install_instruction(self):
        with patch.object(github.shutil, 'which', return_value=None), patch('sys.stderr', new_callable=io.StringIO) as error:
            self.assertEqual(github.main([]), 2)
            self.assertIn('brew install gh', error.getvalue())


if __name__ == '__main__':
    unittest.main()
