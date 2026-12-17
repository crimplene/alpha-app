import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { getFlashcardOptions, getNextFlashcardCharacter } from './characterQuestions';
import {
  type FlashcardStats,
} from './flashcardScheduling';
import { startFlashcardSession, transitionFlashcardSession, flashcardSessionView, type FlashcardSession } from './flashcardSession';
import { loadFlashcardProgress, recordFlashcardProgress, subscribeFlashcardProgress } from './flashcardProgress';

const MAX_TIMER_DELAY_MS = 2 ** 31 - 1;

const questions = { next: getNextFlashcardCharacter, options: getFlashcardOptions };

export function useFlashcardSession(active: boolean) {
  const [session, setSession] = useState<FlashcardSession | null>(null);
  const [stats, setStats] = useState<FlashcardStats | null>(null);
  const [progressError, setProgressError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const entryStarted = useRef(false);

  useEffect(() => {
    let current = true;
    const unsubscribe = subscribeFlashcardProgress((saved) => {
      setStats(saved);
      setProgressError(null);
    });
    void loadFlashcardProgress().then(
      undefined,
      (error: unknown) => {
        if (!current) return;
        console.error('Unable to load flashcard statistics.', error);
        setProgressError('Saved flashcard progress could not be loaded.');
      },
    );
    return () => {
      current = false;
      unsubscribe();
    };
  }, [loadAttempt]);

  const start = useEffectEvent(() => {
    if (!stats) return;
    setSession(startFlashcardSession(stats, Date.now(), questions));
  });

  const canStart = active && stats !== null;
  useLayoutEffect(() => {
    if (canStart && !entryStarted.current) start();
    entryStarted.current = canStart;
  }, [canStart]);

  const reviewAsOf = session?.reviewAsOf;
  const view = useMemo(() => session && stats ? flashcardSessionView(session, stats) : null, [session, stats]);
  const answered = session?.question.answer != null;

  const refreshReview = active && session !== null && !answered;
  const nextDueAt = view?.nextDueAt;
  useEffect(() => {
    if (!refreshReview) return;

    const refresh = () => {
      const now = Date.now();
      if (stats) setSession((current) => current
        ? transitionFlashcardSession(current, stats, { type: 'refresh' }, now, questions).session
        : current);
    };
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    const timer = nextDueAt == null ? undefined : setTimeout(
      refresh,
      Math.min(MAX_TIMER_DELAY_MS, Math.max(1, nextDueAt - Date.now())),
    );
    return () => {
      subscription?.remove();
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [refreshReview, nextDueAt, reviewAsOf, stats]);

  function changeMode(mode: 'review' | 'mixed') {
    if (!session || !stats) return;
    setSession(transitionFlashcardSession(session, stats, { type: 'changeMode', mode }, Date.now(), questions).session);
  }

  function answer(letter: string) {
    if (!session || !stats) return;
    const now = new Date();
    const next = transitionFlashcardSession(session, stats, { type: 'answer', letter }, now.getTime(), questions);
    if (next.session === session) return;
    setSession(next.session);
    setStats(next.stats);
    setProgressError(null);
    void recordFlashcardProgress(session.question.character.letter, next.session.question.answer!.correct, now).then(
      () => setProgressError(null),
      (error: unknown) => {
        console.error('Unable to save flashcard statistics.', error);
        setProgressError('Flashcard progress could not be saved.');
      },
    );
  }

  function advance() {
    if (!session || !stats) return false;
    const next = transitionFlashcardSession(session, stats, { type: 'advance' }, Date.now(), questions);
    setSession(next.session);
    return next.session !== session;
  }

  return {
    current: active ? view : null,
    progressError,
    retryLoad: () => {
      setProgressError(null);
      setLoadAttempt((attempt) => attempt + 1);
    },
    changeMode,
    answer,
    advance,
  } as const;
}
