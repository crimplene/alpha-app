import json
import os
from pathlib import Path
import socket
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).with_name('native_verify.py')
SOURCE = '11111111-1111-1111-1111-111111111111'
CLONE = '22222222-2222-2222-2222-222222222222'


class NativeRunnerTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.bin = self.root / 'bin'
        self.bin.mkdir()
        (self.root / '.maestro').mkdir()
        (self.root / '.maestro/config.yaml').write_text('flows: []\n')
        self.flow = self.root / 'journey.yaml'
        self.flow.write_text('appId: fixture\n---\n- assertVisible: Fixture\n')
        self.trace = self.root / 'commands.jsonl'
        self.env = dict(os.environ, PATH=str(self.bin) + os.pathsep + os.environ['PATH'],
                        NATIVE_TEST_TRACE=str(self.trace), NATIVE_TEST_SOURCE=SOURCE, NATIVE_TEST_CLONE=CLONE)
        self.executable('xcrun', '''
import json,os,sys
with open(os.environ['NATIVE_TEST_TRACE'],'a') as f:f.write(json.dumps(['xcrun',*sys.argv[1:]])+'\\n')
if sys.argv[1:4]==['simctl','list','devices']:
 print(json.dumps({'devices':{'fixture-ios-runtime':[{'udid':os.environ['NATIVE_TEST_SOURCE'],'name':'Fixture phone','state':os.environ.get('NATIVE_TEST_STATE','Shutdown')}]}}))
elif sys.argv[1:3]==['simctl','clone']:print(os.environ['NATIVE_TEST_CLONE'])
elif sys.argv[1:3]==['simctl','delete'] and os.environ.get('NATIVE_TEST_DELETE_FAIL'):sys.exit(1)
''')
        self.maestro = self.executable('maestro', '''
import json,os,sys
from pathlib import Path
with open(os.environ['NATIVE_TEST_TRACE'],'a') as f:f.write(json.dumps(['maestro',*sys.argv[1:]])+'\\n')
if '--version' in sys.argv:print('fixture-maestro');sys.exit(0)
if os.environ.get('NATIVE_TEST_SLEEP'):
 import time;time.sleep(float(os.environ['NATIVE_TEST_SLEEP']))
Path(sys.argv[sys.argv.index('--output')+1]).write_text(os.environ.get('NATIVE_TEST_JUNIT','<testsuites><testsuite><testcase name="fixture"/></testsuite></testsuites>'))
print('fixture runner output')
sys.exit(int(os.environ.get('NATIVE_TEST_EXIT','0')))
''')

    def executable(self, name, source):
        path = self.bin / name
        path.write_text('#!' + sys.executable + '\n' + source)
        path.chmod(0o755)
        return path

    def invoke(self, mode='run', extra=(), changes=None, output_name='result'):
        args = [sys.executable, str(SCRIPT), mode, '--project-root', str(self.root), '--platform', 'ios', '--maestro', str(self.maestro)]
        if mode == 'run':
            args += ['--app-id', 'fixture.app', '--flow', str(self.flow), '--output', str(self.root / output_name)]
            if '--device' not in extra:
                args += ['--clone-from', SOURCE]
        result = subprocess.run(args + list(extra), capture_output=True, text=True, env=dict(self.env, **(changes or {})), timeout=15)
        report = json.loads(result.stdout) if result.stdout else None
        return result, report

    def commands(self):
        return [json.loads(line) for line in self.trace.read_text().splitlines()]

    def assert_only_clone_cleaned(self):
        cleanup = [entry for entry in self.commands() if entry[:3] in [['xcrun','simctl','shutdown'],['xcrun','simctl','delete']]]
        self.assertEqual(cleanup, [['xcrun','simctl','shutdown',CLONE],['xcrun','simctl','delete',CLONE]])

    def test_preflight_only_inventories_and_does_not_run_a_journey(self):
        result, report = self.invoke('preflight')
        self.assertEqual(result.returncode, 0)
        self.assertEqual(report['kind'], 'preflight')
        self.assertEqual(report['status'], 'ready')
        self.assertEqual(len(self.commands()), 2)
        self.assertFalse((self.root / 'result').exists())

    def test_success_retains_artifacts_and_cleans_only_the_owned_clone(self):
        result, report = self.invoke(extra=('--font-scale','1'))
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(report['status'], 'passed')
        self.assertEqual(report['junit']['cases'], 1)
        self.assertIsNone(report['observedFontScale'])
        self.assertEqual(report['fixtureVerification'], 'not_requested')
        self.assertTrue((self.root/'result/runner.log').is_file())
        self.assertTrue((self.root/'result/summary.json').is_file())
        self.assert_only_clone_cleaned()

    def test_zero_skipped_failed_and_nonzero_exit_do_not_become_passes(self):
        cases = [('<testsuites/>','0'),('<testsuite><testcase><skipped/></testcase></testsuite>','0'),
                 ('<testsuite><testcase><failure/></testcase></testsuite>','0'),
                 ('<testsuite><testcase/></testsuite>','1')]
        for index,(xml,exit_code) in enumerate(cases):
            with self.subTest(index=index):
                result, report = self.invoke(changes={'NATIVE_TEST_JUNIT':xml,'NATIVE_TEST_EXIT':exit_code}, output_name=f'case{index}')
                self.assertEqual(result.returncode, 1)
                self.assertEqual(report['status'], 'failed')
                self.assertTrue((self.root/f'case{index}/junit.xml').exists())

    def test_failed_fixture_verification_keeps_evidence_and_still_cleans_clone(self):
        hook=self.root/'check.py'
        hook.write_text("import sys\nfrom pathlib import Path\nPath(sys.argv[sys.argv.index('--artifacts')+1], 'fixture-context.txt').write_text(' '.join(sys.argv))\nsys.exit(1)\n")
        result, report = self.invoke(extra=('--check-fixture',str(hook)))
        self.assertEqual(result.returncode, 1)
        self.assertEqual(report['fixtureVerification'], 'failed')
        self.assertIn(CLONE,(self.root/'result/fixture-context.txt').read_text())
        self.assert_only_clone_cleaned()

    def test_existing_device_needs_isolated_session_and_is_never_stopped(self):
        result, report = self.invoke(extra=('--device',SOURCE), changes={'NATIVE_TEST_STATE':'Booted'})
        self.assertEqual(result.returncode, 1)
        self.assertIn('isolated',report['problem'])
        self.assertEqual(len(self.commands()), 2)
        result, report = self.invoke(extra=('--device',SOURCE,'--isolated-session'), changes={'NATIVE_TEST_STATE':'Booted'}, output_name='isolated')
        self.assertEqual(result.returncode, 0)
        self.assertNotIn('ownedClone',report)
        self.assertFalse(any(entry[:3]==['xcrun','simctl','shutdown'] for entry in self.commands()))

    def test_occupied_port_preserves_the_existing_listener(self):
        with socket.socket() as listener:
            listener.bind(('127.0.0.1',0))
            listener.listen()
            port=listener.getsockname()[1]
            result, report = self.invoke(extra=('--start-metro','--port',str(port)))
            self.assertEqual(result.returncode, 1)
            self.assertEqual(report['status'],'failed')
            self.assertEqual(listener.getsockname()[1],port)
            self.assert_only_clone_cleaned()

    def test_managed_metro_stops_its_own_server_after_a_failed_flow(self):
        self.executable('npm', """
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer
class Handler(BaseHTTPRequestHandler):
 def do_GET(self):
  self.send_response(200);self.end_headers();self.wfile.write(b'packager-status:running')
 def log_message(self,*args):pass
HTTPServer(('127.0.0.1',int(sys.argv[sys.argv.index('--port')+1])),Handler).serve_forever()
""")
        with socket.socket() as probe:
            probe.bind(('127.0.0.1',0))
            port=probe.getsockname()[1]
        result, report = self.invoke(extra=('--start-metro','--port',str(port)),changes={'NATIVE_TEST_EXIT':'1'})
        self.assertEqual(result.returncode,1)
        self.assertEqual(report['cleanupErrors'],[])
        self.assertTrue((self.root/'result/metro.log').is_file())
        with socket.socket() as probe:
            self.assertNotEqual(probe.connect_ex(('127.0.0.1',port)),0)
        self.assert_only_clone_cleaned()

    def test_timeout_stops_the_owned_runner_and_cleans_clone(self):
        result, report = self.invoke(extra=('--timeout','1'),changes={'NATIVE_TEST_SLEEP':'5'})
        self.assertEqual(result.returncode,1)
        self.assertEqual(report['status'],'failed')
        self.assertIn('timed out',report['problem'])
        self.assertEqual(report['cleanupErrors'],[])
        self.assert_only_clone_cleaned()

    def test_cleanup_failure_is_reported_instead_of_a_complete_pass(self):
        result, report = self.invoke(changes={'NATIVE_TEST_DELETE_FAIL':'1'})
        self.assertEqual(result.returncode,1)
        self.assertTrue(report['junit']['passed'])
        self.assertEqual(report['status'],'failed')
        self.assertIn('clone delete',report['cleanupErrors'][0])
        self.assert_only_clone_cleaned()

    def test_existing_evidence_is_not_overwritten(self):
        target=self.root/'result'
        target.mkdir()
        (target/'keep.txt').write_text('original proof')
        result, report = self.invoke()
        self.assertEqual(result.returncode, 2)
        self.assertIsNone(report)
        self.assertEqual((target/'keep.txt').read_text(),'original proof')
        self.assertFalse(self.trace.exists())

    def test_invalid_clone_output_does_not_trigger_a_broad_delete(self):
        result, report = self.invoke(changes={'NATIVE_TEST_CLONE':'all'})
        self.assertEqual(result.returncode,1)
        self.assertIn('Unexpected clone ID',report['problem'])
        self.assertFalse(any(entry[:3]==['xcrun','simctl','delete'] for entry in self.commands()))


if __name__ == '__main__':
    unittest.main()
