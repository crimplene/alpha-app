// Runtime validation coverage for template picking in the browser renderer.
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import * as mockReact from 'react';
import type { PropsWithChildren } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../test-support/TestApp';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('react-native-safe-area-context', () => {
  const SafeAreaView = jest.requireActual<typeof import('react-native')>('react-native-web').View;

  return {
    SafeAreaProvider: ({ children }: PropsWithChildren) =>
      mockReact.createElement(mockReact.Fragment, null, children),
    SafeAreaView,
  };
});

jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: ({ children, testID }: PropsWithChildren<{ testID?: string }>) => mockReact.createElement('svg', { 'data-testid': testID }, children),
  Circle: () => null,
  Path: ({ d, testID }: { d: string; testID?: string }) => mockReact.createElement('path', { d, 'data-testid': testID }),
}));

const renderReadyApp = async () => {
  await act(async () => {
    render(<App />);
  });
};

describe('web template picker', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('starts a quiz with a hidden Devanāgarī answer and reveals it on request', async () => {
    await renderReadyApp();

    fireEvent.click(screen.getByRole('tab', { name: 'Quiz mode' }));
    expect(screen.getByLabelText(/^Quiz prompt:/)).toBeTruthy();
    expect(screen.queryByLabelText(/^Devanāgarī answer:/)).toBeNull();
    expect(screen.getByTestId('quiz-answer-slot').style.opacity).toBe('0');
    expect(screen.getByTestId('quiz-answer-slot').getAttribute('aria-hidden')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: 'Reveal answer' }));
    expect(screen.getByLabelText(/^Devanāgarī answer:/)).toBeTruthy();
    expect(screen.getByTestId('character-preview-path').getAttribute('d')).toBeTruthy();
  });

  it('shows three flashcard choices without the drawing workspace', async () => {
    await renderReadyApp();
    fireEvent.click(screen.getByRole('tab', { name: 'Flashcards mode' }));

    await waitFor(() => {
      expect(screen.getByTestId('flashcard-screen')).toBeTruthy();
      expect(screen.getAllByRole('radio', { name: /^Flashcard option / })).toHaveLength(3);
    });
    expect(screen.getByRole('tab', { name: 'Review due cards' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Mixed practice' })).toBeTruthy();
    expect(screen.queryByLabelText('Drawing canvas')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Clear drawing' })).toBeNull();
  });

  it('switches appearance from the settings dialog and persists dark mode', async () => {
    await renderReadyApp();
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Dark theme' }));

    await waitFor(async () => {
      expect(await AsyncStorage.getItem('app-theme')).toBe('dark');
    });
    await waitFor(() => {
      expect(
        screen.getByRole('radio', { name: 'Dark theme' }).getAttribute('style'),
      ).toContain('rgb(52, 74, 59)');
    });
  });

  it('restores drawing preferences in a browser session', async () => {
    await AsyncStorage.setItem(
      'drawing-preferences',
      JSON.stringify({ inkColor: '#4577A8', penWidth: 7 }),
    );
    await renderReadyApp();
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));

    await waitFor(() => {
      expect(screen.getByLabelText('Blue ink').firstElementChild?.getAttribute('style')).toContain(
        'rgb(69, 119, 168)',
      );
      expect(screen.getAllByText('Bold')).toHaveLength(1);
    });
  });

  it('opens the picker and applies a selected word template', async () => {
    await renderReadyApp();

    fireEvent.click(screen.getByRole('button', { name: /^Choose (character|word)$/ }));
    fireEvent.click(screen.getByRole('radio', { name: 'Words' }));

    expect(screen.getAllByText('अहिंसा').length).toBeGreaterThan(0);
  });
});
