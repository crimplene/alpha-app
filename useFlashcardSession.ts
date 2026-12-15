import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { FLASHCARD_CHARACTERS, type CharacterTemplate } from './characterCatalog';
import { getFlashcardOptions, getNextFlashcardCharacter, getNextReviewCharacter } from './characterQuestions';
import {
  getDueFlashcardCharacters,
  loadFlashcardStats,
  recordFlashcardAttempt,
  saveFlashcardStats,
  type FlashcardStats,
} from './flashcardStats';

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
    const now = new Date();
    const due = getNextReviewCharacter(stats, undefined, now);
    setSession({
      question: newQuestion(due ?? getNextFlashcardCharacter()),
      score: { successes: 0, failures: 0 },
      mode: due ? 'review' : 'mixed',
      reviewComplete: false,
      reviewAsOf: now.getTime(),
    });
  });

  const canStart = active && stats !== null;
  useLayoutEffect(() => {
    if (canStart && !entryStarted.current) start();
    entryStarted.current = canStart;
  }, [canStart]);

  const reviewAsOf = session?.reviewAsOf;
  const dueCards = useMemo(
    () => stats && reviewAsOf !== undefined
      ? getDueFlashcardCharacters(FLASHCARD_CHARACTERS, stats, new Date(reviewAsOf))
      : [],
    [stats, reviewAsOf],
  );

  const question = session?.question;
  const answered = question?.answer != null;
  const nextReviewCard = session?.mode === 'review'
    ? (dueCards.find(({ letter }) => letter !== question?.character.letter) ?? dueCards[0])
    : undefined;
  // Use the same review decision for the displayed action and for advancing.
  const continueMixed = session?.mode === 'review' && !nextReviewCard;
  const canReview = stats !== null && dueCards.length > 0 && !answered;
  const canAnswer = stats !== null && !answered;

  function changeMode(mode: PracticeMode) {
    if (!session || session.mode === mode || answered || (mode === 'review' && !canReview)) return;

    const now = new Date();
    const character = mode === 'review' && stats
      ? getNextReviewCharacter(stats, undefined, now)
      : getNextFlashcardCharacter(session.question.character.id);
    if (!character) return;

    setSession({
      ...session,
      mode,
      question: newQuestion(character),
      reviewAsOf: now.getTime(),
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
      dueCount: dueCards.length,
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
