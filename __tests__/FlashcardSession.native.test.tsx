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
