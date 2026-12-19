import { WritingQuizPrompt } from '../../WritingQuiz';
import { useWorkspace } from '../WorkspaceContext';
import { WritingWorkspace } from '../WorkspaceLayout';

export default function QuizRoute() {
  const { writing: { quiz }, isLandscape, isDarkMode } = useWorkspace();

  return (
    <WritingWorkspace
      prompt={quiz.character && (
        <WritingQuizPrompt
          character={quiz.character}
          answerVisible={quiz.answerVisible}
          onReveal={quiz.reveal}
          onRetry={quiz.retry}
          onNext={quiz.next}
          onPrevious={quiz.previous}
          canGoBack={quiz.canGoBack}
          isLandscape={isLandscape}
          isDarkMode={isDarkMode}
        />
      )}
    />
  );
}
