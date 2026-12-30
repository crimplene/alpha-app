import { act, renderHook, waitFor } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';
import { afterEach, beforeEach, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { seedRecognitionStats, alphabetKey } from '../test-support/recognitionProgress';
import { ALPHABET_CHARACTERS, type CharacterTemplate } from '../characterCatalog';
import { DEFAULT_RECOGNITION_SCOPE, recognitionProgressKey, type RecognitionScope } from '../recognitionIdentity';
import { readRecognitionStats } from '../test-support/recognitionProgress';
import { useFlashcardSession } from '../useFlashcardSession';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const now = new Date('2026-01-10T12:00:00Z');
const dueAt = new Date(now.getTime() + 60_000);

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.useFakeTimers({ now });
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

it.each(['deadline', 'foreground'] as const)(
  'refreshes due Flashcards on %s while a Mixed practice question is unanswered',
  async (trigger) => {
    let onAppStateChange: ((state: AppStateStatus) => void) | undefined;
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      onAppStateChange = listener as (state: AppStateStatus) => void;
      return { remove: () => { onAppStateChange = undefined; } };
    });
    await seedRecognitionStats({ श: { attempts: 1, successes: 0, dueAt: dueAt.toISOString() } });
    const { result, unmount } = await renderHook(() => useFlashcardSession(true));
    await waitFor(() => {
      expect(result.current.current).toMatchObject({ mode: 'mixed', dueCount: 0, canReview: false });
    });
    const question = result.current.current?.question;

    await act(async () => {
      if (trigger === 'deadline') {
        await jest.advanceTimersByTimeAsync(dueAt.getTime() - Date.now());
      } else {
        onAppStateChange?.('background');
        jest.setSystemTime(dueAt);
        onAppStateChange?.('active');
      }
    });

    expect(result.current.current?.question).toBe(question);
    expect(result.current.current).toMatchObject({ dueCount: 1, canReview: true });
    await act(() => { result.current.changeMode('review'); });
    expect(result.current.current).toMatchObject({
      mode: 'review', question: { character: { letter: 'श' } },
    });
    await unmount();
  },
);

it('honours Continue mixed practice if a card becomes due while Flashcards feedback is visible', async () => {
  await seedRecognitionStats({
    अ: { attempts: 1, successes: 0 },
    आ: { attempts: 1, successes: 0, dueAt: dueAt.toISOString() },
  });
  const { result, unmount } = await renderHook(() => useFlashcardSession(true));
  await waitFor(() => {
    expect(result.current.current).toMatchObject({
      mode: 'review', canReview: true, question: { character: { letter: 'अ' } },
    });
  });
  await act(() => { result.current.answer('अ'); });

  await act(async () => {
    await jest.advanceTimersByTimeAsync(dueAt.getTime() - Date.now());
  });
  expect(result.current.current?.nextAction).toBe('continueMixed');
  await act(() => { expect(result.current.advance()).toBe(true); });
  expect(result.current.current).toMatchObject({ mode: 'mixed', reviewComplete: true, canReview: true });

  await act(() => { result.current.changeMode('review'); });
  expect(result.current.current?.question.character.letter).toBe('आ');
  await unmount();
});

it('waits for a previous screen save before loading progress after remount', async () => {
  await seedRecognitionStats({ अ: { attempts: 1, successes: 0 } });
  const first = await renderHook(() => useFlashcardSession(true));
  await waitFor(() => { expect(first.result.current.current?.question.character.letter).toBe('अ'); });
  const originalSet = AsyncStorage.setItem.bind(AsyncStorage);
  let finishSave!: () => void;
  jest.spyOn(AsyncStorage, 'setItem').mockImplementationOnce((key, value) =>
    new Promise<void>((resolve) => {
      finishSave = () => { void originalSet(key, value).then(resolve); };
    }));
  await act(() => { first.result.current.answer('अ'); });
  await waitFor(() => { expect(finishSave).toBeDefined(); });
  await first.unmount();
  const second = await renderHook(() => useFlashcardSession(true));
  expect(second.result.current.current).toBeNull();
  await act(async () => { finishSave(); });
  await waitFor(() => { expect(second.result.current.current?.mode).toBe('mixed'); });
  expect(JSON.parse((await AsyncStorage.getItem('recognition-progress-v2'))!).records[alphabetKey('अ')].stats.attempts).toBe(2);
  await second.unmount();
});

it.each([false, true])('synchronizes mounted sessions with a failed first save %s', async (failSave) => {
  await seedRecognitionStats({ अ: { attempts: 1, successes: 0 } });
  const first = await renderHook(() => useFlashcardSession(true));
  const second = await renderHook(() => useFlashcardSession(true));
  await waitFor(() => {
    expect(first.result.current.current?.question.character.letter).toBe('अ');
    expect(second.result.current.current?.question.character.letter).toBe('अ');
  });
  if (failSave) {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('Unavailable'));
  }
  await act(() => { first.result.current.answer('अ'); });
  await waitFor(() => { expect(second.result.current.current?.characterProgress?.attempts).toBe(2); });
  if (failSave) {
    await waitFor(() => { expect(first.result.current.progressError).toBe('Flashcard progress could not be saved.'); });
  }
  const nextAction = first.result.current.current?.nextAction;
  await act(() => { second.result.current.answer('अ'); });
  await waitFor(() => {
    expect(first.result.current.current?.characterProgress?.attempts).toBe(3);
    expect(second.result.current.current?.characterProgress?.attempts).toBe(3);
  });
  expect(first.result.current.current?.nextAction).toBe(nextAction);
  expect(first.result.current.current?.score).toEqual({ successes: 1, failures: 0 });
  expect(second.result.current.current?.score).toEqual({ successes: 1, failures: 0 });
  await first.unmount();
  await second.unmount();
});

it('keeps a second optimistic answer visible while an earlier save is pending', async () => {
  await seedRecognitionStats({ अ: { attempts: 1, successes: 0 } });
  const first = await renderHook(() => useFlashcardSession(true));
  const second = await renderHook(() => useFlashcardSession(true));
  await waitFor(() => { expect(second.result.current.current?.question.character.letter).toBe('अ'); });
  const originalSet = AsyncStorage.setItem.bind(AsyncStorage);
  let finishSave!: () => void;
  jest.spyOn(AsyncStorage, 'setItem').mockImplementationOnce((key, value) =>
    new Promise<void>((resolve) => { finishSave = () => { void originalSet(key, value).then(resolve); }; }));
  await act(() => { first.result.current.answer('अ'); });
  await waitFor(() => { expect(finishSave).toBeDefined(); });
  await act(() => { second.result.current.answer('अ'); });
  expect(first.result.current.current?.characterProgress?.attempts).toBe(3);
  expect(second.result.current.current?.characterProgress?.attempts).toBe(3);
  await act(async () => { finishSave(); });
  await waitFor(async () => {
    expect(JSON.parse((await AsyncStorage.getItem('recognition-progress-v2'))!).records[alphabetKey('अ')].stats.attempts).toBe(3);
  });
  expect(first.result.current.current?.characterProgress?.attempts).toBe(3);
  await first.unmount();
  await second.unmount();
});


it.each(['language', 'set', 'variant'] as const)('isolates same-glyph %s progress through mounted sessions', async (difference) => {
  jest.spyOn(Math, 'random').mockReturnValue(0);
  const characters = ALPHABET_CHARACTERS.slice(0, 2);
  const otherCharacters = difference === 'variant'
    ? characters.map((character) => ({ ...character, id: `variant:${character.id}` })) : characters;
  const otherScope = { ...DEFAULT_RECOGNITION_SCOPE,
    ...(difference === 'language' ? { languageId: 'pali' } : {}),
    ...(difference === 'set' ? { learningSetId: 'other-set' } : {}),
  };
  const first = await renderHook(() => useFlashcardSession(true, characters));
  const second = await renderHook(() => useFlashcardSession(true, otherCharacters, otherScope));
  await waitFor(() => {
    expect(first.result.current.current?.question.character.letter).toBe('अ');
    expect(second.result.current.current?.question.character.letter).toBe('अ');
  });
  await act(() => { first.result.current.answer('अ'); });
  await waitFor(() => expect(first.result.current.current?.characterProgress?.attempts).toBe(1));
  expect(second.result.current.current?.characterProgress).toBeUndefined();
  expect(second.result.current.current?.dueCount).toBe(0);
  await act(() => { second.result.current.answer('आ'); });
  await waitFor(() => {
    expect(second.result.current.current?.characterProgress).toMatchObject({ attempts: 1, successes: 0 });
    expect(first.result.current.current?.characterProgress).toMatchObject({ attempts: 1, successes: 1 });
  });
  await waitFor(async () => {
    const saved = await readRecognitionStats();
    expect(Object.keys(saved)).toHaveLength(2);
    expect(saved[recognitionProgressKey({ ...otherScope, templateId: otherCharacters[0].id })])
      .toMatchObject({ attempts: 1, successes: 0 });
  });
  await first.unmount();
  await second.unmount();
});

it('retains counts across edited display text and lesson membership arrays while switching scope starts a fresh session', async () => {
  jest.spyOn(Math, 'random').mockReturnValue(0);
  const characters = ALPHABET_CHARACTERS.slice(0, 2);
  const hook = await renderHook(({ pool, scope }: { pool: readonly CharacterTemplate[]; scope: RecognitionScope }) => useFlashcardSession(true, pool, scope), {
    initialProps: { pool: characters, scope: DEFAULT_RECOGNITION_SCOPE },
  });
  await waitFor(() => expect(hook.result.current.current?.canAnswer).toBe(true));
  await act(() => { hook.result.current.answer('अ'); });
  await waitFor(async () => expect((await readRecognitionStats())[alphabetKey('अ')].attempts).toBe(1));
  const revised = characters.map((character) => ({ ...character, letter: `${character.letter} revised`, transliteration: `${character.transliteration} revised` }));
  await hook.rerender({ pool: revised, scope: DEFAULT_RECOGNITION_SCOPE });
  expect(hook.result.current.current?.characterProgress).toMatchObject({ attempts: 1, successes: 1 });
  expect(hook.result.current.current?.score).toEqual({ successes: 0, failures: 0 });
  await hook.rerender({ pool: revised, scope: { ...DEFAULT_RECOGNITION_SCOPE, learningSetId: 'other-set' } });
  expect(hook.result.current.current?.characterProgress).toBeUndefined();
  expect(hook.result.current.current?.mode).toBe('mixed');
  await hook.unmount();
});
