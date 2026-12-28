import { render } from '@testing-library/react-native';
import { afterEach, expect, it } from '@jest/globals';
import { Text, View } from 'react-native';
import { NativeLayoutChecks, useNativeLayoutTarget } from '../test-support/native-layout/NativeLayoutChecks';

const originalDev = __DEV__;
afterEach(() => { Object.defineProperty(globalThis, '__DEV__', { value: originalDev, configurable: true }); });

function Workspace() {
  const target = useNativeLayoutTarget('canvas');
  return <View testID="actual-workspace" {...target}><Text>Workspace</Text></View>;
}
it('leaves the ordinary workspace uninstrumented when checks are disabled', async () => {
  const app = await render(<NativeLayoutChecks providerRef={{ current: null }} content={{ selectedContent: 'none', strokeOrderAvailable: false }} enabled={false} mode="practice" revealed={false}><Workspace /></NativeLayoutChecks>);
  expect(app.getByTestId('actual-workspace').props.collapsable).toBeUndefined();
  expect(app.queryByLabelText('Open native layout checks')).toBeNull();
  expect(app.getByText('Workspace')).toBeTruthy();
});
it('cannot enable instrumentation or test controls in a release build', async () => {
  Object.defineProperty(globalThis, '__DEV__', { value: false, configurable: true });
  const app = await render(<NativeLayoutChecks providerRef={{ current: null }} content={{ selectedContent: 'none', strokeOrderAvailable: false }} enabled mode="quiz" revealed><Workspace /></NativeLayoutChecks>);
  expect(app.getByTestId('actual-workspace').props.collapsable).toBeUndefined();
  expect(app.queryByLabelText('Open native layout checks')).toBeNull();
});
