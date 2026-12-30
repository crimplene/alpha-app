import { FLASHCARD_CHARACTERS, type CharacterTemplate } from './characterCatalog';
import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { getDistinctFlashcardAnswerCount, getFlashcardOptions, getNextFlashcardCharacter } from './characterQuestions';
import {
  type FlashcardStats,
} from './flashcardScheduling';
import { startFlashcardSession, transitionFlashcardSession, flashcardSessionView, type FlashcardSession } from './flashcardSession';
import { loadFlashcardProgress, recordFlashcardProgress, subscribeFlashcardProgress } from './flashcardProgress';

const MAX_TIMER_DELAY_MS = 2 ** 31 - 1;

export function useFlashcardSession(active: boolean, characters: readonly CharacterTemplate[] = FLASHCARD_CHARACTERS) {
  const unavailable = getDistinctFlashcardAnswerCount(characters) < 2;
  const questions = useMemo(() => ({
    characters,
    next: (id?: string) => getNextFlashcardCharacter(id, Math.random, characters)!,
    options: (character: CharacterTemplate) => getFlashcardOptions(character, Math.random, characters),
  }), [characters]);
  const [session, setSession] = useState<FlashcardSession | null>(null);
  const [stats, setStats] = useState<FlashcardStats | null>(null);
  const [progressError, setProgressError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const entryStarted = useRef<readonly CharacterTemplate[] | null>(null);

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
    if (!stats || unavailable) return;
    setSession(startFlashcardSession(stats, Date.now(), questions));
  });

  const canStart = active && stats !== null && !unavailable;
  useLayoutEffect(() => {
    if (canStart && entryStarted.current !== characters) start();
    entryStarted.current = canStart ? characters : null;
  }, [canStart, characters]);

  const reviewAsOf = session?.reviewAsOf;
  const view = useMemo(() => session && stats ? flashcardSessionView(session, stats) : null, [session, stats]);
  const answered = session?.question.answer != null;

  const refreshReview = active && session !== null && session.characters === characters && !answered;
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
    if (!session || session.characters !== characters || !stats) return;
    setSession(transitionFlashcardSession(session, stats, { type: 'changeMode', mode }, Date.now(), questions).session);
  }

  function answer(letter: string) {
    if (!session || session.characters !== characters || !stats) return;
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
    if (!session || session.characters !== characters || !stats) return false;
    const next = transitionFlashcardSession(session, stats, { type: 'advance' }, Date.now(), questions);
    setSession(next.session);
    return next.session !== session;
  }

  return {
    current: active && session?.characters === characters ? view : null,
    unavailable,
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
