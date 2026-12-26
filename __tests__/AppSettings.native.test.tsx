import { act, fireEvent, render, waitFor, within } from '@testing-library/react-native';
import { Dimensions, StyleSheet } from 'react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import * as mockReact from 'react';
import type { PropsWithChildren } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../test-support/TestApp';
import { getInkWidth } from '../tracerGeometry';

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

describe('app-wide Settings', () => {
  it.each(['Practice', 'Quiz', 'Flashcards'])('opens and dismisses Settings from %s without workspace ink controls', async (mode) => {
    const app = await render(<App />);
    await fireEvent.press(app.getByLabelText(`${mode} mode`));
    expect(app.queryByLabelText('Ink and pen settings')).toBeNull();
    expect(app.queryByLabelText('Blue ink')).toBeNull();
    await fireEvent.press(app.getByRole('button', { name: 'Settings' }));
    const modal = app.getByTestId('app-settings-modal');
    expect(within(modal).getByLabelText('Pen thickness')).toBeTruthy();
    expect(within(modal).getByLabelText('Light theme')).toBeTruthy();
    await fireEvent.press(app.getByLabelText('Blue ink'));
    await fireEvent(app.getByLabelText('Pen thickness'), 'valueChange', 2);
    await fireEvent(modal, 'requestClose');
    expect(app.queryByTestId('app-settings-modal')).toBeNull();
    await fireEvent.press(app.getByRole('button', { name: 'Settings' }));
    expect(app.getByLabelText('Blue ink').props.accessibilityState.checked).toBe(true);
    await fireEvent.press(app.getByLabelText('Close settings'));
    expect(app.queryByTestId('app-settings-modal')).toBeNull();
    if (mode !== 'Flashcards') {
      const pen = app.getByRole('button', { name: 'Pen' });
      expect(pen.props.accessibilityValue.text).toBe('Blue ink, Bold thickness');
      expect(within(pen).queryByTestId('pen-settings-indicator')).toBeNull();
      await fireEvent.press(pen);
      expect(app.queryByTestId('app-settings-modal')).toBeNull();
    }
    await waitFor(async () => expect(await AsyncStorage.getItem('drawing-preferences')).toContain('"penWidth":7'));
  });

  it.each([
    { width: 320, height: 568, fontScale: 1 },
    { width: 320, height: 568, fontScale: 2 },
    { width: 844, height: 390, fontScale: 1 },
    { width: 844, height: 390, fontScale: 2 },
    { width: 1100, height: 760, fontScale: 2 },
  ])('preserves revealed Quiz ink and applies settings at $width / $fontScale', async (size) => {
    const window = Dimensions.get('window'); const screen = Dimensions.get('screen');
    await act(() => Dimensions.set({ window: { ...window, ...size }, screen: { ...screen, ...size } }));
    try {
      const app = await render(<App />);
      await fireEvent.press(app.getByLabelText('Quiz mode'));
      const prompt = app.getByTestId('quiz-prompt').props.accessibilityLabel;
      const canvas = app.getByLabelText('Drawing canvas');
      await fireEvent(canvas, 'layout', { nativeEvent: { layout: { width: 250, height: 180 } } });
      const draw = async (x: number) => {
        await fireEvent(canvas, 'responderGrant', { nativeEvent: { locationX: x, locationY: 60, touches: [] } });
        await fireEvent(canvas, 'responderRelease');
      };
      await draw(30);
      await fireEvent.press(app.getByLabelText('Reveal answer'));
      await fireEvent.press(app.getByLabelText('Settings'));
      await fireEvent.press(app.getByLabelText('Blue ink'));
      await fireEvent(app.getByLabelText('Pen thickness'), 'valueChange', 0);
      if (size.fontScale === 2) await fireEvent.press(app.getByLabelText('Dark theme'));
      expect(app.getByTestId('settings-content').type).toBeTruthy();
      await fireEvent.press(app.getByLabelText('Done'));
      expect(app.getByTestId('quiz-prompt').props.accessibilityLabel).toBe(prompt);
      expect(app.getByLabelText('Retry quiz question')).toBeTruthy();
      expect(app.getByLabelText(/^Devanāgarī answer:/)).toBeTruthy();
      expect(app.getByTestId('svg-shape').props.cx).toBe(30);
      await draw(100);
      const marks = app.getAllByTestId('svg-shape');
      expect(marks).toHaveLength(2);
      expect(marks[1].props.fill).toBe(size.fontScale === 2 ? '#78ACDD' : '#4577A8');
      expect(marks[1].props.r).toBe(getInkWidth(2, size) / 2);
      expect(app.queryByTestId('pen-settings-indicator')).toBeNull();
      expect(app.queryByTestId('docked-ink-settings')).toBeNull();
    } finally { await act(() => Dimensions.set({ window, screen })); }
  });
});


describe('Gold display mapping through Settings and drawing', () => {
  it.each(['Practice', 'Quiz'])('retains saved Gold/Fine and recolours existing %s ink through both themes', async (mode) => {
    const app = await render(<App />);
    if (mode === 'Practice') {
      await fireEvent.press(app.getByLabelText('Choose character'));
      await fireEvent.press(app.getByLabelText('a, अ'));
    } else await fireEvent.press(app.getByLabelText('Quiz mode'));
    await fireEvent.press(app.getByLabelText('Settings'));
    await fireEvent.press(app.getByLabelText('Gold ink'));
    await fireEvent(app.getByLabelText('Pen thickness'), 'valueChange', 0);
    await fireEvent.press(app.getByLabelText('Done'));
    const canvas = app.getByLabelText('Drawing canvas');
    await fireEvent(canvas, 'layout', { nativeEvent: { layout: { width: 260, height: 180 } } });
    const sample = (x: number) => ({ nativeEvent: { identifier: 1, locationX: x, locationY: 50, touches: [] } });
    await fireEvent(canvas, 'responderGrant', sample(30));
    await fireEvent(canvas, 'responderMove', sample(100));
    await fireEvent(canvas, 'responderRelease');
    if (mode === 'Quiz') await fireEvent.press(app.getByLabelText('Reveal answer'));
    const path = () => within(canvas).getAllByTestId('svg-root').find((node) => node.props.stroke && node.props.d)!;
    const geometry = { d: path().props.d, strokeWidth: path().props.strokeWidth };
    const colours = [
      ['Light theme', '#96651F'],
      ['Dark theme', '#F0BD65'],
      ['Light theme', '#96651F'],
    ];
    for (const [theme, expected] of colours) {
      await fireEvent.press(app.getByLabelText('Settings'));
      await fireEvent.press(app.getByLabelText(theme));
      const gold = app.getByLabelText('Gold ink');
      expect(gold.props.accessibilityState.checked).toBe(true);
      const swatch = gold.children[0];
      if (typeof swatch === 'string') throw new Error('Expected the ink colour swatch');
      expect(StyleSheet.flatten(swatch.props.style).backgroundColor).toBe(expected);
      await fireEvent.press(app.getByLabelText('Done'));
      expect(path().props.stroke).toBe(expected);
      expect({ d: path().props.d, strokeWidth: path().props.strokeWidth }).toEqual(geometry);
      expect(app.getByRole('button', { name: 'Pen' }).props.accessibilityValue.text).toBe('Gold ink, Fine thickness');
      expect(app.getByTestId('vector-template-guide')).toBeTruthy();
      if (mode === 'Quiz') expect(app.getByLabelText('Retry quiz question')).toBeTruthy();
    }
    await waitFor(async () => expect(JSON.parse((await AsyncStorage.getItem('drawing-preferences'))!))
      .toMatchObject({ inkColor: '#C18A35', penWidth: 2 }));
    await app.unmount();
    const relaunched = await render(<App />);
    await fireEvent.press(relaunched.getByLabelText('Settings'));
    expect(relaunched.getByLabelText('Gold ink').props.accessibilityState.checked).toBe(true);
    expect(relaunched.getByLabelText('Pen thickness').props.accessibilityValue.now).toBe(0);
  });
});
