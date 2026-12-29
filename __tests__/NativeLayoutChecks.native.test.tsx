import { act, render } from '@testing-library/react-native';
import { afterEach, expect, it } from '@jest/globals';
import { Dimensions, Text, View } from 'react-native';
import { SafeAreaFrameContext, SafeAreaInsetsContext } from 'react-native-safe-area-context';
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

it('exposes the rendered orientation to native drivers and updates it after rotation (#155)', async () => {
  const window = Dimensions.get('window'); const screen = Dimensions.get('screen');
  const resize = (width: number, height: number) => act(() => Dimensions.set({
    window: { ...window, width, height }, screen: { ...screen, width, height },
  }));
  try {
    await resize(390, 844);
    const app = await render(
      <SafeAreaFrameContext.Provider value={{ x: 0, y: 0, width: 390, height: 844 }}>
        <SafeAreaInsetsContext.Provider value={{ top: 0, bottom: 0, left: 0, right: 0 }}>
          <NativeLayoutChecks providerRef={{ current: null }} content={{ selectedContent: 'none', strokeOrderAvailable: false }} enabled mode="practice" revealed={false}>
            <Workspace />
          </NativeLayoutChecks>
        </SafeAreaInsetsContext.Provider>
      </SafeAreaFrameContext.Provider>,
    );
    expect(app.getByTestId('native-layout-portrait')).toBeTruthy();
    expect(app.queryByTestId('native-layout-landscape')).toBeNull();
    await resize(844, 390);
    expect(app.getByTestId('native-layout-landscape')).toBeTruthy();
    expect(app.queryByTestId('native-layout-portrait')).toBeNull();
    expect(app.getByLabelText('Open native layout checks')).toBeTruthy();
    await resize(390, 844);
    expect(app.getByTestId('native-layout-portrait')).toBeTruthy();
  } finally {
    await act(() => Dimensions.set({ window, screen }));
  }
});
