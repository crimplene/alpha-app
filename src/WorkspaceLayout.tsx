import { type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { TracerCanvas } from '../TracerCanvas';
import { useWorkspace } from './WorkspaceContext';
import { type CanvasSize } from '../tracerGeometry';

export type InkSettingsPlacement = 'sheet' | 'docked' | 'inline';

export function getWorkspaceLayout({ width, height }: CanvasSize): {
  isLandscape: boolean;
  inkSettingsPlacement: InkSettingsPlacement;
} {
  const isLandscape = width > height;
  return {
    isLandscape,
    inkSettingsPlacement: isLandscape ? (width >= 1000 ? 'inline' : 'docked') : 'sheet',
  };
}

type WorkspaceLayoutProps = {
  isLandscape: boolean;
  hasWritingTools: boolean;
  controls: ReactNode;
  strokeOrderControl?: ReactNode;
  children: ReactNode;
};

export function WorkspaceLayout({ isLandscape, hasWritingTools, controls, strokeOrderControl, children }: WorkspaceLayoutProps) {
  const boundedPortraitControls = hasWritingTools && !isLandscape;
  const scrollControls = isLandscape || boundedPortraitControls;

  return (
    <View style={[styles.content, isLandscape && styles.landscapeContent]}>
      <View style={[styles.layout, isLandscape && styles.landscapeLayout]}>
        <ScrollView
          testID="workspace-controls"
          style={[
            styles.controls,
            isLandscape && styles.landscapeControls,
            boundedPortraitControls && styles.portraitWritingControls,
          ]}
          scrollEnabled={scrollControls}
          showsVerticalScrollIndicator={scrollControls}
        >
          {controls}
          {isLandscape && strokeOrderControl}
        </ScrollView>

        <View testID="mode-workspace" style={styles.workspace}>
          {!isLandscape && strokeOrderControl}
          {children}
        </View>
      </View>
    </View>
  );
}

export function WritingWorkspace({ prompt }: { prompt?: ReactNode }) {
  const { writing, viewport, isLandscape, isDarkMode, inkColor, penWidth, tool, setTool } = useWorkspace();

  return (
    <TracerCanvas
      attemptId={writing.attemptId}
      guide={writing.guide}
      inkColor={inkColor}
      penWidth={penWidth}
      viewport={viewport}
      isLandscape={isLandscape}
      isDarkMode={isDarkMode}
      tool={tool}
      onToolChange={setTool}
      onSwipe={writing.onSwipe}
      renderLayout={({ canvas, tools }) => (
        <>
          {prompt && (
            <View testID="writing-prompt" style={[styles.prompt, isLandscape && styles.landscapePrompt]}>
              {prompt}
            </View>
          )}
          <View testID="writing-surface" style={styles.writingSurface}>{canvas}</View>
          <View testID="tracer-tools" style={[styles.tools, isLandscape && styles.landscapeTools]}>
            {tools}
          </View>
        </>
      )}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 12,
  },
  landscapeContent: {
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 8,
  },
  layout: {
    flex: 1,
  },
  landscapeLayout: {
    flexDirection: 'row',
    gap: 12,
  },
  controls: {
    flexGrow: 0,
    flexShrink: 0,
  },
  landscapeControls: {
    width: '34%',
    maxWidth: 320,
  },
  portraitWritingControls: {
    // Keep space for the prompt, drawable area, and tools as text wraps.
    maxHeight: '36%',
  },
  prompt: {
    minHeight: 76,
    marginBottom: 10,
  },
  landscapePrompt: {
    minHeight: 58,
    marginBottom: 6,
  },
  writingSurface: {
    flex: 1,
    minHeight: 0,
  },
  tools: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
  },
  landscapeTools: {
    minHeight: 69,
    paddingTop: 8,
  },
  workspace: {
    flex: 1,
    minHeight: 0,
    minWidth: 0,
  },
});
