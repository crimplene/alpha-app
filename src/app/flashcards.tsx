import { FlashcardsScreen } from '../../FlashcardsScreen';
import { useWorkspace } from '../WorkspaceContext';

export default function FlashcardsRoute() {
  const { flashcards, isLandscape, isDarkMode } = useWorkspace();

  return (
    <FlashcardsScreen
      session={flashcards}
      isLandscape={isLandscape}
      isDarkMode={isDarkMode}
    />
  );
}
