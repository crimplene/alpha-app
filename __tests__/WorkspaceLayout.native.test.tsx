import { act, fireEvent, render, waitFor, within } from '@testing-library/react-native';
import { Dimensions, StyleSheet } from 'react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import * as mockReact from 'react';
import type { PropsWithChildren } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../test-support/TestApp';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: PropsWithChildren) => mockReact.createElement(mockReact.Fragment, null, children),
  SafeAreaView: ({ children, ...props }: PropsWithChildren<Record<string, unknown>>) => mockReact.createElement('safe-area-view', props, children),
}));
jest.mock('react-native-svg', () => {
  const Shape = ({ children, ...props }: PropsWithChildren<Record<string, unknown>>) => mockReact.createElement('svg-element', { ...props, testID: props.testID ?? ('r' in props ? 'svg-shape' : 'svg-root') }, children);
  return { __esModule: true, default: Shape, Circle: Shape, Path: Shape, Text: jest.requireActual<typeof import('react-native')>('react-native').Text };
});

beforeEach(async () => { await AsyncStorage.clear(); });

describe('shared writing canvas allocation', () => {
  it.each([
    { width: 320, height: 568, fontScale: 1, available: { width: 272, height: 340 } },
    { width: 320, height: 568, fontScale: 2, available: { width: 272, height: 180 } },
    { width: 844, height: 390, fontScale: 1, available: { width: 520, height: 260 } },
    { width: 844, height: 390, fontScale: 2, available: { width: 520, height: 160 } },
    { width: 1100, height: 760, fontScale: 1, available: { width: 744, height: 620 } },
  ])('fits characters and tall word areas into measured space at $width / $fontScale', async ({ available, ...size }) => {
    const window = Dimensions.get('window'); const screen = Dimensions.get('screen');
    await act(() => Dimensions.set({ window: { ...window, ...size }, screen: { ...screen, ...size } }));
    try {
      const app = await render(<App />);
      const select = async (group: string, label: string) => {
        await fireEvent.press(app.getByLabelText(/^Choose (character|word)$/));
        if (!app.getByLabelText(group).props.accessibilityState.checked) {
          await fireEvent.press(app.getByLabelText(group));
          await fireEvent.press(app.getByLabelText(/^Choose (character|word)$/));
        }
        if (group === 'Words') {
          const lesson = label.startsWith('prāṇāyāma') || label.startsWith('pratyāhāra') ? 3 : 1;
          const choice = app.getByLabelText(new RegExp(`^Lesson ${lesson},`));
          if (!choice.props.accessibilityState.checked) {
            await fireEvent.press(choice);
            await fireEvent.press(app.getByLabelText(/^Choose (character|word)$/));
          }
        }
        await fireEvent.press(app.getByLabelText(new RegExp(`^${label}`)));
      };
      const measure = () => fireEvent(app.getByTestId('writing-surface'), 'layout', { nativeEvent: { layout: available } });
      const frameSize = () => {
        const { width, height } = StyleSheet.flatten(app.getByTestId('writing-canvas-frame').props.style);
        return { width, height };
      };
      for (const [group, label] of [['Alphabet', 'a, अ'], ['Mātrā', 'kḹ, कॣ'], ['Virāma', 'k, क्'], ['Saṃyuktākṣara', 'kṣa, क्ष']]) {
        await select(group, label);
        await measure();
        expect(frameSize()).toEqual({ width: Math.min(available.width, available.height), height: Math.min(available.width, available.height) });
      }
      for (const label of ['devanāgarī, देवनागरी', 'prāṇāyāma, प्राणायाम', 'pratyāhāra, प्रत्याहार']) {
        await select('Words', label);
        await measure();
        expect(frameSize()).toEqual(available);
        const canvas = app.getByLabelText('Drawing canvas');
        await fireEvent(canvas, 'layout', { nativeEvent: { layout: frameSize() } });
        const guide = app.getByTestId('vector-template-guide');
        expect(guide.props.width).toBeLessThanOrEqual(available.width);
        expect(guide.props.height).toBeLessThanOrEqual(available.height);
        expect(app.queryByLabelText('Stroke order')).toBeNull();
      }
      await select('Alphabet', 'a, अ');
      await fireEvent.press(app.getByLabelText('Quiz mode'));
      await measure();
      const hiddenSize = frameSize();
      await fireEvent.press(app.getByLabelText('Reveal answer'));
      expect(frameSize()).toEqual(hiddenSize);
      expect(hiddenSize.width).toBe(hiddenSize.height);
      expect(app.getByRole('button', { name: 'Pen' })).toBeTruthy();
      expect(app.getByRole('button', { name: 'Eraser' })).toBeTruthy();
      expect(app.getByLabelText('Clear drawing')).toBeTruthy();
    } finally { await act(() => Dimensions.set({ window, screen })); }
  });
  it.each([1, 2, 2.643])('preserves multiple strokes through allocated Quiz resize, erase and continued drawing at scale %s', async (fontScale) => {
    const window = Dimensions.get('window'); const screen = Dimensions.get('screen');
    const setViewport = (width: number, height: number) => act(() => Dimensions.set({ window: { ...window, width, height, fontScale }, screen: { ...screen, width, height, fontScale } }));
    await setViewport(390, 844);
    try {
      const app = await render(<App />);
      await fireEvent.press(app.getByLabelText('Quiz mode'));
      const prompt = app.getByTestId('quiz-prompt').props.accessibilityLabel;
      const canvas = app.getByLabelText('Drawing canvas');
      const allocate = async (width: number, height: number) => {
        await fireEvent(app.getByTestId('writing-surface'), 'layout', { nativeEvent: { layout: { width, height } } });
        const size = StyleSheet.flatten(app.getByTestId('writing-canvas-frame').props.style);
        await fireEvent(canvas, 'layout', { nativeEvent: { layout: { width: size.width, height: size.height } } });
        return { width: Number(size.width), height: Number(size.height) };
      };
      let size = await allocate(340, 450);
      await fireEvent.press(app.getByLabelText('Reveal answer'));
      let guideHeight = app.getByTestId('vector-template-guide').props.height;
      const event = (x: number, y: number) => ({ nativeEvent: { locationX: x, locationY: y, touches: [] } });
      const draw = async (offset: number) => {
        const y = size.height / 2 + guideHeight * offset;
        await fireEvent(canvas, 'responderGrant', event(size.width / 2 - guideHeight * 0.15, y));
        await fireEvent(canvas, 'responderMove', event(size.width / 2 + guideHeight * 0.15, y));
        await fireEvent(canvas, 'responderRelease');
      };
      await draw(-0.15); await draw(0.15);
      const paths = () => within(canvas).getAllByTestId('svg-root').filter((shape) => shape.props.stroke && shape.props.d);
      expect(paths()).toHaveLength(2);
      await setViewport(844, 390);
      size = await allocate(530, 200);
      guideHeight = app.getByTestId('vector-template-guide').props.height;
      expect(app.getByTestId('quiz-prompt').props.accessibilityLabel).toBe(prompt);
      expect(app.getByLabelText('Retry quiz question')).toBeTruthy();
      for (const [index, offset] of [-0.15, 0.15].entries()) {
        const coordinates = paths()[index].props.d.split(' ');
        expect((Number(coordinates[1]) - size.width / 2) / guideHeight).toBeCloseTo(-0.15);
        expect((Number(coordinates[2]) - size.height / 2) / guideHeight).toBeCloseTo(offset);
      }
      await fireEvent.press(app.getByRole('button', { name: 'Eraser' }));
      await fireEvent(canvas, 'responderGrant', event(size.width / 2, size.height / 2 - guideHeight * 0.15));
      await fireEvent(canvas, 'responderRelease');
      expect(paths()).toHaveLength(1);
      await fireEvent.press(app.getByRole('button', { name: 'Pen' }));
      await draw(0.3);
      expect(paths()).toHaveLength(2);
      await fireEvent.press(app.getByLabelText('Clear drawing'));
      expect(app.getByLabelText('Clear drawing').props.accessibilityState.disabled).toBe(true);
    } finally { await act(() => Dimensions.set({ window, screen })); }
  });

});

describe('unobscured content and compact controls', () => {
  it.each([1, 2])('keeps ahiṃsā and Choose word outside the bounded portrait header at scale %s', async (fontScale) => {
    const window = Dimensions.get('window'); const screen = Dimensions.get('screen');
    await act(() => Dimensions.set({ window: { ...window, width: 320, height: 568, fontScale }, screen: { ...screen, width: 320, height: 568, fontScale } }));
    try {
      const app = await render(<App />);
      await fireEvent.press(app.getByLabelText('Choose character'));
      await fireEvent.press(app.getByLabelText('Words'));
      const boundedHeader = within(app.getByTestId('workspace-controls'));
      expect(boundedHeader.queryByTestId('selected-content-context')).toBeNull();
      const context = within(app.getByTestId('workspace-selected-content'));
      expect(context.getByLabelText('Selected word: ahiṃsā, अहिंसा')).toBeTruthy();
      await fireEvent.press(context.getByRole('button', { name: 'Choose word' }));
      expect(app.getByText('Choose a template')).toBeTruthy();
    } finally { await act(() => Dimensions.set({ window, screen })); }
  });

  it('uses compact landscape activities and keeps stroke options out of the bottom tool row', async () => {
    const window = Dimensions.get('window'); const screen = Dimensions.get('screen');
    await act(() => Dimensions.set({ window: { ...window, width: 844, height: 390, fontScale: 1 }, screen: { ...screen, width: 844, height: 390, fontScale: 1 } }));
    try {
      const app = await render(<App />);
      const activities = app.getByLabelText('Activity');
      expect(StyleSheet.flatten(activities.props.style).flexDirection).toBe('row');
      await fireEvent.press(app.getByLabelText('Choose character'));
      await fireEvent.press(app.getByLabelText('a, अ'));
      const bottom = within(app.getByTestId('tracer-tools'));
      expect(bottom.queryByLabelText('Stroke order')).toBeNull();
      const sidebar = within(app.getByTestId('workspace-controls'));
      const stroke = sidebar.getByLabelText('Stroke order');
      await fireEvent(stroke, 'valueChange', false);
      expect(app.queryByTestId('stroke-order-path')).toBeNull();
      for (const mode of ['Quiz mode', 'Flashcards mode', 'Practice mode']) {
        await fireEvent.press(app.getByLabelText(mode));
        expect(app.getByLabelText(mode).props.accessibilityState.selected).toBe(true);
      }
    } finally { await act(() => Dimensions.set({ window, screen })); }
  });

  it('selects Pen and Eraser without a tick decoration', async () => {
    const app = await render(<App />);
    for (const name of ['Eraser', 'Pen']) {
      await fireEvent.press(app.getByRole('button', { name }));
      expect(app.getByRole('button', { name }).props.accessibilityState.selected).toBe(true);
      expect(app.queryAllByText('✓', { includeHiddenElements: true })).toHaveLength(0);
    }
  });
});

describe('visible Pen recovery cue', () => {
  it.each([
    { width: 320, height: 568, fontScale: 1 },
    { width: 320, height: 568, fontScale: 2 },
    { width: 844, height: 390, fontScale: 1 },
    { width: 844, height: 390, fontScale: 2 },
  ])('keeps the empty-canvas Eraser cue inside layout at $width / $fontScale', async (size) => {
    const window = Dimensions.get('window'); const screen = Dimensions.get('screen');
    await act(() => Dimensions.set({ window: { ...window, ...size }, screen: { ...screen, ...size } }));
    try {
      const app = await render(<App />);
      await fireEvent.press(app.getByLabelText('Choose character'));
      await fireEvent.press(app.getByLabelText('Words'));
      const canvas = app.getByLabelText('Drawing canvas');
      await fireEvent(canvas, 'layout', { nativeEvent: { layout: { width: 260, height: 180 } } });
      const reserved = StyleSheet.flatten(app.getByTestId('tracer-tool-cue').props.style);
      expect(reserved.minHeight).toBeGreaterThanOrEqual(16 * size.fontScale);
      await fireEvent.press(app.getByRole('button', { name: 'Eraser' }));
      await fireEvent(canvas, 'responderGrant', { nativeEvent: { identifier: 1, locationX: 30, locationY: 40, touches: [] } });
      await fireEvent(canvas, 'responderMove', { nativeEvent: { identifier: 1, locationX: 80, locationY: 40, touches: [] } });
      await fireEvent(canvas, 'responderRelease');
      const cue = app.getByText('Tap Pen to draw');
      // Android may clip children outside their native parent: the cue must
      // take layout space rather than float above its tool slot over the canvas.
      expect(StyleSheet.flatten(cue.props.style).position).not.toBe('absolute');
      expect(within(app.getByTestId('tracer-tool-cue')).getByText('Tap Pen to draw')).toBe(cue);
      expect(StyleSheet.flatten(app.getByTestId('tracer-tool-cue').props.style)).toEqual(reserved);
      expect(app.getByRole('button', { name: 'Eraser' }).props.accessibilityState.selected).toBe(true);
      expect(app.getByLabelText('Clear drawing').props.accessibilityState.disabled).toBe(true);
      await fireEvent.press(app.getByRole('button', { name: 'Pen' }));
      expect(app.queryByText('Tap Pen to draw')).toBeNull();
    } finally { await act(() => Dimensions.set({ window, screen })); }
  });
});

describe('Eraser recovery with existing ink', () => {
  it.each([
    { width: 320, height: 568, fontScale: 1 },
    { width: 320, height: 568, fontScale: 2 },
    { width: 844, height: 390, fontScale: 1 },
    { width: 844, height: 390, fontScale: 2 },
  ])('prompts after an Eraser gesture misses the drawing at $width / $fontScale', async (size) => {
    const window = Dimensions.get('window'); const screen = Dimensions.get('screen');
    await act(() => Dimensions.set({ window: { ...window, ...size }, screen: { ...screen, ...size } }));
    try {
      const app = await render(<App />);
      await fireEvent.press(app.getByLabelText('Choose character'));
      await fireEvent.press(app.getByLabelText('Words'));
      for (const mode of ['Practice mode', 'Quiz mode']) {
        if (mode === 'Quiz mode') {
          await fireEvent.press(app.getByLabelText('Choose word'));
          await fireEvent.press(app.getByLabelText('Alphabet'));
        }
        await fireEvent.press(app.getByLabelText(mode));
        const canvas = app.getByLabelText('Drawing canvas');
        await fireEvent(canvas, 'layout', { nativeEvent: { layout: { width: 260, height: 180 } } });
        const sample = (x: number, y: number) => ({ nativeEvent: { identifier: 1, locationX: x, locationY: y, touches: [] } });
        const tap = async (x: number, y: number) => {
          await fireEvent(canvas, 'responderGrant', sample(x, y));
          await fireEvent(canvas, 'responderRelease');
        };
        const marks = () => within(canvas).queryAllByTestId('svg-shape');
        await fireEvent.press(app.getByRole('button', { name: 'Pen' }));
        await tap(30, 40); await tap(100, 40);
        const before = marks().map((mark) => mark.props);
        await fireEvent.press(app.getByRole('button', { name: 'Eraser' }));
        expect(app.queryByText('Tap Pen to draw')).toBeNull();
        await fireEvent(canvas, 'responderGrant', sample(200, 130));
        await fireEvent(canvas, 'responderMove', sample(230, 130));
        await fireEvent(canvas, 'responderRelease');
        expect(app.getByText('Tap Pen to draw')).toBeTruthy();
        expect(marks().map((mark) => mark.props)).toEqual(before);
        expect(app.getByRole('button', { name: 'Eraser' }).props.accessibilityState.selected).toBe(true);
        await fireEvent.press(app.getByRole('button', { name: 'Pen' }));
        expect(app.queryByText('Tap Pen to draw')).toBeNull();
        await fireEvent.press(app.getByRole('button', { name: 'Eraser' }));
        await fireEvent(canvas, 'responderGrant', sample(200, 130));
        await fireEvent(canvas, 'responderMove', sample(230, 130));
        await fireEvent(canvas, 'responderTerminate');
        await fireEvent(canvas, 'responderRelease');
        expect(app.queryByText('Tap Pen to draw')).toBeNull();
        // Start and finish in blank space, but erase one stroke along the way.
        // A useful erasing gesture must not prompt for Pen just because its tail misses.
        await fireEvent(canvas, 'responderGrant', sample(10, 40));
        await fireEvent(canvas, 'responderMove', sample(50, 40));
        await fireEvent(canvas, 'responderMove', sample(70, 40));
        await fireEvent(canvas, 'responderRelease');
        expect(marks()).toHaveLength(1);
        expect(app.queryByText('Tap Pen to draw')).toBeNull();
        await tap(100, 40);
        expect(marks()).toHaveLength(0);
        expect(app.getByText('Tap Pen to draw')).toBeTruthy();
        await fireEvent.press(app.getByRole('button', { name: 'Pen' }));
      }
    } finally { await act(() => Dimensions.set({ window, screen })); }
  });
});


describe('enlarged Quiz workspace presentation (#156)', () => {
  it.each([{ width: 375, height: 667 }, { width: 844, height: 390 }])('reserves writing space at $width × $height', async ({ width, height }) => {
    const window = Dimensions.get('window'); const screen = Dimensions.get('screen');
    await act(() => Dimensions.set({ window: { ...window, width, height, fontScale: 2.643 }, screen: { ...screen, width, height, fontScale: 2.643 } }));
    try {
      const app = await render(<App />);
      if (width > height) expect(StyleSheet.flatten(app.getByTestId('workspace-controls').props.style).width).toBe('50%');
      await fireEvent.press(app.getByLabelText('Quiz mode'));
      expect(app.getByTestId('workspace-activities-first')).toBeTruthy();
      const prompt = app.getByTestId('quiz-prompt').props.accessibilityLabel;
      const body = app.getByTestId('writing-body');
      expect(StyleSheet.flatten(body.props.style).flexDirection).toBe(width > height ? 'row' : 'column');
      expect(StyleSheet.flatten(app.getByTestId('tracer-tool-row').props.style).flexDirection).toBe(width > height ? 'column' : 'row');
      const header = StyleSheet.flatten(app.getByTestId('workspace-controls').props.style);
      if (width < height) expect(header.maxHeight).toBe('16%');
      expect(app.getByRole('button', { name: 'Pen' }).props.accessibilityState.selected).toBe(true);
      await fireEvent.press(app.getByLabelText('Reveal answer'));
      expect(app.getByLabelText('Retry quiz question')).toBeTruthy();
      expect(app.getByTestId('quiz-prompt').props.accessibilityLabel).toBe(prompt);
      expect(StyleSheet.flatten(app.getByLabelText('Retry quiz question').props.style).minHeight).toBeGreaterThanOrEqual(48);
      expect(app.getByTestId('writing-body')).toBeTruthy();
    } finally { await act(() => Dimensions.set({ window, screen })); }
  });
});
