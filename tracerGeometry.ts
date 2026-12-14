import { type CharacterSource } from './characterCatalog';
import { type VectorGuide } from './characterGuideArtwork';
import { type Point } from './tracerGestures';

export type CanvasSize = {
  width: number;
  height: number;
};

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

const getGuideFontSize = (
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

type GuideGeometry = {
  source: CharacterSource;
  letter: string;
  vector?: VectorGuide;
};

export function getCanvasFrame(size: CanvasSize, guide: GuideGeometry | null) {
  const vectorBounds = guide?.vector ? getVectorGuideBounds(size, guide.vector.aspectRatio) : null;
  const fontSize = guide ? getGuideFontSize(size, guide.source, guide.letter) : 0;
  const scale = guide?.vector ? (vectorBounds?.height ?? 0) : guide ? fontSize : Math.min(size.width, size.height);

  return {
    center: { x: size.width / 2, y: size.height / 2 },
    scale,
    vectorBounds,
    fontSize,
  };
}

type CanvasFrame = ReturnType<typeof getCanvasFrame>;

export function reprojectStrokes<Stroke extends { points: Point[] }>(
  strokes: Stroke[],
  from: CanvasFrame,
  to: CanvasFrame,
) {
  if (from.scale <= 0 || to.scale <= 0) return strokes;

  const ratio = to.scale / from.scale;
  return strokes.map((stroke) => ({
    ...stroke,
    points: stroke.points.map(({ x, y }) => ({
      x: to.center.x + (x - from.center.x) * ratio,
      y: to.center.y + (y - from.center.y) * ratio,
    })),
  }));
}

const PEN_REFERENCE_SHORT_SIDE = 390;
const MAX_PEN_SCREEN_SCALE = 2.5;

export function getInkWidth(width: number, viewport: CanvasSize): number {
  const scale = Math.min(
    MAX_PEN_SCREEN_SCALE,
    Math.max(1, Math.min(viewport.width, viewport.height) / PEN_REFERENCE_SHORT_SIDE),
  );
  return width * scale;
}

export function eraseTouchedStrokes<Stroke extends { width: number; points: Point[] }>(
  strokes: Stroke[],
  start: Point,
  end: Point,
  viewport: CanvasSize,
) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const remaining = strokes.filter((stroke) => {
    const radius = 12 + getInkWidth(stroke.width, viewport) / 2;
    return !stroke.points.some(({ x, y }) => {
      const progress = lengthSquared === 0
        ? 0
        : Math.max(0, Math.min(1, ((x - start.x) * dx + (y - start.y) * dy) / lengthSquared));
      return Math.hypot(x - start.x - progress * dx, y - start.y - progress * dy) <= radius;
    });
  });
  return remaining.length === strokes.length ? strokes : remaining;
}
