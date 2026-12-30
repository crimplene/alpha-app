import { getDistinctFlashcardAnswerCount } from './characterQuestions';
import { type CharacterTemplate } from './characterCatalog';
import { defaultRecognitionKey } from './recognitionIdentity';
import { getFlashcardReview } from './flashcardReview';
import { recordFlashcardAttempt, type FlashcardStats } from './flashcardScheduling';

type PracticeMode = 'review' | 'mixed';
type Questions = {
  progressKey?: (character: CharacterTemplate) => string;
  characters: readonly CharacterTemplate[];
  next: (currentId?: string) => CharacterTemplate;
  options: (character: CharacterTemplate) => CharacterTemplate[];
};

export type FlashcardSession = {
  progressKey: (character: CharacterTemplate) => string;
  characters: readonly CharacterTemplate[];
  question: {
    character: CharacterTemplate;
    options: CharacterTemplate[];
    answer: { letter: string; correct: boolean } | null;
  };
  score: { successes: number; failures: number };
  mode: PracticeMode;
  reviewComplete: boolean;
  reviewAsOf: number;
  feedbackReview?: ReturnType<typeof getFlashcardReview>;
};

type Action =
  | { type: 'refresh' }
  | { type: 'answer'; letter: string }
  | { type: 'advance' }
  | { type: 'changeMode'; mode: PracticeMode };

const question = (character: CharacterTemplate, questions: Questions): FlashcardSession['question'] =>
  ({ character, options: questions.options(character), answer: null });

export function startFlashcardSession(stats: FlashcardStats, now: number, questions: Questions): FlashcardSession {
  const due = getFlashcardReview(stats, now, undefined, questions.characters, questions.progressKey).first;
  if (getDistinctFlashcardAnswerCount(questions.characters) < 2) throw new Error('Flashcards requires two eligible choices.');
  return {
    characters: questions.characters,
    progressKey: questions.progressKey ?? defaultRecognitionKey,
    question: question(due ?? questions.next(), questions),
    score: { successes: 0, failures: 0 },
    mode: due ? 'review' : 'mixed',
    reviewComplete: false,
    reviewAsOf: now,
  };
}

export function flashcardSessionView(session: FlashcardSession, stats: FlashcardStats) {
  const review = session.feedbackReview ?? getFlashcardReview(stats, session.reviewAsOf, session.question.character.id, session.characters, session.progressKey);
  const answered = session.question.answer !== null;
  const continueMixed = session.mode === 'review' && !review.next;
  return {
    question: session.question,
    mode: session.mode,
    score: session.score,
    reviewComplete: session.reviewComplete,
    dueCount: review.count,
    characterProgress: stats[session.progressKey(session.question.character)],
    canReview: review.first !== undefined && !answered,
    canChangeToMixed: !answered,
    canAnswer: !answered,
    nextAction: answered ? (continueMixed ? 'continueMixed' : 'next') : null,
    nextDueAt: review.nextDueAt,
  } as const;
}

export function transitionFlashcardSession(
  session: FlashcardSession,
  stats: FlashcardStats,
  action: Action,
  now: number,
  questions: Questions,
) {
  const unchanged = { session, stats };
  const answered = session.question.answer !== null;
  if (action.type === 'refresh') {
    return answered || now === session.reviewAsOf ? unchanged
      : { session: { ...session, reviewAsOf: now }, stats };
  }
  if (action.type === 'answer') {
    if (answered || !session.question.options.some(({ letter }) => letter === action.letter)) return unchanged;
    const correct = action.letter === session.question.character.letter;
    const nextStats = recordFlashcardAttempt(stats, session.progressKey(session.question.character), correct, new Date(now));
    return {
      session: {
        ...session,
        question: { ...session.question, answer: { letter: action.letter, correct } },
        score: {
          successes: session.score.successes + Number(correct),
          failures: session.score.failures + Number(!correct),
        },
        reviewAsOf: now,
        feedbackReview: getFlashcardReview(nextStats, now, session.question.character.id, session.characters, session.progressKey),
      },
      stats: nextStats,
    };
  }
  // Review choices during feedback use the answer-time snapshot.
  const review = session.feedbackReview ?? getFlashcardReview(stats, session.reviewAsOf, session.question.character.id, session.characters, session.progressKey);
  if (action.type === 'changeMode') {
    if (answered || action.mode === session.mode) return unchanged;
    const character = action.mode === 'review' ? review.first : questions.next(session.question.character.id);
    if (!character) return unchanged;
    return {
      session: { ...session, mode: action.mode, question: question(character, questions), reviewAsOf: now, reviewComplete: false },
      stats,
    };
  }
  if (!answered) return unchanged;
  const next = session.mode === 'review' ? review.next : undefined;
  const complete = session.mode === 'review' && !next;
  return {
    session: {
      ...session,
      question: question(next ?? questions.next(session.question.character.id), questions),
      mode: complete ? 'mixed' as const : session.mode,
      reviewAsOf: now,
      reviewComplete: complete,
      feedbackReview: undefined,
    },
    stats,
  };
}
