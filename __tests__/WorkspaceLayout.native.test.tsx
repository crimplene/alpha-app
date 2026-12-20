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
        await fireEvent.press(app.getByLabelText('Choose Sanskrit character template'));
        if (!app.getByLabelText(group).props.accessibilityState.checked) {
          await fireEvent.press(app.getByLabelText(group));
          await fireEvent.press(app.getByLabelText('Choose Sanskrit character template'));
        }
        if (group === 'Words') {
          const lesson = label.startsWith('prāṇāyāma') || label.startsWith('pratyāhāra') ? 3 : 1;
          const choice = app.getByLabelText(new RegExp(`^Lesson ${lesson},`));
          if (!choice.props.accessibilityState.checked) {
            await fireEvent.press(choice);
            await fireEvent.press(app.getByLabelText('Choose Sanskrit character template'));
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
  it.each([1, 2])('preserves multiple strokes through allocated Quiz resize, erase and continued drawing at scale %s', async (fontScale) => {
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
