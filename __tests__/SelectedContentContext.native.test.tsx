import { act, fireEvent, render, waitFor, within } from '@testing-library/react-native';
import { Dimensions, StyleSheet } from 'react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import * as mockReact from 'react';
import type { PropsWithChildren } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../test-support/TestApp';
import { getCharacterTemplate } from '../characterCatalog';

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

describe('selected catalog context', () => {
  it.each([
    { width: 320, height: 568, fontScale: 1 },
    { width: 320, height: 568, fontScale: 2 },
    { width: 844, height: 390, fontScale: 1 },
    { width: 844, height: 390, fontScale: 2 },
  ])('shows each Practice form once with its name outside the canvas at $width / $fontScale', async (size) => {
    const window = Dimensions.get('window'); const screen = Dimensions.get('screen');
    await act(() => Dimensions.set({ window: { ...window, ...size }, screen: { ...screen, ...size } }));
    try {
      const app = await render(<App />);
      const select = async (group: string, id: string, label: string, lesson = 1) => {
        await fireEvent.press(app.getByRole('button', { name: /^Choose (character|word)$/ }));
        if (!app.getByLabelText(group).props.accessibilityState.checked) {
          await fireEvent.press(app.getByLabelText(group));
          await fireEvent.press(app.getByRole('button', { name: /^Choose (character|word)$/ }));
        }
        if (group === 'Words') {
          const choice = app.getByLabelText(new RegExp(`^Lesson ${lesson},`));
          if (!choice.props.accessibilityState.checked) {
            await fireEvent.press(choice);
            await fireEvent.press(app.getByRole('button', { name: 'Choose word' }));
          }
        }
        await fireEvent.press(app.getByLabelText(new RegExp(`^${label}`)));
        const context = within(app.getByTestId('selected-content-context'));
        expect(StyleSheet.flatten(context.getByTestId('selected-content-choice-row').props.style).flexDirection).toBe(size.fontScale >= 1.3 ? 'column' : 'row');
        const template = getCharacterTemplate(id)!;
        expect(context.getByText(template.transliteration)).toBeTruthy();
        expect(app.getAllByText(template.transliteration)).toHaveLength(1);
        expect(context.queryByTestId('character-preview-vector')).toBeNull();
        expect(context.queryByTestId('selected-content-preview')).toBeNull();
        const canvas = app.getByLabelText('Drawing canvas');
        await fireEvent(canvas, 'layout', { nativeEvent: { layout: { width: 260, height: 180 } } });
        const guide = within(canvas).getByTestId('vector-template-guide');
        expect(within(guide).getAllByTestId('svg-root')[0].props.d).toBe(template.artwork.kind === 'vector' ? template.artwork.outline.path : '');
        expect(within(canvas).queryByText(template.transliteration)).toBeNull();
        expect(context.getByRole('button', { name: group === 'Words' ? 'Choose word' : 'Choose character' })).toBeTruthy();
      };
      await select('Alphabet', 'alphabet:a', 'a, अ');
      await select('Mātrā', 'matras:kḹ', 'kḹ, कॣ');
      await select('Virāma', 'virama:ka', 'k, क्');
      await select('Saṃyuktākṣara', 'samyuktakshara:kṣa', 'kṣa, क्ष');
      await select('Words', 'words:devanāgarī', 'devanāgarī, देवनागरी');
      await select('Words', 'words:prāṇāyāma', 'prāṇāyāma, प्राणायाम', 3);
      await select('Words', 'words:pratyāhāra', 'pratyāhāra, प्रत्याहार', 3);
      await select('Alphabet', 'alphabet:a', 'a, अ');
      await fireEvent.press(app.getByLabelText('Quiz mode'));
      expect(app.queryByTestId('selected-content-context')).toBeNull();
      expect(app.queryByTestId('character-preview-vector')).toBeNull();
      expect(app.queryByLabelText(/^Devanāgarī answer:/)).toBeNull();
      const prompt = app.getByTestId('quiz-prompt').props.accessibilityLabel;
      const id = 'alphabet:' + prompt.replace('Quiz prompt: ', '');
      await fireEvent.press(app.getByLabelText('Reveal answer'));
      const expected = getCharacterTemplate(id)!;
      expect(app.getByTestId('character-preview-path').props.d).toBe(expected.artwork.kind === 'vector' ? expected.artwork.outline.path : '');
      const geometry = StyleSheet.flatten(app.getByTestId('quiz-answer-slot').props.style);
      for (const action of ['Retry quiz question', 'Next quiz question', 'Previous quiz question']) {
        await fireEvent.press(app.getByLabelText(action));
        expect(app.queryByTestId('character-preview-vector')).toBeNull();
        expect(app.queryByLabelText(/^Devanāgarī answer:/)).toBeNull();
        await fireEvent.press(app.getByLabelText('Reveal answer'));
      }
      expect(StyleSheet.flatten(app.getByTestId('quiz-answer-slot').props.style).height).toBe(geometry.height);
      await fireEvent.press(app.getByLabelText('Flashcards mode'));
      expect(app.queryByTestId('selected-content-context')).toBeNull();
    } finally { await act(() => Dimensions.set({ window, screen })); }
  });
});
