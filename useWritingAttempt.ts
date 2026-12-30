import { createActivityPools, DEFAULT_CONTENT_SELECTION, getSelectedActivityPools } from './activityPools';
import { useEffectEvent, useLayoutEffect, useState, useMemo } from 'react';
import { getAdjacentTemplateId, resolveTemplateSelection } from './characterCatalog';
import { useWritingQuiz } from './WritingQuiz';
import { type TracerGuide } from './TracerCanvas';

export type WritingMode = 'practice' | 'quiz' | 'flashcards';

export function useWritingAttempt(mode: WritingMode, showStrokeOrder: boolean) {
  const [previousMode, setPreviousMode] = useState(mode);
  const [selected, setSelected] = useState<{ id: string; lessonId?: string } | null>(null);
  const selectedId = selected?.id ?? null;
  const [attemptId, setAttemptId] = useState(0);
  const selection = selectedId === null ? undefined : resolveTemplateSelection(selectedId, selected?.lessonId);
  const source = selection?.source ?? DEFAULT_CONTENT_SELECTION.source;
  const learningSetId = selection?.learningSetId ?? DEFAULT_CONTENT_SELECTION.learningSetId;
  const lessonId = selection?.lessonId;
  const validSelection = selected === null || selection !== undefined;
  const pools = useMemo(() => validSelection ? getSelectedActivityPools({ source, learningSetId, lessonId }) : createActivityPools([]), [validSelection, source, learningSetId, lessonId]);
  const quiz = useWritingQuiz(pools.quiz);
  const selectedTemplate = selection?.template;
  const strokeOrder = mode === 'practice' ? selectedTemplate?.strokeOrder : undefined;

  const startAttempt = () => setAttemptId((previous) => previous + 1);

  if (mode !== previousMode) {
    setPreviousMode(mode);
    startAttempt();
  }

  const isQuizMode = mode === 'quiz';
  const startQuiz = useEffectEvent(quiz.start);
  useLayoutEffect(() => {
    if (isQuizMode) startQuiz();
  }, [isQuizMode, pools.quiz]);

  const selectTemplate = (id: string, lessonId?: string) => {
    const next = resolveTemplateSelection(id, lessonId);
    if (!next || id === selectedId && next.lessonId === selection?.lessonId) return;
    setSelected({ id, lessonId: next.lessonId });
    startAttempt();
  };

  const moveQuiz = (direction: 1 | -1) => {
    if (direction === -1 && !quiz.canGoBack || direction === 1 && !quiz.canGoNext) return;
    quiz.move(direction);
    startAttempt();
  };

  const swipePractice = (direction: 1 | -1) => {
    if (selectedId === null) return;
    const nextId = getAdjacentTemplateId(selectedId, direction, selection?.lessonId);
    if (nextId) selectTemplate(nextId, selection?.lessonId);
  };

  const guideTemplate = isQuizMode ? quiz.character : selectedTemplate;
  const guide: TracerGuide | null = guideTemplate ? {
    artwork: guideTemplate.artwork,
    strokeOrder: showStrokeOrder ? strokeOrder : undefined,
    visible: !isQuizMode || quiz.answerVisible,
  } : null;

  return {
    pools,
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
      canGoNext: quiz.canGoNext,
      previous: () => moveQuiz(-1),
      next: () => moveQuiz(1),
    },
  };
}
