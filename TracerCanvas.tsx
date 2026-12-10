import { Fragment, useImperativeHandle, useMemo, useRef, useState, type Ref } from 'react';
import { Pressable, StyleSheet, Text, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';
import { type CharacterSource, type CharacterTemplate, type VectorGuide } from './characterCatalog';
import { getScaledPenWidth } from './drawingPreferences';
import { getThemeInkColor, getThemeStyles } from './themeStyles';

type Point = {
  x: number;
  y: number;
};

type CanvasSize = {
  width: number;
  height: number;
};

type Stroke = {
  id: number;
  color: string;
  width: number;
  points: Point[];
};

const DRAW_POINT_SPACING = 3;
const TEMPLATE_SWIPE_DISTANCE = 72;
const DRAW_GESTURE_DISTANCE = 6;

const countDevanagariClusters = (text: string) => {
  let count = 0;
  let followsVirama = false;

  for (const character of text) {
    const codePoint = character.codePointAt(0) ?? 0;
    const isMark =
      (codePoint >= 0x0900 && codePoint <= 0x0903) ||
      (codePoint >= 0x093a && codePoint <= 0x094d) ||
      (codePoint >= 0x0951 && codePoint <= 0x0957) ||
      (codePoint >= 0x0962 && codePoint <= 0x0963);
    if (isMark) {
      followsVirama = codePoint === 0x094d;
      continue;
    }

    const isConsonant =
      (codePoint >= 0x0915 && codePoint <= 0x0939) ||
      (codePoint >= 0x0958 && codePoint <= 0x095f);
    if (isConsonant && followsVirama) {
      followsVirama = false;
      continue;
    }

    followsVirama = false;
    count += 1;
  }

  return Math.max(count, 1);
};

export const getGuideFontSize = (
  size: CanvasSize,
  source: CharacterSource,
  character: string | null,
) => {
  const isComplexGuide = source === 'matras' || source === 'samyuktakshara';
  if (source === 'words' && character !== null) {
    const clusterCount = countDevanagariClusters(character);
    return Math.min(
      (size.width * 0.9) / (clusterCount * 0.92),
      size.height * 0.52,
    );
  }

  return Math.min(
    size.width * (isComplexGuide ? 0.56 : 1.22),
    size.height * (isComplexGuide ? 0.55 : 0.58),
  );
};

const getVectorGuideBounds = (
  size: CanvasSize,
  aspectRatio: number,
): { left: number; top: number; width: number; height: number } | null => {
  if (size.width <= 0 || size.height <= 0 || aspectRatio <= 0) return null;

  const height = Math.min(size.height * 0.68, (size.width * 0.9) / aspectRatio);
  const width = height * aspectRatio;
  return {
    left: (size.width - width) / 2,
    top: (size.height - height) / 2,
    width,
    height,
  };
};

const getTouchCenter = (event: GestureResponderEvent): Point | null => {
  const { touches } = event.nativeEvent;
  if (touches.length < 2) return null;

  return {
    x: touches.reduce((total, touch) => total + touch.pageX, 0) / touches.length,
    y: touches.reduce((total, touch) => total + touch.pageY, 0) / touches.length,
  };
};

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
  source: CharacterSource;
  letter: string;
  transliteration?: string;
  vector?: VectorGuide;
  strokeOrder?: CharacterTemplate['strokeOrder'];
  visible: boolean;
};

type TracerCanvasProps = {
  ref: Ref<{ clear: () => void; hasInk: () => boolean }>;
  guide: TracerGuide | null;
  inkColor: string;
  penWidth: number;
  viewport: CanvasSize;
  isDarkMode: boolean;
  onSwipe?: (direction: 1 | -1) => void;
};

export function TracerCanvas({
  ref, guide, inkColor, penWidth, viewport, isDarkMode, onSwipe,
}: TracerCanvasProps) {
  const { width: windowWidth, height: windowHeight } = viewport;
  const isLandscape = windowWidth > windowHeight;
  const styles = useMemo(() => getThemeStyles(baseStyles, isDarkMode), [isDarkMode]);
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const strokesRef = useRef<Stroke[]>([]);
  const nextStrokeId = useRef(0);
  const [canvasSize, setCanvasSize] = useState<CanvasSize>({ width: 0, height: 0 });
  const canvasSizeRef = useRef(canvasSize);
  const lastTouchRef = useRef<Point | null>(null);
  const gestureStartRef = useRef<Point | null>(null);
  const gestureModeRef = useRef<
    'pending' | 'draw' | 'navigate' | 'navigated' | null
  >(null);

  const vectorGuideTemplate = guide?.vector;
  const vectorGuideBounds = vectorGuideTemplate
    ? getVectorGuideBounds(canvasSize, vectorGuideTemplate.aspectRatio)
    : null;
  const guideFontSize = guide ? getGuideFontSize(canvasSize, guide.source, guide.letter) : 0;
  const guideTransliteration = guide?.transliteration;
  const strokeCueColor = isDarkMode ? '#A1BFA7' : '#315746';

  const resizeCanvas = ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
    const nextSize = { width: layout.width, height: layout.height };
    if (nextSize.width <= 0 || nextSize.height <= 0) return;
    const previousSize = canvasSizeRef.current;
    if (nextSize.width === previousSize.width && nextSize.height === previousSize.height) return;

    if (previousSize.width > 0 && previousSize.height > 0) {
      const getScale = (size: CanvasSize) => {
        if (vectorGuideTemplate) {
          return getVectorGuideBounds(size, vectorGuideTemplate.aspectRatio)?.height ?? 0;
        }
        if (guide) return getGuideFontSize(size, guide.source, guide.letter);
        return Math.min(size.width, size.height);
      };
      const currentScale = getScale(previousSize);
      const nextScale = getScale(nextSize);

      if (currentScale > 0 && nextScale > 0) {
        const ratio = nextScale / currentScale;
        const nextStrokes = strokesRef.current.map((stroke) => ({
          ...stroke,
          points: stroke.points.map(({ x, y }) => ({
            x: nextSize.width / 2 + (x - previousSize.width / 2) * ratio,
            y: nextSize.height / 2 + (y - previousSize.height / 2) * ratio,
          })),
        }));
        strokesRef.current = nextStrokes;
        setStrokes(nextStrokes);
      }
      resetGesture();
    }
    canvasSizeRef.current = nextSize;
    setCanvasSize(nextSize);
  };

  const startDrawing = (event: GestureResponderEvent) => {
    const { locationX, locationY } = event.nativeEvent;
    const point = { x: locationX, y: locationY };
    gestureStartRef.current = point;
    lastTouchRef.current = point;
    gestureModeRef.current = 'pending';
  };

  const startTwoFingerNavigation = (event: GestureResponderEvent) => {
    const center = getTouchCenter(event);
    if (
      !center ||
      !onSwipe ||
      gestureModeRef.current !== 'pending'
    ) {
      return;
    }

    gestureStartRef.current = center;
    lastTouchRef.current = null;
    gestureModeRef.current = 'navigate';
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
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const lengthSquared = dx * dx + dy * dy;
    const remaining = strokesRef.current.filter((stroke) => {
      const radius = 12 + getScaledPenWidth(stroke.width, windowWidth, windowHeight) / 2;
      return !stroke.points.some(({ x, y }) => {
        const progress = lengthSquared === 0
          ? 0
          : Math.max(0, Math.min(1, ((x - start.x) * dx + (y - start.y) * dy) / lengthSquared));
        return Math.hypot(x - start.x - progress * dx, y - start.y - progress * dy) <= radius;
      });
    });
    if (remaining.length !== strokesRef.current.length) {
      strokesRef.current = remaining;
      setStrokes(remaining);
    }
  };

  const continueDrawing = (event: GestureResponderEvent) => {
    const mode = gestureModeRef.current;
    const gestureStart = gestureStartRef.current;
    if (!mode || !gestureStart || mode === 'navigated') return;

    if (mode === 'navigate') {
      const center = getTouchCenter(event);
      if (!center) return;

      const deltaX = center.x - gestureStart.x;
      const deltaY = center.y - gestureStart.y;
      if (
        Math.abs(deltaX) >= TEMPLATE_SWIPE_DISTANCE &&
        Math.abs(deltaX) > Math.abs(deltaY) * 1.5
      ) {
        gestureModeRef.current = 'navigated';
        onSwipe?.(deltaX < 0 ? 1 : -1);
      }
      return;
    }

    const previousPoint = lastTouchRef.current;
    if (!previousPoint) return;

    const point = { x: event.nativeEvent.locationX, y: event.nativeEvent.locationY };

    if (mode === 'pending') {
      const deltaX = point.x - gestureStart.x;
      const deltaY = point.y - gestureStart.y;

      if (Math.hypot(deltaX, deltaY) < DRAW_GESTURE_DISTANCE) return;

      gestureModeRef.current = 'draw';
      if (tool === 'pen') beginStroke(gestureStart);
    }

    if (tool === 'eraser') {
      eraseStrokes(previousPoint, point);
      lastTouchRef.current = point;
      return;
    }

    const currentStrokes = strokesRef.current;
    const currentStroke = currentStrokes[currentStrokes.length - 1];
    if (!currentStroke) return;

    const nextStrokes = [
      ...currentStrokes.slice(0, -1),
      {
        ...currentStroke,
        points: [
          ...currentStroke.points,
          ...interpolatePoints(previousPoint, point, DRAW_POINT_SPACING),
        ],
      },
    ];
    strokesRef.current = nextStrokes;
    setStrokes(nextStrokes);
    lastTouchRef.current = point;
  };

  const clearCanvas = () => {
    strokesRef.current = [];
    setStrokes([]);
    resetGesture();
  };

  const stopDrawing = () => {
    if (gestureModeRef.current === 'pending' && gestureStartRef.current) {
      if (tool === 'eraser') {
        eraseStrokes(gestureStartRef.current, gestureStartRef.current);
      } else {
        beginStroke(gestureStartRef.current);
      }
    }
    resetGesture();
  };

  const resetGesture = () => {
    gestureModeRef.current = null;
    gestureStartRef.current = null;
    lastTouchRef.current = null;
  };

  useImperativeHandle(ref, () => ({ clear: clearCanvas, hasInk: () => strokesRef.current.length > 0 }));

  return (
    <>
      <View
        style={[styles.canvas, isLandscape && styles.landscapeCanvas]}
        onLayout={resizeCanvas}
        onStartShouldSetResponder={() => true}
        onResponderGrant={startDrawing}
        onResponderStart={startTwoFingerNavigation}
        onResponderMove={continueDrawing}
        onResponderRelease={stopDrawing}
        onResponderTerminate={resetGesture}
        accessibilityLabel="Drawing canvas"
        accessibilityHint="Use one finger to draw. With a template selected, use two fingers to swipe to another template."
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
          !vectorGuideTemplate &&
          guide.source !== 'alphabet' &&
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
                {guide.letter}
              </Text>
              {guideTransliteration && (
                <Text style={styles.guideTransliteration}>
                  {guideTransliteration}
                </Text>
              )}
            </View>
          )}
        <Svg style={StyleSheet.absoluteFill}>
          {strokes.map((stroke) => {
              const points = stroke.points;
              const strokeColor = getThemeInkColor(stroke.color, isDarkMode);
              const strokeWidth = getScaledPenWidth(
                stroke.width,
                windowWidth,
                windowHeight,
              );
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
        {(['pen', 'eraser'] as const).map((option) => (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityState={{ selected: tool === option }}
            onPress={() => setTool(option)}
            style={[styles.clearButton, tool === option && styles.selectedTool]}
          >
            <Text style={styles.clearText}>{option === 'pen' ? 'Pen' : 'Eraser'}</Text>
          </Pressable>
        ))}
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
    minHeight: 54,
    paddingTop: 6,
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
