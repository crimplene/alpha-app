import { useNativeLayoutTarget } from '../test-support/native-layout/NativeLayoutChecks';
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { StrokeOrderControl } from '../StrokeOrderControl';
import { TracerCanvas } from '../TracerCanvas';
import { useWorkspace } from './WorkspaceContext';
import { type CanvasSize } from '../tracerGeometry';

// Canvas allocation is separate from the outline's aspect ratio. Word artwork
// is contained by the tracer within a full-height writing area, never a strip.
export function getWritingCanvasSize(available: CanvasSize, kind: 'character' | 'word'): CanvasSize {
  if (kind === 'word') return available;
  const side = Math.min(available.width, available.height);
  return { width: side, height: side };
}

type WorkspaceLayoutProps = {
  isLandscape: boolean;
  hasWritingTools: boolean;
  controls: ReactNode;
  selectedContent?: ReactNode;
  drawingOptions?: ReactNode;
  children: ReactNode;
};

export function WorkspaceLayout({ isLandscape, hasWritingTools, controls, selectedContent, drawingOptions, children }: WorkspaceLayoutProps) {
  const controlsTarget = useNativeLayoutTarget('controls');
  const workspaceTarget = useNativeLayoutTarget('workspace');
  const boundedPortraitControls = hasWritingTools && !isLandscape;
  const scrollControls = isLandscape || boundedPortraitControls;

  return (
    <View style={[styles.content, isLandscape && styles.landscapeContent]}>
      <View style={[styles.layout, isLandscape && styles.landscapeLayout]}>
        <ScrollView
          {...controlsTarget}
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
          {isLandscape && selectedContent}
          {isLandscape && drawingOptions}
        </ScrollView>
        {!isLandscape && selectedContent && (
          <View testID="workspace-selected-content" style={styles.selectedContent}>{selectedContent}</View>
        )}

        <View {...workspaceTarget} testID="mode-workspace" style={styles.workspace}>
          {children}
        </View>
      </View>
    </View>
  );
}

export function WritingWorkspace({ prompt }: { prompt?: ReactNode }) {
  const { writing, viewport, isLandscape, isDarkMode, inkColor, penWidth, tool, setTool, strokeOrderPreference } = useWorkspace();

  const promptTarget = useNativeLayoutTarget('writing-prompt', { parent: 'workspace' });
  const toolsTarget = useNativeLayoutTarget('tools', { parent: 'workspace' });
  const { fontScale } = useWindowDimensions();
  const [availableSurface, setAvailableSurface] = useState<CanvasSize | null>(null);
  const canvasSize = availableSurface && getWritingCanvasSize(availableSurface, writing.canvasKind);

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
      renderLayout={({ canvas, tools, cue }) => (
        <>
          {prompt && (
            <View {...promptTarget} testID="writing-prompt" style={[styles.prompt, isLandscape && styles.landscapePrompt]}>
              {prompt}
            </View>
          )}
          <View
            testID="writing-surface"
            style={styles.writingSurface}
            onLayout={({ nativeEvent: { layout: { width, height } } }) => {
              if (width <= 0 || height <= 0) return;
              setAvailableSurface((current) => current?.width === width && current.height === height ? current : { width, height });
            }}
          >
            <View testID="writing-canvas-frame" style={[styles.canvasFrame, canvasSize ?? styles.unmeasuredFrame]}>
              {canvas}
            </View>
          </View>
          <View {...toolsTarget} testID="tracer-tools" style={styles.tools}>
            <View testID="tracer-tool-cue" style={{ minHeight: 16 * fontScale }}>{cue}</View>
            <View style={styles.toolRow}>{tools}</View>
            {writing.strokeOrder && !isLandscape && (
              <View style={styles.strokeControl}>
                <StrokeOrderControl
                  enabled={strokeOrderPreference.enabled}
                  isDarkMode={isDarkMode}
                  onChange={strokeOrderPreference.onChange}
                />
              </View>
            )}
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
    // Bound only the app header and activities; selected content stays in normal flow.
    maxHeight: '24%',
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  canvasFrame: {
    maxWidth: '100%',
    maxHeight: '100%',
  },
  unmeasuredFrame: {
    width: '100%',
    height: '100%',
  },
  tools: {
    flexDirection: 'column',
    gap: 4,
    paddingTop: 6,
  },
  selectedContent: { flexShrink: 0, marginBottom: 8 },
  toolRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 6,
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
  },
  strokeControl: {
    flexShrink: 0,
  },
  workspace: {
    flex: 1,
    minHeight: 0,
    minWidth: 0,
  },
});
