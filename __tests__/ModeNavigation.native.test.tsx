import { fireEvent, renderRouter, testRouter } from 'expo-router/testing-library';
import { describe, expect, it, jest } from '@jest/globals';
import RootLayout from '../src/app/_layout';
import PracticeRoute from '../src/app/index';
import QuizRoute from '../src/app/quiz';
import FlashcardsRoute from '../src/app/flashcards';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

describe('mode navigation', () => {
  it('opens Practice, follows mode tabs, and starts fresh sessions when going back', async () => {
    const app = await renderRouter({
      _layout: RootLayout,
      index: PracticeRoute,
      quiz: QuizRoute,
      flashcards: FlashcardsRoute,
    });

    expect(app.getPathname()).toBe('/');
    expect(app.getByLabelText('Practice mode').props.accessibilityState.selected).toBe(true);

    await fireEvent.press(app.getByLabelText('Quiz mode'));
    expect(app.getPathname()).toBe('/quiz');
    expect(app.getByTestId('quiz-prompt')).toBeTruthy();
    await fireEvent.press(app.getByText('Reveal'));
    expect(app.getByText('Retry')).toBeTruthy();

    await fireEvent.press(app.getByLabelText('Quiz mode'));
    expect(app.getByText('Retry')).toBeTruthy();
    await fireEvent.press(app.getByLabelText('Flashcards mode'));
    expect(app.getPathname()).toBe('/flashcards');
    expect(app.getByTestId('flashcard-screen')).toBeTruthy();

    await testRouter.back('/quiz');
    expect(app.getByText('Reveal')).toBeTruthy();
    await testRouter.back('/');
    expect(app.getByLabelText('Drawing canvas')).toBeTruthy();
  });
});
