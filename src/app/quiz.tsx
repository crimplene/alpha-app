import { WritingQuizPrompt } from '../../WritingQuiz';
import { useWorkspace } from '../WorkspaceContext';
import { WritingCanvas } from '../WritingCanvas';

export default function QuizRoute() {
  const { writing: { quiz }, isLandscape, isDarkMode } = useWorkspace();

  return (
    <>
      {quiz.character && (
        <WritingQuizPrompt
          character={quiz.character}
          answerVisible={quiz.answerVisible}
          onReveal={quiz.reveal}
          onRetry={quiz.retry}
          onNext={quiz.next}
          isLandscape={isLandscape}
          isDarkMode={isDarkMode}
        />
      )}
      <WritingCanvas />
    </>
  );
}
