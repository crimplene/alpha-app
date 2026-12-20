import { useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { getAdjacentTemplateId, resolveTemplateSelection } from './characterCatalog';
import { useWritingQuiz } from './WritingQuiz';
import { type TracerGuide } from './TracerCanvas';

export type WritingMode = 'practice' | 'quiz' | 'flashcards';

export function useWritingAttempt(mode: WritingMode, showStrokeOrder: boolean) {
  const [previousMode, setPreviousMode] = useState(mode);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [attemptId, setAttemptId] = useState(0);
  const quiz = useWritingQuiz();
  const selection = selectedId === null ? undefined : resolveTemplateSelection(selectedId);
  const selectedTemplate = selection?.template;
  const strokeOrder = mode === 'practice' ? selectedTemplate?.strokeOrder : undefined;

  const startAttempt = () => setAttemptId((previous) => previous + 1);

  if (mode !== previousMode) {
    setPreviousMode(mode);
    startAttempt();
  }

  const isQuizMode = mode === 'quiz';
  const quizWasActive = useRef(false);
  const startQuiz = useEffectEvent(quiz.start);
  useLayoutEffect(() => {
    if (isQuizMode && !quizWasActive.current) startQuiz();
    quizWasActive.current = isQuizMode;
  }, [isQuizMode]);

  const selectTemplate = (id: string) => {
    if (id === selectedId) return;
    setSelectedId(id);
    startAttempt();
  };

  const moveQuiz = (direction: 1 | -1) => {
    if (direction === -1 && !quiz.canGoBack) return;
    quiz.move(direction);
    startAttempt();
  };

  const swipePractice = (direction: 1 | -1) => {
    if (selectedId === null) return;
    const nextId = getAdjacentTemplateId(selectedId, direction);
    if (nextId) selectTemplate(nextId);
  };

  const guideTemplate = isQuizMode ? quiz.character : selectedTemplate;
  const guide: TracerGuide | null = guideTemplate ? {
    artwork: guideTemplate.artwork,
    transliteration: isQuizMode ? undefined : guideTemplate.transliteration,
    strokeOrder: showStrokeOrder ? strokeOrder : undefined,
    visible: !isQuizMode || quiz.answerVisible,
  } : null;

  return {
    attemptId,
    selection,
    selectedTemplate,
    strokeOrder,
    guide,
    canvasKind: !isQuizMode && selection?.source === 'words' ? 'word' as const : 'character' as const,
    selectTemplate,
    onSwipe: mode === 'quiz' ? moveQuiz : selectedTemplate ? swipePractice : undefined,
    quiz: {
      character: quiz.character,
      answerVisible: quiz.answerVisible,
      reveal: quiz.reveal,
      retry: () => {
        quiz.retry();
        startAttempt();
      },
      canGoBack: quiz.canGoBack,
      previous: () => moveQuiz(-1),
      next: () => moveQuiz(1),
    },
  };
}
