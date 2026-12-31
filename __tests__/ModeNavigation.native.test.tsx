import { fireEvent, renderRouter, testRouter, waitFor } from 'expo-router/testing-library';
import { describe, expect, it, jest } from '@jest/globals';
import RootLayout from '../src/app/_layout';
import PracticeRoute from '../src/app/index';
import QuizRoute from '../src/app/quiz';
import FlashcardsRoute from '../src/app/flashcards';
import { readRecognitionStats, seedRecognitionStats, alphabetKey } from '../test-support/recognitionProgress';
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
    await seedRecognitionStats({ श: { attempts: 1, successes: 0 } });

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

  it('ignores malformed legacy progress and saves the next answer in the new store', async () => {
    await AsyncStorage.clear();
    await AsyncStorage.setItem('flashcard-character-stats', '{');
    const app = await renderRouter(routes, { initialUrl: '/flashcards' });

    const card = await app.findByLabelText(/^Flashcard character /);
    const letter = card.props.accessibilityLabel.replace('Flashcard character ', '');
    expect(app.getByLabelText('Mixed practice').props.accessibilityState.selected).toBe(true);
    expect(await AsyncStorage.getItem('flashcard-character-stats')).toBe('{');

    await fireEvent.press(app.getAllByLabelText(/^Flashcard option /)[0]);
    await waitFor(async () => {
      expect((await readRecognitionStats())[alphabetKey(letter)]?.attempts).toBe(1);
    });
  });

  it('starts due review after retrying a transient Flashcards storage error', async () => {
    await AsyncStorage.clear();
    await seedRecognitionStats({ श: { attempts: 1, successes: 0 } });
    const getItem = jest.mocked(AsyncStorage.getItem);
    const read = getItem.getMockImplementation();
    if (!read) throw new Error('Expected the AsyncStorage mock to have a read implementation');
    getItem.mockImplementation(async (key) => {
      if (key === 'recognition-progress-v2') throw new Error('Storage unavailable');
      return read(key);
    });
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const app = await renderRouter(routes, { initialUrl: '/flashcards' });
      const retry = await app.findByLabelText('Retry loading flashcard progress');
      expect(app.queryByLabelText(/^Flashcard character /)).toBeNull();

      getItem.mockImplementation(read);
      await fireEvent.press(retry);

      expect(await app.findByLabelText('Flashcard character श')).toBeTruthy();
      expect(app.getByLabelText('Review due cards').props.accessibilityState.selected).toBe(true);
    } finally {
      getItem.mockImplementation(read);
      log.mockRestore();
    }
  });

  it('opens Practice, follows mode tabs, and starts fresh sessions when going back', async () => {
    await AsyncStorage.clear();
    await seedRecognitionStats({ अ: { attempts: 1, successes: 0 } });
    const app = await renderRouter(routes);

    expect(app.getPathname()).toBe('/');
    expect(app.getByLabelText('Practice mode').props.accessibilityState.selected).toBe(true);

    await fireEvent.press(app.getByLabelText('Settings'));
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
    await fireEvent.press(app.getByLabelText('Settings'));
    expect(app.getByLabelText('Blue ink').props.accessibilityState.checked).toBe(true);
    await fireEvent.press(app.getByLabelText('Done'));

    await fireEvent.press(app.getByLabelText('Flashcards mode'));
    expect(app.getByText('Success 0')).toBeTruthy();
    expect(app.getByText('Review due (0)')).toBeTruthy();
    expect((await readRecognitionStats())[alphabetKey('अ')].successes).toBe(1);
  });
});

it.each(['Mātrā', 'Virāma', 'Saṃyuktākṣara', 'Words'])('keeps unavailable activities visible without leaving %s Practice', async (source) => {
  await AsyncStorage.clear();
  const app = await renderRouter(routes);
  await fireEvent.press(app.getByLabelText('Choose character'));
  await fireEvent.press(app.getByLabelText(source));
  const selected = app.getByLabelText(/^Selected (word|character):/).props.accessibilityLabel;
  const canvas = app.getByLabelText('Drawing canvas');
  await fireEvent(canvas, 'layout', { nativeEvent: { layout: { width: 300, height: 400 } } });
  await fireEvent(canvas, 'responderGrant', { nativeEvent: { locationX: 150, locationY: 200, touches: [] } });
  await fireEvent(canvas, 'responderRelease');

  expect(app.getAllByRole('tab').map((tab) => tab.props.accessibilityLabel)).toEqual(['Practice mode', 'Quiz mode', 'Flashcards mode']);
  for (const label of ['Quiz mode', 'Flashcards mode']) {
    expect(app.getByLabelText(label)).toHaveProperty('props.accessibilityState.disabled', true);
    await fireEvent.press(app.getByLabelText(label));
    expect(app.getPathname()).toBe('/');
    expect(app.getByLabelText(selected)).toBeTruthy();
    expect(app.getByLabelText('Clear drawing')).toHaveProperty('props.accessibilityState.disabled', false);
  }
  expect(app.getByText('Quiz and Flashcards are unavailable for this selection.')).toBeTruthy();
  expect(app.getByText('Available for Alphabet.')).toBeTruthy();
  expect(app.getByRole('button', { name: 'Choose Alphabet' })).toBeTruthy();
  expect(app.queryByTestId('quiz-prompt')).toBeNull();
  expect(app.queryByLabelText(/^Flashcard character /)).toBeNull();
});

it('changes content only through Choose Alphabet, then enables supported activities without changing saved progress', async () => {
  await AsyncStorage.clear();
  await seedRecognitionStats({ श: { attempts: 2, successes: 1 } });
  const app = await renderRouter(routes);
  await fireEvent.press(app.getByLabelText('Choose character'));
  await fireEvent.press(app.getByLabelText('Words'));
  await fireEvent.press(app.getByLabelText('Choose word'));
  await fireEvent.press(app.getByLabelText('Lesson 2, Words 6–10'));
  await fireEvent.press(app.getByLabelText('Quiz mode'));
  expect(app.getPathname()).toBe('/');
  expect(app.getByLabelText('Selected word: dhana, धन')).toBeTruthy();
  await fireEvent.press(app.getByLabelText('Choose word'));
  expect(app.getByLabelText('Lesson 2, Words 6–10').props.accessibilityState.checked).toBe(true);
  await fireEvent.press(app.getByLabelText('Close character picker'));
  await fireEvent.press(app.getByRole('button', { name: 'Choose Alphabet' }));
  expect(app.getPathname()).toBe('/');
  expect(app.getByLabelText('Selected character: a, अ')).toBeTruthy();
  expect(app.queryByText('Quiz and Flashcards are unavailable for this selection.')).toBeNull();
  expect(app.getByLabelText('Quiz mode')).toHaveProperty('props.accessibilityState.disabled', false);
  expect(app.getByLabelText('Flashcards mode')).toHaveProperty('props.accessibilityState.disabled', false);
  await fireEvent.press(app.getByLabelText('Quiz mode'));
  expect(app.getPathname()).toBe('/quiz');
  expect(app.getByTestId('quiz-prompt')).toBeTruthy();
  await fireEvent.press(app.getByLabelText('Flashcards mode'));
  expect(app.getPathname()).toBe('/flashcards');
  expect(await app.findByLabelText(/^Flashcard character /)).toBeTruthy();
  await fireEvent.press(app.getByLabelText('Practice mode'));
  expect(app.getByLabelText('Selected character: a, अ')).toBeTruthy();
  expect((await readRecognitionStats())[alphabetKey('श')]).toMatchObject({ attempts: 2, successes: 1 });
});

it.each(['{', JSON.stringify({ format: 'alphappa-recognition-progress', version: 999 })])(
  'keeps invalid or unsupported versioned progress intact and offers the existing load retry: %s', async (raw) => {
    await AsyncStorage.clear();
    await AsyncStorage.setItem('recognition-progress-v2', raw);
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const app = await renderRouter(routes, { initialUrl: '/flashcards' });
      const retry = await app.findByLabelText('Retry loading flashcard progress');
      expect(app.queryByLabelText(/^Flashcard character /)).toBeNull();
      expect(app.getByText('Saved flashcard progress could not be loaded.')).toBeTruthy();
      expect(await AsyncStorage.getItem('recognition-progress-v2')).toBe(raw);
      await fireEvent.press(retry);
      expect(await app.findByLabelText('Retry loading flashcard progress')).toBeTruthy();
      expect(await AsyncStorage.getItem('recognition-progress-v2')).toBe(raw);
      await seedRecognitionStats({ श: { attempts: 1, successes: 0 } });
      await fireEvent.press(app.getByLabelText('Retry loading flashcard progress'));
      expect(await app.findByLabelText('Flashcard character श')).toBeTruthy();
    } finally { log.mockRestore(); }
  },
);
