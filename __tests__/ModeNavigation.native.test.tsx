import { fireEvent, renderRouter, testRouter } from 'expo-router/testing-library';
import { describe, expect, it, jest } from '@jest/globals';
import RootLayout from '../src/app/_layout';
import PracticeRoute from '../src/app/index';
import QuizRoute from '../src/app/quiz';
import FlashcardsRoute from '../src/app/flashcards';
import { loadFlashcardStats, saveFlashcardStats } from '../flashcardStats';
import AsyncStorage from '@react-native-async-storage/async-storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const routes = {
  _layout: RootLayout,
  index: PracticeRoute,
  quiz: QuizRoute,
  flashcards: FlashcardsRoute,
};

describe('mode navigation', () => {
  it('starts due review when Flashcards is the initial route', async () => {
    await AsyncStorage.clear();
    await saveFlashcardStats({ श: { attempts: 1, successes: 0 } });

    const app = await renderRouter(routes, { initialUrl: '/flashcards' });
    expect(await app.findByLabelText('Flashcard character श')).toBeTruthy();
    expect(app.getByLabelText('Review due cards').props.accessibilityState.selected).toBe(true);
    expect(app.getByText('Success 0')).toBeTruthy();
  });

  it('starts mixed practice on direct entry when no cards are due', async () => {
    await AsyncStorage.clear();

    const app = await renderRouter(routes, { initialUrl: '/flashcards' });
    expect(await app.findByLabelText(/^Flashcard character /)).toBeTruthy();
    expect(app.getByLabelText('Mixed practice').props.accessibilityState.selected).toBe(true);
  });

  it('starts due review after retrying a failed progress load', async () => {
    await AsyncStorage.clear();
    await AsyncStorage.setItem('flashcard-character-stats', '{');
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const app = await renderRouter(routes, { initialUrl: '/flashcards' });
      const retry = await app.findByLabelText('Retry loading flashcard progress');
      expect(app.queryByLabelText(/^Flashcard character /)).toBeNull();

      await saveFlashcardStats({ श: { attempts: 1, successes: 0 } });
      await fireEvent.press(retry);

      expect(await app.findByLabelText('Flashcard character श')).toBeTruthy();
      expect(app.getByLabelText('Review due cards').props.accessibilityState.selected).toBe(true);
    } finally {
      log.mockRestore();
    }
  });

  it('opens Practice, follows mode tabs, and starts fresh sessions when going back', async () => {
    await AsyncStorage.clear();
    await saveFlashcardStats({ अ: { attempts: 1, successes: 0 } });
    const app = await renderRouter(routes);

    expect(app.getPathname()).toBe('/');
    expect(app.getByLabelText('Practice mode').props.accessibilityState.selected).toBe(true);

    await fireEvent.press(app.getByLabelText('Ink and pen settings'));
    await fireEvent.press(app.getByLabelText('Blue ink'));
    await fireEvent.press(app.getByLabelText('Done'));

    const canvas = app.getByLabelText('Drawing canvas');
    await fireEvent(canvas, 'layout', { nativeEvent: { layout: { width: 300, height: 400 } } });
    await fireEvent(canvas, 'responderGrant', {
      nativeEvent: { locationX: 150, locationY: 200, touches: [] },
    });
    await fireEvent(canvas, 'responderRelease');
    const clearDisabled = () => app.getByLabelText('Clear drawing').props.accessibilityState.disabled;
    expect(clearDisabled()).toBe(false);

    await fireEvent.press(app.getByLabelText('Quiz mode'));
    expect(clearDisabled()).toBe(true);
    expect(app.getPathname()).toBe('/quiz');
    expect(app.getByTestId('quiz-prompt')).toBeTruthy();
    await fireEvent.press(app.getByText('Reveal'));
    expect(app.getByText('Retry')).toBeTruthy();

    await fireEvent.press(app.getByLabelText('Quiz mode'));
    expect(app.getByText('Retry')).toBeTruthy();
    await fireEvent.press(app.getByLabelText('Flashcards mode'));
    expect(app.getPathname()).toBe('/flashcards');
    expect(app.getByTestId('flashcard-screen')).toBeTruthy();
    expect(app.getByText('Success 0')).toBeTruthy();
    await fireEvent.press(app.getByLabelText('Flashcard option a'));
    expect(app.getByText('Success 1')).toBeTruthy();
    await fireEvent.press(app.getByLabelText('Flashcards mode'));
    expect(app.getByText('Success 1')).toBeTruthy();

    await testRouter.back('/quiz');
    expect(app.getByText('Reveal')).toBeTruthy();
    await testRouter.back('/');
    expect(clearDisabled()).toBe(true);
    await fireEvent.press(app.getByLabelText('Ink and pen settings'));
    expect(app.getByLabelText('Blue ink').props.accessibilityState.checked).toBe(true);
    await fireEvent.press(app.getByLabelText('Done'));

    await fireEvent.press(app.getByLabelText('Flashcards mode'));
    expect(app.getByText('Success 0')).toBeTruthy();
    expect(app.getByText('Review due (0)')).toBeTruthy();
    expect((await loadFlashcardStats())['अ'].successes).toBe(1);
  });
});
