import { Fragment, memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';
import { type GuideArtwork, type StrokeOrder } from './characterGuideArtwork';
import { getThemeInkColor, getThemeStyles } from './themeStyles';

import { getCanvasFrame, getInkWidth, type CanvasSize } from './tracerGeometry';
import { createTracerGestures, type TracerGestureAction } from './tracerGestures';
import { useTracerInk, type PathSection } from './useTracerInk';

export type TracerGuide = {
  artwork: GuideArtwork;
  transliteration?: string;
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
  onToolChange: (tool: TracerTool) => void;
  onSwipe?: (direction: 1 | -1) => void;
  renderLayout: (parts: { canvas: ReactNode; tools: ReactNode }) => ReactNode;
};

export function TracerCanvas({
  attemptId, guide, inkColor, penWidth, viewport, isLandscape, isDarkMode, tool, onToolChange, onSwipe, renderLayout,
}: TracerCanvasProps) {
  const styles = useMemo(() => getThemeStyles(baseStyles, isDarkMode), [isDarkMode]);
  const ink = useTracerInk(attemptId);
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

  const artwork = guide?.artwork ?? null;
  const vectorGuideTemplate = artwork?.kind === 'vector' ? artwork.outline : null;
  const { vectorBounds: vectorGuideBounds, fontSize: guideFontSize } = getCanvasFrame(canvasSize, artwork);
  const guideTransliteration = guide?.transliteration;
  const strokeCueColor = isDarkMode ? '#A1BFA7' : '#315746';
  const solidBadgeText = isDarkMode ? '#172720' : '#FFFFFF';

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
      if (ink.erase(action.from, action.to, viewport)) setShowPenCue(true);
      return;
    }

    ink.draw(action, inkColor, penWidth);
  };

  const clearCanvas = () => {
    const hadInk = ink.clear();
    if (tool === 'eraser' && hadInk) setShowPenCue(true);
    gestures.cancel();
  };

  useLayoutEffect(() => {
    gestures.cancel();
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
      style={[styles.canvas, isLandscape && styles.landscapeCanvas]}
      onLayout={resizeCanvas}
      onStartShouldSetResponder={() => true}
      onResponderGrant={({ nativeEvent }) => gestures.grant(nativeEvent, canvasSizeRef.current)}
      onResponderStart={({ nativeEvent }) => gestures.start(nativeEvent.touches, Boolean(onSwipe))}
      onResponderMove={({ nativeEvent }) => applyGesture(gestures.move(nativeEvent, canvasSizeRef.current))}
      onResponderEnd={({ nativeEvent }) => gestures.end(nativeEvent.touches)}
      onResponderRelease={() => applyGesture(gestures.release())}
      onResponderTerminate={gestures.cancel}
      accessibilityLabel="Drawing canvas"
      accessibilityHint={onSwipe
        ? 'Use one finger to draw or erase. Swipe with two fingers to move between characters.'
        : 'Use one finger to draw or erase.'}
    >
      {guide?.visible && vectorGuideTemplate && vectorGuideBounds && (
        <Svg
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
            fill={isDarkMode ? '#A1BFA7' : '#718477'}
            opacity={0.38}
          />
          {guide.strokeOrder?.map(({ path, arrow }, index) => (
            <Fragment key={index}>
              <Path
                testID="stroke-order-path"
                d={path}
                fill="none"
                stroke={strokeCueColor}
                strokeWidth={1.6}
                strokeDasharray="3 2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Path
                testID="stroke-order-arrow"
                d={arrow}
                fill="none"
                stroke={strokeCueColor}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Fragment>
          ))}
          {guide.strokeOrder?.map(({ path, label }, index) => {
            const [startX, startY] = path.slice(1).split(' ', 2).map(Number);
            return (
              <Fragment key={index}>
                <Path
                  testID="stroke-order-leader"
                  d={`M${label.x} ${label.y} L${startX} ${startY}`}
                  stroke={strokeCueColor}
                  strokeWidth={0.8}
                />
                <Circle
                  testID="stroke-order-start"
                  cx={startX}
                  cy={startY}
                  r={2.2}
                  fill={isDarkMode ? '#FFBF69' : '#A33D16'}
                  stroke={isDarkMode ? '#202824' : '#FFFEFC'}
                  strokeWidth={0.88}
                />
                <Circle cx={label.x} cy={label.y} r={4.5} fill={strokeCueColor} />
                <SvgText
                  testID="stroke-order-number"
                  x={label.x}
                  y={label.y}
                  alignmentBaseline="central"
                  textAnchor="middle"
                  fontSize={6.5}
                  fontWeight="bold"
                  fill={solidBadgeText}
                >
                  {index + 1}
                </SvgText>
              </Fragment>
            );
          })}
        </Svg>
      )}
      {guide?.visible && vectorGuideTemplate && guideTransliteration && (
        <Text pointerEvents="none" style={styles.guideTransliteration}>
          {guideTransliteration}
        </Text>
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
                    fontSize: guideFontSize,
                    lineHeight: guideFontSize * 1.2,
                  },
              ]}
            >
              {artwork.text}
            </Text>
            {guideTransliteration && (
              <Text style={styles.guideTransliteration}>
                {guideTransliteration}
              </Text>
            )}
          </View>
        )}
      <Svg pointerEvents="none" style={StyleSheet.absoluteFill}>
        {ink.marks.map((mark) => {
          const color = getThemeInkColor(mark.color, isDarkMode);
          const width = getInkWidth(mark.width, viewport);
          if (mark.type === 'dot') {
            return (
              <Circle
                key={mark.id}
                cx={mark.point.x}
                cy={mark.point.y}
                r={width / 2}
                fill={color}
              />
            );
          }
          return (
            <Fragment key={mark.id}>
              <FinishedInk sections={mark.finished} color={color} width={width} />
              <InkPath path={mark.active.path} color={color} width={width} />
            </Fragment>
          );
        })}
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

  const tools = (
    <>
      {(['pen', 'eraser'] as const).map((option) => {
        const isPen = option === 'pen';
        return (
          <View key={option} style={styles.toolSlot}>
            {isPen && showPenCue && (
              <Text accessibilityLiveRegion="polite" style={styles.penCueText}>Tap Pen to draw</Text>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: tool === option }}
              onPress={() => {
                if (isPen) setShowPenCue(false);
                onToolChange(option);
              }}
              style={[styles.clearButton, tool === option && styles.selectedTool]}
            >
              <Text style={styles.clearText}>{isPen ? 'Pen' : 'Eraser'}</Text>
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
        accessibilityRole="button"
        accessibilityLabel="Clear drawing"
        accessibilityState={{ disabled: ink.marks.length === 0 }}
        disabled={ink.marks.length === 0}
        onPress={clearCanvas}
        style={({ pressed }) => [
          styles.clearButton,
          ink.marks.length === 0 && styles.clearButtonDisabled,
          pressed && ink.marks.length > 0 && styles.clearButtonPressed,
        ]}
      >
        <Text style={[styles.clearIcon, ink.marks.length === 0 && styles.disabledText]}>×</Text>
        <Text style={[styles.clearText, ink.marks.length === 0 && styles.disabledText]}>Clear</Text>
      </Pressable>
    </>
  );

  return renderLayout({ canvas, tools });
}

function InkPath({ path, color, width }: { path: string; color: string; width: number }) {
  return <Path d={path} stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" fill="none" />;
}

const FinishedInk = memo(function FinishedInk({ sections, color, width }: {
  sections: readonly PathSection[];
  color: string;
  width: number;
}) {
  return sections.map(({ path }, index) => <InkPath key={index} path={path} color={color} width={width} />);
});

const baseStyles = StyleSheet.create({
  landscapeCanvas: {
    borderRadius: 18,
  },
  canvas: {
    flex: 1,
    backgroundColor: '#FFFEFC',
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
    color: '#718477',
    opacity: 0.38,
    textAlign: 'center',
    includeFontPadding: false,
  },
  guideTransliteration: {
    position: 'absolute',
    right: '6%',
    bottom: '5%',
    color: '#718477',
    fontSize: 20,
    fontWeight: '700',
    opacity: 0.9,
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
    color: '#A0A49D',
    fontSize: 13,
  },
  toolSlot: {
    flexShrink: 1,
  },
  penCueText: {
    position: 'absolute',
    bottom: '100%',
    left: 0,
    width: 160,
    marginBottom: 1,
    color: '#394A3F',
    fontSize: 12,
    fontWeight: '600',
  },
  penCueHighlight: {
    ...StyleSheet.absoluteFill,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: '#718F72',
  },
  clearButton: {
    minHeight: 42,
    flexShrink: 1,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 15,
    backgroundColor: '#E9ECE6',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  selectedTool: {
    backgroundColor: '#DDE8DD',
  },
  clearButtonDisabled: {
    backgroundColor: '#ECEDE9',
  },
  clearButtonPressed: {
    opacity: 0.7,
  },
  clearIcon: {
    color: '#53655A',
    fontSize: 19,
    lineHeight: 21,
    fontWeight: '400',
  },
  clearText: {
    flexShrink: 1,
    color: '#53655A',
    fontSize: 13,
    fontWeight: '600',
  },
  disabledText: {
    color: '#B8BCB5',
  },
});
