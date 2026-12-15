import { TracerCanvas } from '../TracerCanvas';
import { useWorkspace } from './WorkspaceContext';

export function WritingCanvas() {
  const { writing, viewport, isDarkMode, inkColor, penWidth, tool, setTool } = useWorkspace();

  return (
    <TracerCanvas
      attemptId={writing.attemptId}
      guide={writing.guide}
      inkColor={inkColor}
      penWidth={penWidth}
      viewport={viewport}
      isDarkMode={isDarkMode}
      tool={tool}
      onToolChange={setTool}
      onSwipe={writing.onSwipe}
    />
  );
}
