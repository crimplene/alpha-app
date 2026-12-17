import { act, renderHook, waitFor } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';
import { afterEach, beforeEach, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { saveFlashcardStats } from '../flashcardStats';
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
    await saveFlashcardStats({ श: { attempts: 1, successes: 0, dueAt: dueAt.toISOString() } });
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
  await saveFlashcardStats({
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
  await saveFlashcardStats({ अ: { attempts: 1, successes: 0 } });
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
  expect(JSON.parse((await AsyncStorage.getItem('flashcard-character-stats'))!).अ.attempts).toBe(2);
  await second.unmount();
});

it.each([false, true])('synchronizes mounted sessions with a failed first save %s', async (failSave) => {
  await saveFlashcardStats({ अ: { attempts: 1, successes: 0 } });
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
  await saveFlashcardStats({ अ: { attempts: 1, successes: 0 } });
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
    expect(JSON.parse((await AsyncStorage.getItem('flashcard-character-stats'))!).अ.attempts).toBe(3);
  });
  expect(first.result.current.current?.characterProgress?.attempts).toBe(3);
  await first.unmount();
  await second.unmount();
});
