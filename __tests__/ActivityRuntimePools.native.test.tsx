import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../test-support/TestApp';
import { ALPHABET_CHARACTERS, CHARACTER_SOURCES } from '../characterCatalog';
import { StyleSheet } from 'react-native';
import { saveAppTheme } from '../appearancePreferences';
import { getThemeColors } from '../themeStyles';
import { readRecognitionStats, seedRecognitionStats, alphabetKey } from '../test-support/recognitionProgress';

jest.mock('react-native-safe-area-context', () => jest.requireActual<{ default: unknown }>('react-native-safe-area-context/jest/mock').default);

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// Explicit authoring/runtime fixtures use canonical templates; no question rule is mocked.
function subset(count: number) {
  return jest.replaceProperty(CHARACTER_SOURCES.alphabet, 'groups', [{
    id: 'fixture:subset', title: 'Explicit subset',
    characters: ALPHABET_CHARACTERS.slice(0, count),
    templateIds: ALPHABET_CHARACTERS.slice(0, count).map(({ id }) => id),
  }]);
}

it('supports drawing, Reveal and Retry for one template and leaves Next disabled (#142)', async () => {
  await AsyncStorage.clear();
  const fixture = subset(1);
  try {
    const app = await render(<App />);
    await fireEvent.press(app.getByLabelText('Quiz mode'));
    expect(app.getByLabelText('Quiz prompt: a')).toBeTruthy();
    expect(app.getByLabelText('Next quiz question').props.accessibilityState.disabled).toBe(true);
    const canvas = app.getByLabelText('Drawing canvas');
    await fireEvent(canvas, 'layout', { nativeEvent: { layout: { width: 300, height: 400 } } });
    await fireEvent(canvas, 'responderGrant', { nativeEvent: { locationX: 150, locationY: 200, touches: [] } });
    await fireEvent(canvas, 'responderRelease');
    expect(app.getByLabelText('Clear drawing').props.accessibilityState.disabled).toBe(false);
    await fireEvent.press(app.getByLabelText('Reveal answer'));
    expect(app.getByLabelText('Retry quiz question')).toBeTruthy();
    expect(app.getByLabelText('Clear drawing').props.accessibilityState.disabled).toBe(false);
    await fireEvent.press(app.getByLabelText('Next quiz question'));
    expect(app.getByLabelText('Quiz prompt: a')).toBeTruthy();
    expect(app.getByLabelText('Retry quiz question')).toBeTruthy();
    await fireEvent.press(app.getByLabelText('Retry quiz question'));
    expect(app.getByLabelText('Reveal answer')).toBeTruthy();
    expect(app.getByLabelText('Clear drawing').props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(app.getByLabelText('Flashcards mode'));
    expect(app.getByLabelText('Flashcards mode')).toHaveProperty('props.accessibilityState.disabled', true);
    expect(app.getByText('Flashcards is unavailable for this selection.')).toBeTruthy();
    expect(app.queryByLabelText('Choose Alphabet')).toBeNull();
    expect(app.queryByLabelText(/^Flashcard character /)).toBeNull();
    await app.unmount();
  } finally { fixture.restore(); }
});

it('keeps empty runtime pools unavailable without offering an empty Alphabet fallback (#142)', async () => {
  await AsyncStorage.clear();
  await saveAppTheme('dark');
  const fixture = subset(0);
  try {
    const app = await render(<App />);
    expect(app.getByLabelText('Quiz mode')).toHaveProperty('props.accessibilityState.disabled', true);
    expect(app.getByLabelText('Flashcards mode')).toHaveProperty('props.accessibilityState.disabled', true);
    await fireEvent.press(app.getByLabelText('Quiz mode'));
    await fireEvent.press(app.getByLabelText('Flashcards mode'));
    expect(app.getByLabelText('Practice mode').props.accessibilityState.selected).toBe(true);
    const explanation = app.getByText('Quiz and Flashcards are unavailable for this selection.');
    expect(StyleSheet.flatten(explanation.props.style)?.color).toBe(getThemeColors(true).primaryText);
    expect(app.queryByTestId('quiz-prompt')).toBeNull();
    expect(app.queryByLabelText(/^Flashcard character /)).toBeNull();
    expect(app.queryByLabelText('Choose Alphabet')).toBeNull();
    await app.unmount();
  } finally { fixture.restore(); }
});

it.each([2, 3, 4])('keeps prompts, choices, review and saved attempts inside a %i-template runtime pool (#142)', async (count) => {
  await AsyncStorage.clear();
  await seedRecognitionStats({ श: { attempts: 8, successes: 1 }, अ: { attempts: 2, successes: 1 } });
  const fixture = subset(count);
  try {
    const app = await render(<App />);
    await fireEvent.press(app.getByLabelText('Quiz mode'));
    const allowed = ALPHABET_CHARACTERS.slice(0, count);
    for (let n = 0; n < 5; n += 1) {
      const prompt = app.getByTestId('quiz-prompt').props.children;
      expect(allowed.map(({ transliteration }) => transliteration)).toContain(prompt);
      await fireEvent.press(app.getByLabelText('Next quiz question'));
    }
    await fireEvent.press(app.getByLabelText('Flashcards mode'));
    expect(await app.findByLabelText('Flashcard character अ')).toBeTruthy();
    expect(app.getByText('Review due (1)')).toBeTruthy();
    const choices = app.getAllByLabelText(/^Flashcard option /);
    expect(choices).toHaveLength(Math.min(count, 3));
    for (const choice of choices) {
      expect(allowed.map(({ transliteration }) => `Flashcard option ${transliteration}`)).toContain(choice.props.accessibilityLabel);
    }
    await fireEvent.press(app.getByLabelText('Flashcard option a'));
    expect(app.getByText('Correct!')).toBeTruthy();
    await waitFor(async () => expect((await readRecognitionStats())[alphabetKey('अ')]?.attempts).toBe(3));
    expect((await readRecognitionStats())[alphabetKey('श')]).toMatchObject({ attempts: 8, successes: 1 });
    await fireEvent.press(app.getByLabelText('Continue mixed practice'));
    expect(allowed.map(({ letter }) => `Flashcard character ${letter}`)).toContain(app.getByLabelText(/^Flashcard character /).props.accessibilityLabel);
    await act(async () => {});
    await app.unmount();
  } finally { fixture.restore(); }
});

it('retains explicit repeated lesson membership and saved recognition after moving the same template (#142)', async () => {
  await AsyncStorage.clear();
  await seedRecognitionStats({ अ: { attempts: 2, successes: 1 } });
  const [a, aa, i, ii, u] = ALPHABET_CHARACTERS;
  const group = (id: string, title: string, characters: typeof ALPHABET_CHARACTERS) => ({
    id, title, characters, templateIds: characters.map(({ id }) => id),
  });
  const first = group('fixture:first', 'First', [a, aa, i]);
  const second = group('fixture:second', 'Second', [a, ii, u]);
  const lessons = jest.replaceProperty(CHARACTER_SOURCES.alphabet, 'hasLessons', true);
  const groups = jest.replaceProperty(CHARACTER_SOURCES.alphabet, 'groups', [first, second]);
  const random = jest.spyOn(Math, 'random').mockReturnValue(0);
  try {
    let app = await render(<App />);
    await fireEvent.press(app.getByLabelText('Choose character'));
    await fireEvent.press(app.getByLabelText('Lesson 2, Second'));
    await fireEvent.press(app.getByLabelText('Choose character'));
    expect(app.getByLabelText('Lesson 2, Second').props.accessibilityState.checked).toBe(true);
    await fireEvent.press(app.getByLabelText('Close character picker'));
    await fireEvent.press(app.getByLabelText('Flashcards mode'));
    expect(await app.findByLabelText('Flashcard character अ')).toBeTruthy();
    await fireEvent.press(app.getByLabelText('Flashcard option a'));
    await waitFor(async () => expect((await readRecognitionStats())[alphabetKey('अ')]).toMatchObject({ attempts: 3, successes: 2 }));
    await fireEvent.press(app.getByLabelText('Practice mode'));
    await fireEvent.press(app.getByLabelText('Choose character'));
    await fireEvent.press(app.getByLabelText('Lesson 1, First'));
    await fireEvent.press(app.getByLabelText('Flashcards mode'));
    expect(await app.findByText('Correctly identified 2 of 3 times')).toBeTruthy();
    await app.unmount();

    // Move membership without changing canonical content or persisted progress.
    groups.replaceValue([group(first.id, first.title, [aa, i]), second]);
    app = await render(<App />);
    await fireEvent.press(app.getByLabelText('Choose character'));
    await fireEvent.press(app.getByLabelText('Lesson 2, Second'));
    await fireEvent.press(app.getByLabelText('Flashcards mode'));
    expect(await app.findByText('Correctly identified 2 of 3 times')).toBeTruthy();
    expect(Object.keys(await readRecognitionStats())).toEqual([alphabetKey('अ')]);
    await app.unmount();
  } finally {
    random.mockRestore(); groups.restore(); lessons.restore();
  }
});

it('offers two distinct answers for three forms and credits the displayed form when answers coincide (#142)', async () => {
  await AsyncStorage.clear();
  await seedRecognitionStats({ इ: { attempts: 1, successes: 0 } });
  const [a, aa, i] = ALPHABET_CHARACTERS;
  const sameAnswer = { ...i, transliteration: 'a' };
  const fixture = jest.replaceProperty(CHARACTER_SOURCES.alphabet, 'groups', [{
    id: 'fixture:shared-answer', title: 'Explicit shared-answer subset',
    characters: [a, aa, sameAnswer], templateIds: [a.id, aa.id, i.id],
  }]);
  try {
    const app = await render(<App />);
    await fireEvent.press(app.getByLabelText('Flashcards mode'));
    expect(await app.findByLabelText('Flashcard character इ')).toBeTruthy();
    expect(app.getAllByLabelText(/^Flashcard option /)).toHaveLength(2);
    expect(app.getByLabelText('Flashcard option a')).toBeTruthy();
    expect(app.getByLabelText('Flashcard option ā')).toBeTruthy();
    await fireEvent.press(app.getByLabelText('Flashcard option a'));
    expect(app.getByText('Correct!')).toBeTruthy();
    await waitFor(async () => expect((await readRecognitionStats())[alphabetKey('इ')]).toMatchObject({ attempts: 2, successes: 1 }));
    expect((await readRecognitionStats())[alphabetKey('अ')]).toBeUndefined();
    await app.unmount();
  } finally { fixture.restore(); }
});

it('does not generate recognition questions when three forms yield only one valid answer (#142)', async () => {
  await AsyncStorage.clear();
  const characters = ALPHABET_CHARACTERS.slice(0, 3).map((template) => ({ ...template, transliteration: 'a' }));
  const fixture = jest.replaceProperty(CHARACTER_SOURCES.alphabet, 'groups', [{
    id: 'fixture:one-answer', title: 'Explicit one-answer subset', characters,
    templateIds: characters.map(({ id }) => id),
  }]);
  try {
    const app = await render(<App />);
    await fireEvent.press(app.getByLabelText('Flashcards mode'));
    expect(app.getByLabelText('Flashcards mode').props.accessibilityState.disabled).toBe(true);
    expect(app.queryByLabelText(/^Flashcard character /)).toBeNull();
    await fireEvent.press(app.getByLabelText('Quiz mode'));
    expect(app.getByLabelText('Quiz mode').props.accessibilityState.disabled).toBe(true);
    expect(app.getByText('Quiz and Flashcards are unavailable for this selection.')).toBeTruthy();
    expect(app.queryByLabelText('Choose Alphabet')).toBeNull();
    expect(app.queryByTestId('quiz-prompt')).toBeNull();
    await app.unmount();
  } finally { fixture.restore(); }
});
