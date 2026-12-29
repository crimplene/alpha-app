import { createContext, useContext } from 'react';
import { type TracerTool } from '../TracerCanvas';
import { type CanvasSize } from '../tracerGeometry';
import { type useFlashcardSession } from '../useFlashcardSession';
import { type useWritingAttempt } from '../useWritingAttempt';

type Workspace = {
  viewport: CanvasSize;
  isLandscape: boolean;
  isDarkMode: boolean;
  writing: ReturnType<typeof useWritingAttempt>;
  flashcards: ReturnType<typeof useFlashcardSession>;
  inkColor: string;
  penWidth: number;
  tool: TracerTool;
  setTool: (tool: TracerTool) => void;
  strokeOrderPreference: { enabled: boolean; onChange: (enabled: boolean) => void };
};

// The shared workspace selects prompt presentation; experiences supply content.
export const WritingPresentationContext = createContext({ compact: false });

export const WorkspaceContext = createContext<Workspace | null>(null);

export function useWorkspace() {
  const workspace = useContext(WorkspaceContext);
  if (!workspace) throw new Error('A mode workspace requires the app layout.');
  return workspace;
}
