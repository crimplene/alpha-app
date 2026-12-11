import { useState } from 'react';
import { getActiveCharacterGroups, getCharacterTemplate, type CharacterSource } from './characterCatalog';
import { useWritingQuiz } from './WritingQuiz';
import { type TracerGuide } from './TracerCanvas';

export type WritingMode = 'practice' | 'quiz' | 'flashcards';

export function useWritingAttempt(showStrokeOrder: boolean) {
  const [mode, setMode] = useState<WritingMode>('practice');
  const [selection, setSelection] = useState<{
    source: CharacterSource;
    lesson: number;
    id: string | null;
  }>({ source: 'alphabet', lesson: 0, id: null });
  const [attemptId, setAttemptId] = useState(0);
  const quiz = useWritingQuiz();
  const selectedTemplate = selection.id === null ? undefined : getCharacterTemplate(selection.id);
  const strokeOrder = mode === 'practice' ? selectedTemplate?.strokeOrder : undefined;

  const startAttempt = () => setAttemptId((previous) => previous + 1);

  const enterMode = (nextMode: WritingMode) => {
    if (nextMode === mode) return false;
    if (nextMode === 'quiz') quiz.start();
    setMode(nextMode);
    startAttempt();
    return true;
  };

  const selectTemplate = (source: CharacterSource, lesson: number, id: string) => {
    if (id === selection.id) return;
    setSelection({ source, lesson, id });
    startAttempt();
  };

  const moveQuiz = (direction: 1 | -1) => {
    if (direction === -1 && !quiz.canGoBack) return;
    quiz.move(direction);
    startAttempt();
  };

  const swipePractice = (direction: 1 | -1) => {
    const characters = getActiveCharacterGroups(selection.source, selection.lesson)
      .flatMap(({ characters }) => characters);
    const index = characters.findIndex(({ id }) => id === selection.id);
    const nextIndex = index === -1
      ? direction === 1 ? 0 : characters.length - 1
      : (index + direction + characters.length) % characters.length;
    const next = characters[nextIndex];
    if (next) selectTemplate(selection.source, selection.lesson, next.id);
  };

  const guide: TracerGuide | null = mode === 'quiz'
    ? quiz.character && {
        source: 'alphabet',
        letter: quiz.character.letter,
        vector: quiz.character.vector,
        visible: quiz.answerVisible,
      }
    : selectedTemplate ? {
        source: selection.source,
        letter: selectedTemplate.letter,
        transliteration: selectedTemplate.transliteration,
        vector: selectedTemplate.vector,
        strokeOrder: showStrokeOrder ? strokeOrder : undefined,
        visible: true,
      } : null;

  return {
    attemptId,
    mode,
    selection,
    selectedTemplate,
    strokeOrder,
    guide,
    enterMode,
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
      next: () => moveQuiz(1),
    },
  };
}
