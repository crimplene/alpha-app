import { getThemeColors } from '../../themeStyles';
import { Text } from 'react-native';
import { WritingQuizPrompt } from '../../WritingQuiz';
import { useWorkspace } from '../WorkspaceContext';
import { WritingWorkspace } from '../WorkspaceLayout';

export default function QuizRoute() {
  const { writing: { quiz }, isLandscape, isDarkMode } = useWorkspace();

  if (!quiz.character) return <Text style={{ color: getThemeColors(isDarkMode).primaryText }}>Quiz is unavailable for this selection. Choose content in Practice.</Text>;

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
          canGoNext={quiz.canGoNext}
          isLandscape={isLandscape}
          isDarkMode={isDarkMode}
        />
      )}
    />
  );
}
