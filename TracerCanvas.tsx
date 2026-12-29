import { useNativeLayoutTarget, useNativeDrawing } from './test-support/native-layout/NativeLayoutChecks';
import { INK_COLORS, PEN_THICKNESSES } from './drawingPreferences';
import { Fragment, memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { type GuideArtwork, type StrokeOrder } from './characterGuideArtwork';
import { DrawingToolIcon } from './DrawingToolIcon';
import { StrokeOrderGuide } from './StrokeOrderGuide';
import { getThemeInkColor, getThemeStyles, getTracingAppearance, THEME_COLORS } from './themeStyles';

import { getCanvasFrame, getInkWidth, type CanvasSize } from './tracerGeometry';
import { createTracerGestures, type TracerGestureAction } from './tracerGestures';
import { useTracerInk, type PathSection, type RenderMark } from './useTracerInk';

export type TracerGuide = {
  artwork: GuideArtwork;
  strokeOrder?: StrokeOrder;
  visible: boolean;
};

export type TracerTool = 'pen' | 'eraser';

type TracerCanvasProps = {
  attemptId: number;
  guide: TracerGuide | null;
  inkColor: string;
  penWidth: number;
  viewport: CanvasSize;
  isLandscape: boolean;
  isDarkMode: boolean;
  tool: TracerTool;
  toolPresentation?: 'row' | 'stacked';
  onToolChange: (tool: TracerTool) => void;
  onSwipe?: (direction: 1 | -1) => void;
  renderLayout: (parts: { canvas: ReactNode; tools: ReactNode; cue: ReactNode }) => ReactNode;
};

export function TracerCanvas({
  attemptId, guide, inkColor, penWidth, viewport, isLandscape, isDarkMode, tool, toolPresentation = 'row', onToolChange, onSwipe, renderLayout,
}: TracerCanvasProps) {
  const styles = useMemo(() => getThemeStyles(baseStyles, isDarkMode, {
    penCueText: 'selectedText',
    hintText: 'secondaryText',
  }), [isDarkMode]);
  const guideTarget = useNativeLayoutTarget('canvas-guide', { parent: 'canvas' });
  const inkTarget = useNativeLayoutTarget('canvas-ink', { parent: 'canvas' });
  const canvasTarget = useNativeLayoutTarget('canvas', { parent: 'workspace' });
  const penTarget = useNativeLayoutTarget('tool-pen', { parent: 'tools' });
  const eraserTarget = useNativeLayoutTarget('tool-eraser', { parent: 'tools' });
  const clearTarget = useNativeLayoutTarget('tool-clear', { parent: 'tools' });
  const penText = useNativeLayoutTarget('pen-text', { parent: 'tool-pen', text: true });
  const eraserText = useNativeLayoutTarget('eraser-text', { parent: 'tool-eraser', text: true });
  const clearText = useNativeLayoutTarget('clear-text', { parent: 'tool-clear', text: true });
  const ink = useTracerInk(attemptId);
  const appearance = getTracingAppearance(isDarkMode);
  const separation = guide?.visible ? getInkWidth(appearance.inkSeparationWidth, viewport) : 0;
  const [showPenCue, setShowPenCue] = useState(false);
  const [penHighlight] = useState(() => new Animated.Value(1));
  const [drawingAttemptId, setDrawingAttemptId] = useState(attemptId);
  if (drawingAttemptId !== attemptId) {
    setDrawingAttemptId(attemptId);
    setShowPenCue(false);
  }
  const [canvasSize, setCanvasSize] = useState<CanvasSize>({ width: 0, height: 0 });
  const canvasSizeRef = useRef(canvasSize);
  const [gestures] = useState(createTracerGestures);
  const eraserGesture = useRef({ hasInput: false, erased: false });
  const resetEraserGesture = () => { eraserGesture.current = { hasInput: false, erased: false }; };

  const artwork = guide?.artwork ?? null;
  const vectorGuideTemplate = artwork?.kind === 'vector' ? artwork.outline : null;
  const frame = getCanvasFrame(canvasSize, artwork);
  const { vectorBounds: vectorGuideBounds, fontSize: guideFontSize } = frame;
  useNativeDrawing({ attemptId, frame, marks: ink.marks, guideVisible: Boolean(guide?.visible) });

  const resizeCanvas = ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
    const nextSize = { width: layout.width, height: layout.height };
    if (nextSize.width <= 0 || nextSize.height <= 0) return;
    const previousSize = canvasSizeRef.current;
    if (nextSize.width === previousSize.width && nextSize.height === previousSize.height) return;

    if (previousSize.width > 0 && previousSize.height > 0) {
      ink.resize(
        getCanvasFrame(previousSize, artwork),
        getCanvasFrame(nextSize, artwork),
      );
      gestures.cancel();
      resetEraserGesture();
    }
    canvasSizeRef.current = nextSize;
    setCanvasSize(nextSize);
  };

  const applyGesture = (action: TracerGestureAction | undefined) => {
    if (!action) return;
    if (action.type === 'swipe') {
      onSwipe?.(action.direction);
      return;
    }

    if (tool === 'eraser') {
      const result = ink.erase(action.from, action.to, viewport);
      eraserGesture.current.hasInput = true;
      eraserGesture.current.erased ||= result.erased;
      if (result.empty) setShowPenCue(true);
      else if (result.erased) setShowPenCue(false);
      return;
    }

    ink.draw(action, inkColor, penWidth);
  };

  const clearCanvas = () => {
    const hadInk = ink.clear();
    if (tool === 'eraser' && hadInk) setShowPenCue(true);
    gestures.cancel();
    resetEraserGesture();
  };

  useLayoutEffect(() => {
    gestures.cancel();
    eraserGesture.current = { hasInput: false, erased: false };
  }, [attemptId, gestures]);

  useEffect(() => {
    if (!showPenCue) return;
    penHighlight.setValue(1);
    const fade = Animated.timing(penHighlight, {
      toValue: 0,
      duration: 1400,
      useNativeDriver: Platform.OS !== 'web',
    });
    fade.start();
    return () => fade.stop();
  }, [penHighlight, showPenCue]);

  const canvas = (
    <View
      {...canvasTarget}
      style={[styles.canvas, isLandscape && styles.landscapeCanvas]}
      onLayout={resizeCanvas}
      onStartShouldSetResponder={() => true}
      onResponderGrant={({ nativeEvent }) => {
        resetEraserGesture();
        gestures.grant(nativeEvent, canvasSizeRef.current);
      }}
      onResponderStart={({ nativeEvent }) => gestures.start(nativeEvent.touches, Boolean(onSwipe))}
      onResponderMove={({ nativeEvent }) => applyGesture(gestures.move(nativeEvent, canvasSizeRef.current))}
      onResponderEnd={({ nativeEvent }) => gestures.end(nativeEvent.touches)}
      onResponderRelease={() => {
        applyGesture(gestures.release());
        // A miss can mean the learner tried to draw with Eraser selected.
        // Judge the whole gesture so a successful erase with a blank tail stays quiet.
        if (tool === 'eraser' && eraserGesture.current.hasInput && !eraserGesture.current.erased) setShowPenCue(true);
        resetEraserGesture();
      }}
      onResponderTerminate={() => { gestures.cancel(); resetEraserGesture(); }}
      accessibilityLabel="Drawing canvas"
      accessibilityHint={onSwipe
        ? 'Use one finger to draw or erase. Swipe with two fingers to move between characters.'
        : 'Use one finger to draw or erase.'}
    >
      {guide?.visible && vectorGuideTemplate && vectorGuideBounds && (
        <Svg
          {...guideTarget}
          pointerEvents="none"
          testID="vector-template-guide"
          width={vectorGuideBounds.width}
          height={vectorGuideBounds.height}
          viewBox={`0 0 ${vectorGuideTemplate.aspectRatio * 100} 100`}
          style={[
            styles.vectorGuide,
            {
              left: vectorGuideBounds.left,
              top: vectorGuideBounds.top,
            },
          ]}
        >
          <Path
            d={vectorGuideTemplate.path}
            fill={appearance.guideFill}
            opacity={appearance.guideOpacity}
          />
          {guide.strokeOrder && (
            <StrokeOrderGuide strokeOrder={guide.strokeOrder} isDarkMode={isDarkMode} />
          )}
        </Svg>
      )}
      {guide?.visible &&
        artwork?.kind === 'text' &&
        guideFontSize > 0 && (
          <View
            pointerEvents="none"
            style={styles.guideOverlay}
          >
            <Text
              style={[
                styles.guideGlyph,
                  {
                    color: appearance.guideFill,
                    opacity: appearance.guideOpacity,
                    fontSize: guideFontSize,
                    lineHeight: guideFontSize * 1.2,
                  },
              ]}
            >
              {artwork.text}
            </Text>

          </View>
        )}
      <Svg {...inkTarget} testID="learner-ink" pointerEvents="none" style={StyleSheet.absoluteFill}>
        {/* Complete every boundary before coloured ink so crossings retain both strokes. */}
        {separation > 0 && ink.marks.map((mark) => (
          <InkMark
            key={`separation-${mark.id}`}
            mark={mark}
            color={appearance.inkSeparationColor}
            width={getInkWidth(mark.width, viewport) + separation * 2}
            separation
          />
        ))}
        {ink.marks.map((mark) => (
          <InkMark
            key={mark.id}
            mark={mark}
            color={getThemeInkColor(mark.color, isDarkMode)}
            width={getInkWidth(mark.width, viewport)}
          />
        ))}
      </Svg>
      {ink.marks.length === 0 && !guide && (
        <View pointerEvents="none" style={styles.canvasHint}>
          <View style={styles.hintIcon}>
            <View style={styles.hintLine} />
          </View>
          <Text style={styles.hintText}>
            {onSwipe ? 'One finger to draw · two fingers to change template' : 'One finger to draw'}
          </Text>
        </View>
      )}
    </View>
  );

  const inkName = INK_COLORS.find(({ value }) => value === inkColor)?.name ?? 'Custom';
  const thicknessName = PEN_THICKNESSES.find(({ width }) => width === penWidth)?.label ?? `${penWidth}`;

  const tools = (
    <>
      {(['pen', 'eraser'] as const).map((option) => {
        const isPen = option === 'pen';
        return (
          <View key={option} style={[styles.toolSlot, { flex: isPen ? 3 : 4 }, toolPresentation === 'stacked' && styles.stackedTool]}>
            <Pressable
              {...(isPen ? penTarget : eraserTarget)}
              accessibilityRole="button"
              accessibilityLabel={isPen ? 'Pen' : 'Eraser'}
              accessibilityValue={isPen ? { text: `${inkName} ink, ${thicknessName} thickness` } : undefined}
              accessibilityState={{ selected: tool === option }}
              onPress={() => {
                if (isPen) setShowPenCue(false);
                onToolChange(option);
              }}
              style={({ pressed }) => [styles.clearButton, toolPresentation === 'stacked' && styles.stackedTool, isLandscape && styles.landscapeTool, tool === option && styles.selectedTool, pressed && styles.clearButtonPressed]}
            >
              <DrawingToolIcon name={option} isDarkMode={isDarkMode} />
              <Text {...(isPen ? penText : eraserText)} style={styles.clearText}>{isPen ? 'Pen' : 'Eraser'}</Text>
              {isPen && showPenCue && (
                <Animated.View
                  pointerEvents="none"
                  style={[styles.penCueHighlight, { opacity: penHighlight }]}
                />
              )}
            </Pressable>
          </View>
        );
      })}
      <Pressable
        {...clearTarget}
        accessibilityRole="button"
        accessibilityLabel="Clear drawing"
        accessibilityState={{ disabled: ink.marks.length === 0 }}
        disabled={ink.marks.length === 0}
        onPress={clearCanvas}
        style={({ pressed }) => [
          styles.clearButton,
          isLandscape && styles.landscapeTool,
          styles.clearAction,
          toolPresentation === 'stacked' && styles.stackedTool,
          ink.marks.length === 0 && styles.clearButtonDisabled,
          pressed && ink.marks.length > 0 && styles.clearButtonPressed,
        ]}
      >
        <DrawingToolIcon name="clear" isDarkMode={isDarkMode} disabled={ink.marks.length === 0} />
        <Text {...clearText} style={[styles.clearText, ink.marks.length === 0 && styles.disabledText]}>Clear</Text>
      </Pressable>
    </>
  );

  const cue = showPenCue
    ? <Text accessibilityLiveRegion="polite" style={styles.penCueText}>Tap Pen to draw</Text>
    : null;
  return renderLayout({ canvas, tools, cue });
}

const InkMark = memo(function InkMark({ mark, color, width, separation = false }: {
  mark: RenderMark;
  color: string;
  width: number;
  separation?: boolean;
}) {
  if (mark.type === 'dot') {
    return <Circle testID={separation ? 'ink-separation-dot' : undefined} cx={mark.point.x} cy={mark.point.y} r={width / 2} fill={color} />;
  }
  return (
    <Fragment>
      <FinishedInk sections={mark.finished} color={color} width={width} separation={separation} />
      <InkPath path={mark.active.path} color={color} width={width} separation={separation} />
    </Fragment>
  );
});

function InkPath({ path, color, width, separation }: { path: string; color: string; width: number; separation: boolean }) {
  return <Path testID={separation ? 'ink-separation-path' : undefined} d={path} stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" fill="none" />;
}

const FinishedInk = memo(function FinishedInk({ sections, color, width, separation }: {
  sections: readonly PathSection[];
  color: string;
  width: number;
  separation: boolean;
}) {
  return sections.map(({ path }, index) => <InkPath key={index} path={path} color={color} width={width} separation={separation} />);
});

const baseStyles = StyleSheet.create({
  landscapeCanvas: {
    borderRadius: 18,
  },
  canvas: {
    flex: 1,
    backgroundColor: THEME_COLORS.light.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#E8E8E2',
    overflow: 'hidden',
  },
  vectorGuide: {
    position: 'absolute',
  },
  guideOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideGlyph: {
    textAlign: 'center',
    includeFontPadding: false,
  },
  canvasHint: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  hintIcon: {
    width: 42,
    height: 42,
    borderRadius: 15,
    backgroundColor: '#F3F4EF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintLine: {
    width: 18,
    height: 2,
    borderRadius: 2,
    backgroundColor: '#A6ADA4',
    transform: [{ rotate: '-35deg' }],
  },
  hintText: {
    fontSize: 13,
  },
  toolSlot: {
    flex: 1,
    minWidth: 0,
  },
  penCueText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
  penCueHighlight: {
    ...StyleSheet.absoluteFill,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: '#718F72',
  },
  clearButton: {
    minHeight: 48,
    flexGrow: 1,
    flexShrink: 1,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 15,
    backgroundColor: THEME_COLORS.light.control,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  clearAction: {
    flexBasis: 0,
    flexGrow: 3,
  },
  // Clear the positive shorthand basis as well as growth in a vertical stack.
  stackedTool: { flex: 0, flexBasis: 'auto', flexGrow: 0, flexShrink: 0 },
  landscapeTool: { flexDirection: 'row', gap: 6 },
  selectedTool: {
    backgroundColor: THEME_COLORS.light.selected,
  },
  clearButtonDisabled: {
    backgroundColor: '#ECEDE9',
  },
  clearButtonPressed: {
    backgroundColor: THEME_COLORS.light.pressed,
  },
  clearText: {
    flexShrink: 1,
    color: '#53655A',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  disabledText: {
    color: '#B8BCB5',
  },
});
