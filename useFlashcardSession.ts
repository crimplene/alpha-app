import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { type CharacterTemplate } from './characterCatalog';
import { getFlashcardReview } from './flashcardReview';
import { getFlashcardOptions, getNextFlashcardCharacter } from './characterQuestions';
import {
  loadFlashcardStats,
  recordFlashcardAttempt,
  saveFlashcardStats,
  type FlashcardStats,
} from './flashcardStats';

const MAX_TIMER_DELAY_MS = 2 ** 31 - 1;

type PracticeMode = 'review' | 'mixed';

type Session = {
  question: {
    character: CharacterTemplate;
    options: CharacterTemplate[];
    answer: { letter: string; correct: boolean } | null;
  };
  score: { successes: number; failures: number };
  mode: PracticeMode;
  reviewComplete: boolean;
  reviewAsOf: number;
};

const newQuestion = (character: CharacterTemplate): Session['question'] => ({
  character,
  options: getFlashcardOptions(character),
  answer: null,
});

export function useFlashcardSession(active: boolean) {
  const [session, setSession] = useState<Session | null>(null);
  const [stats, setStats] = useState<FlashcardStats | null>(null);
  const [progressError, setProgressError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const entryStarted = useRef(false);

  useEffect(() => {
    let current = true;
    void loadFlashcardStats().then(
      (saved) => {
        if (current) setStats(saved);
      },
      (error: unknown) => {
        if (!current) return;
        console.error('Unable to load flashcard statistics.', error);
        setProgressError('Saved flashcard progress could not be loaded.');
      },
    );
    return () => {
      current = false;
    };
  }, [loadAttempt]);

  const start = useEffectEvent(() => {
    if (!stats) return;
    const now = Date.now();
    const due = getFlashcardReview(stats, now).first;
    setSession({
      question: newQuestion(due ?? getNextFlashcardCharacter()),
      score: { successes: 0, failures: 0 },
      mode: due ? 'review' : 'mixed',
      reviewComplete: false,
      reviewAsOf: now,
    });
  });

  const canStart = active && stats !== null;
  useLayoutEffect(() => {
    if (canStart && !entryStarted.current) start();
    entryStarted.current = canStart;
  }, [canStart]);

  const reviewAsOf = session?.reviewAsOf;
  const question = session?.question;
  const currentLetter = question?.character.letter;
  const answered = question?.answer != null;
  const review = useMemo(
    () => stats && reviewAsOf !== undefined
      ? getFlashcardReview(stats, reviewAsOf, currentLetter)
      : null,
    [stats, reviewAsOf, currentLetter],
  );

  const refreshReview = active && session !== null && !answered;
  const nextDueAt = review?.nextDueAt;
  useEffect(() => {
    if (!refreshReview) return;

    const refresh = () => {
      const now = Date.now();
      setSession((current) => current && !current.question.answer && current.reviewAsOf !== now
        ? { ...current, reviewAsOf: now }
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
  }, [refreshReview, nextDueAt, reviewAsOf]);

  const nextReviewCard = session?.mode === 'review' ? review?.next : undefined;
  // The review snapshot stays fixed during answer feedback.
  const continueMixed = session?.mode === 'review' && !nextReviewCard;
  const canReview = review?.first !== undefined && !answered;
  const canAnswer = stats !== null && !answered;

  function changeMode(mode: PracticeMode) {
    if (!session || session.mode === mode || answered || (mode === 'review' && !canReview)) return;

    const character = mode === 'review'
      ? review?.first
      : getNextFlashcardCharacter(session.question.character.id);
    if (!character) return;

    setSession({
      ...session,
      mode,
      question: newQuestion(character),
      reviewAsOf: Date.now(),
      reviewComplete: false,
    });
  }

  function answer(letter: string) {
    if (!session || !stats || answered) return;

    const character = session.question.character;
    const correct = letter === character.letter;
    const now = new Date();
    const nextStats = recordFlashcardAttempt(stats, character.letter, correct, now);
    setSession({
      ...session,
      question: { ...session.question, answer: { letter, correct } },
      score: {
        successes: session.score.successes + Number(correct),
        failures: session.score.failures + Number(!correct),
      },
      reviewAsOf: now.getTime(),
    });
    setStats(nextStats);
    setProgressError(null);
    saveQueue.current = saveQueue.current
      .then(() => saveFlashcardStats(nextStats))
      .then(
        () => setProgressError(null),
        (error: unknown) => {
          console.error('Unable to save flashcard statistics.', error);
          setProgressError('Flashcard progress could not be saved.');
        },
      );
  }

  function advance() {
    if (!session || !answered) return false;

    const character = nextReviewCard ?? getNextFlashcardCharacter(session.question.character.id);
    setSession({
      ...session,
      question: newQuestion(character),
      mode: continueMixed ? 'mixed' : session.mode,
      reviewAsOf: Date.now(),
      reviewComplete: continueMixed,
    });
    return true;
  }

  return {
    current: active && session ? {
      question: session.question,
      mode: session.mode,
      score: session.score,
      reviewComplete: session.reviewComplete,
      dueCount: review?.count ?? 0,
      characterProgress: stats?.[session.question.character.letter],
      canReview,
      canChangeToMixed: !answered,
      canAnswer,
      nextAction: answered ? (continueMixed ? 'continueMixed' : 'next') : null,
    } : null,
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
