import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { afterEach, expect, it, jest } from '@jest/globals';
import { useLayoutEffect } from 'react';
import { Text, type TextLayoutEvent } from 'react-native';
import { SafeAreaFrameContext, SafeAreaInsetsContext } from 'react-native-safe-area-context';
import recordings from '../docs/reviews/evidence/issue-153/android-user-captures.json';
import verifiedRecordings from '../docs/reviews/evidence/issue-153/android-user-verified-captures.json';
import { NativeLayoutChecks, useNativeLayoutTarget } from '../test-support/native-layout/NativeLayoutChecks';
import { type LayoutCapture, type Rect, type Target } from '../test-support/native-layout/assertions';

afterEach(() => { jest.restoreAllMocks(); });

// Native measurement boundary adapter: feed the user's recorded callbacks through
// the real collector and Capture button. This is replay, not native execution.
function RecordedTarget({ id, value }: { id: string; value: Target }) {
  const { ref, onTextLayout } = useNativeLayoutTarget(id, { parent: value.parent, clip: value.clip, text: Boolean(value.lines) });
  useLayoutEffect(() => {
    ref?.({ measureInWindow: (done) => done(value.rect.x, value.rect.y, value.rect.width, value.rect.height) });
    if (value.lines) onTextLayout?.({ nativeEvent: { lines: value.lines } } as TextLayoutEvent);
    return () => ref?.(null);
  }, [ref, onTextLayout, value]);
  return null;
}

const captures = recordings as unknown as { capture: LayoutCapture }[];
const windowBounds: Rect = { x: 0, y: 0, width: 360, height: 700.3333333333334 };
const noInsets = { top: 0, left: 0, right: 0, bottom: 0 };
async function renderRecorded(capture: LayoutCapture, bounds: Rect | null = windowBounds, insets = noInsets, frame = { ...windowBounds, y: 31.66666603088379 }, metadata: { templateId?: string; theme?: 'light' | 'dark' } = {}) {
  const log = jest.spyOn(console, 'info').mockImplementation(() => {});
  const measureProvider = jest.fn((done: (x: number, y: number, width: number, height: number) => void) => {
    if (bounds) done(bounds.x, bounds.y, bounds.width, bounds.height);
  });
  const providerRef = { current: bounds ? { measureInWindow: measureProvider } : null };
  const app = await render(
    <SafeAreaFrameContext.Provider value={frame}>
      <SafeAreaInsetsContext.Provider value={insets}>
        <NativeLayoutChecks {...metadata} providerRef={providerRef} enabled mode={capture.mode} revealed={capture.revealed} content={capture.content}>
          <Text>Recorded workspace</Text>
          {Object.entries(capture.targets).map(([id, value]) => <RecordedTarget key={id} id={id} value={value} />)}
        </NativeLayoutChecks>
      </SafeAreaInsetsContext.Provider>
    </SafeAreaFrameContext.Provider>,
  );
  await fireEvent.press(app.getByLabelText('Open native layout checks'));
  await fireEvent.press(app.getByLabelText('Capture native layout'));
  return { app, log, measureProvider };
}
async function readResult(log: { mock: { calls: unknown[][] } }) {
  await waitFor(() => expect(log).toHaveBeenCalled());
  const output = log.mock.calls.find(([value]) => String(value).startsWith('NATIVE_LAYOUT_CAPTURE '))!;
  return JSON.parse(String(output[0]).split('NATIVE_LAYOUT_CAPTURE ')[1]);
}

it('records supplied active template/theme and capture time for device evidence (#155)', async () => {
  const { log } = await renderRecorded(captures[0].capture, windowBounds, noInsets, windowBounds, { templateId: 'alphabet:a', theme: 'dark' });
  const result = await readResult(log);
  expect(result.capture.templateId).toBe('alphabet:a');
  expect(result.capture.theme).toBe('dark');
  expect(Number.isFinite(Date.parse(result.capture.capturedAt))).toBe(true);
});

it.each(captures.map((row, index) => [index, row.capture] as const))(
  'captures recorded Android case %s in the provider native coordinate space', async (_index, recorded) => {
    // Provider begins below the status bar in this simulated Android window.
    // SafeAreaFrame is root-relative; measureInWindow starts at 0.
    const { app, log, measureProvider } = await renderRecorded(recorded as LayoutCapture);
    const result = await readResult(log);
    expect(result.errors).toEqual([]);
    expect(app.getByText(/^Native layout passed/)).toBeTruthy();
    expect(result.capture.safeArea).toEqual(windowBounds);
    expect(result.safeAreaSource.providerBounds).toEqual(windowBounds);
    expect(result.safeAreaSource.providerFrame.y).toBe(31.66666603088379);
    expect(measureProvider).toHaveBeenCalledTimes(2); // Same stable-read contract as targets.
  },
);

it('preserves a measured provider offset in an embedded native window', async () => {
  const value = structuredClone(captures[0].capture) as LayoutCapture;
  for (const target of Object.values(value.targets)) { target.rect.x += 12; target.rect.y += 20; }
  const bounds = { ...windowBounds, x: 12, y: 20 };
  const { log } = await renderRecorded(value, bounds);
  const result = await readResult(log);
  expect(result.errors).toEqual([]);
  expect(result.capture.safeArea).toEqual(bounds);
});

it.each([
  [{ ...noInsets, top: 31.66666603088379 }, 'controls: outside safe area'],
  [{ ...noInsets, bottom: 24 }, 'tool-pen: outside safe area'],
  [{ ...noInsets, left: 30 }, 'controls: outside safe area'],
])('still rejects real unsafe bounds for provider-local insets %j', async (insets, error) => {
  const { log } = await renderRecorded(captures[2].capture as LayoutCapture, windowBounds, insets);
  const result = await readResult(log);
  expect(result.errors).toContain(error);
  expect(result.capture.safeArea).toEqual({
    x: insets.left, y: insets.top,
    width: windowBounds.width - insets.left - insets.right,
    height: windowBounds.height - insets.top - insets.bottom,
  });
});

it('fails visibly without a measured provider rather than falling back to mixed coordinates', async () => {
  const { app, log } = await renderRecorded(captures[0].capture as LayoutCapture, null);
  await waitFor(() => expect(app.getByText(/Missing native safe-area provider measurement/)).toBeTruthy());
  expect(log).not.toHaveBeenCalled();
  expect(app.queryByText(/^Native layout passed/)).toBeNull();
});


// These provider bounds/insets were measured by the user after the fix. Unlike
// the original reproduction harness, no coordinate-source inputs are invented.
const verified = verifiedRecordings as unknown as {
  capture: LayoutCapture;
  safeAreaSource: { providerBounds: Rect; providerFrame: Rect; insets: typeof noInsets };
}[];
it.each(verified.map((row, index) => [index, row] as const))(
  'replays verified Android capture %s with its measured provider bounds and insets', async (_index, row) => {
    const { providerBounds, insets, providerFrame } = row.safeAreaSource;
    const { log } = await renderRecorded(row.capture, providerBounds, insets, providerFrame);
    const result = await readResult(log);
    expect(result.errors).toEqual([]);
    expect(result.capture.safeArea).toEqual(row.capture.safeArea);
    expect(result.safeAreaSource).toEqual(row.safeAreaSource);
  },
);
