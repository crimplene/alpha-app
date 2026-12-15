import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';
import { type GuideArtwork, type StrokeOrder } from './characterGuideArtwork';
import { getThemeInkColor, getThemeStyles } from './themeStyles';

import { eraseTouchedStrokes, getCanvasFrame, getInkWidth, reprojectStrokes, type CanvasSize } from './tracerGeometry';
import { createTracerGestures, type Point, type TracerGestureAction } from './tracerGestures';

type Stroke = {
  id: number;
  color: string;
  width: number;
  points: Point[];
};

const DRAW_POINT_SPACING = 3;

const interpolatePoints = (start: Point, end: Point, spacing: number): Point[] => {
  const distance = Math.hypot(end.x - start.x, end.y - start.y);
  const steps = Math.max(1, Math.ceil(distance / spacing));

  return Array.from({ length: steps }, (_, index) => {
    const progress = (index + 1) / steps;
    return {
      x: start.x + (end.x - start.x) * progress,
      y: start.y + (end.y - start.y) * progress,
    };
  });
};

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
  isDarkMode: boolean;
  tool: TracerTool;
  onToolChange: (tool: TracerTool) => void;
  onSwipe?: (direction: 1 | -1) => void;
};

export function TracerCanvas({
  attemptId, guide, inkColor, penWidth, viewport, isDarkMode, tool, onToolChange, onSwipe,
}: TracerCanvasProps) {
  const { width: windowWidth, height: windowHeight } = viewport;
  const isLandscape = windowWidth > windowHeight;
  const styles = useMemo(() => getThemeStyles(baseStyles, isDarkMode), [isDarkMode]);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [showPenCue, setShowPenCue] = useState(false);
  const [penHighlight] = useState(() => new Animated.Value(1));
  const [drawingAttemptId, setDrawingAttemptId] = useState(attemptId);
  if (drawingAttemptId !== attemptId) {
    setDrawingAttemptId(attemptId);
    setStrokes([]);
    setShowPenCue(false);
  }
  const strokesRef = useRef<Stroke[]>([]);
  const nextStrokeId = useRef(0);
  const [canvasSize, setCanvasSize] = useState<CanvasSize>({ width: 0, height: 0 });
  const canvasSizeRef = useRef(canvasSize);
  const [gestures] = useState(createTracerGestures);

  const artwork = guide?.artwork ?? null;
  const vectorGuideTemplate = artwork?.kind === 'vector' ? artwork.outline : null;
  const { vectorBounds: vectorGuideBounds, fontSize: guideFontSize } = getCanvasFrame(canvasSize, artwork);
  const guideTransliteration = guide?.transliteration;
  const strokeCueColor = isDarkMode ? '#A1BFA7' : '#315746';

  const resizeCanvas = ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
    const nextSize = { width: layout.width, height: layout.height };
    if (nextSize.width <= 0 || nextSize.height <= 0) return;
    const previousSize = canvasSizeRef.current;
    if (nextSize.width === previousSize.width && nextSize.height === previousSize.height) return;

    if (previousSize.width > 0 && previousSize.height > 0) {
      const currentStrokes = strokesRef.current;
      const nextStrokes = reprojectStrokes(
        currentStrokes,
        getCanvasFrame(previousSize, artwork),
        getCanvasFrame(nextSize, artwork),
      );
      if (nextStrokes !== currentStrokes) {
        strokesRef.current = nextStrokes;
        setStrokes(nextStrokes);
      }
      gestures.cancel();
    }
    canvasSizeRef.current = nextSize;
    setCanvasSize(nextSize);
  };

  const beginStroke = (point: Point) => {
    const nextStrokes = [
      ...strokesRef.current,
      {
        id: nextStrokeId.current++,
        color: inkColor,
        width: penWidth,
        points: [point],
      },
    ];
    strokesRef.current = nextStrokes;
    setStrokes(nextStrokes);
  };

  const eraseStrokes = (start: Point, end: Point) => {
    const currentStrokes = strokesRef.current;
    if (currentStrokes.length === 0) {
      setShowPenCue(true);
      return;
    }
    const remaining = eraseTouchedStrokes(currentStrokes, start, end, viewport);
    if (remaining !== currentStrokes) {
      strokesRef.current = remaining;
      setStrokes(remaining);
      if (remaining.length === 0) setShowPenCue(true);
    }
  };

  const applyGesture = (action: TracerGestureAction | undefined) => {
    if (!action) return;
    if (action.type === 'swipe') {
      onSwipe?.(action.direction);
      return;
    }

    const { from, to, startsStroke } = action;
    if (tool === 'eraser') {
      eraseStrokes(from, to);
      return;
    }

    if (startsStroke) beginStroke(from);
    if (from.x === to.x && from.y === to.y) return;

    const currentStrokes = strokesRef.current;
    const currentStroke = currentStrokes[currentStrokes.length - 1];
    if (!currentStroke) return;

    const nextStrokes = [
      ...currentStrokes.slice(0, -1),
      {
        ...currentStroke,
        points: [
          ...currentStroke.points,
          ...interpolatePoints(from, to, DRAW_POINT_SPACING),
        ],
      },
    ];
    strokesRef.current = nextStrokes;
    setStrokes(nextStrokes);
  };

  const clearCanvas = () => {
    if (tool === 'eraser' && strokesRef.current.length > 0) setShowPenCue(true);
    strokesRef.current = [];
    setStrokes([]);
    gestures.cancel();
  };

  useLayoutEffect(() => {
    strokesRef.current = [];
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

  return (
    <>
      <View
        style={[styles.canvas, isLandscape && styles.landscapeCanvas]}
        onLayout={resizeCanvas}
        onStartShouldSetResponder={() => true}
        onResponderGrant={({ nativeEvent }) => gestures.grant(nativeEvent, canvasSizeRef.current)}
        onResponderStart={({ nativeEvent }) => gestures.start(nativeEvent.touches, Boolean(onSwipe))}
        onResponderMove={({ nativeEvent }) => applyGesture(gestures.move(nativeEvent, canvasSizeRef.current))}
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
            {guide.strokeOrder?.map(({ path, arrow, label }, index) => (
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
                <Circle cx={label.x} cy={label.y} r={5.5} fill={strokeCueColor} />
                <SvgText
                  testID="stroke-order-number"
                  x={label.x}
                  y={label.y}
                  alignmentBaseline="central"
                  textAnchor="middle"
                  fontSize={8}
                  fontWeight="bold"
                  fill={isDarkMode ? '#172720' : '#FFFFFF'}
                >
                  {index + 1}
                </SvgText>
              </Fragment>
            ))}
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
          {strokes.map((stroke) => {
              const points = stroke.points;
              const strokeColor = getThemeInkColor(stroke.color, isDarkMode);
              const strokeWidth = getInkWidth(stroke.width, viewport);
              if (points.length === 1) {
                return (
                  <Circle
                    key={stroke.id}
                    cx={points[0].x}
                    cy={points[0].y}
                    r={strokeWidth / 2}
                    fill={strokeColor}
                  />
                );
              }
              const path = points
                .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
                .join(' ');
              return (
                <Path
                  key={stroke.id}
                  d={path}
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              );
          })}
        </Svg>
        {strokes.length === 0 && !guide && (
          <View pointerEvents="none" style={styles.canvasHint}>
            <View style={styles.hintIcon}>
              <View style={styles.hintLine} />
            </View>
            <Text style={styles.hintText}>
              One finger to draw · two fingers to change template
            </Text>
          </View>
        )}
      </View>

      <View style={[styles.footer, isLandscape && styles.landscapeFooter]}>
        {(['pen', 'eraser'] as const).map((option) => {
          const isPen = option === 'pen';
          return (
            <View key={option}>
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
          accessibilityState={{ disabled: strokes.length === 0 }}
          disabled={strokes.length === 0}
          onPress={clearCanvas}
          style={({ pressed }) => [
            styles.clearButton,
            strokes.length === 0 && styles.clearButtonDisabled,
            pressed && strokes.length > 0 && styles.clearButtonPressed,
          ]}
        >
          <Text style={[styles.clearIcon, strokes.length === 0 && styles.disabledText]}>×</Text>
          <Text style={[styles.clearText, strokes.length === 0 && styles.disabledText]}>Clear</Text>
        </Pressable>
      </View>
    </>
  );
}

const baseStyles = StyleSheet.create({
  landscapeCanvas: {
    minHeight: 0,
    borderRadius: 18,
  },
  canvas: {
    flex: 1,
    minHeight: 220,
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
  footer: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
  },
  landscapeFooter: {
    minHeight: 69,
    paddingTop: 8,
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
    height: 42,
    paddingHorizontal: 15,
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
    color: '#53655A',
    fontSize: 13,
    fontWeight: '600',
  },
  disabledText: {
    color: '#B8BCB5',
  },
});
