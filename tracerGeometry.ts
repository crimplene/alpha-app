import { type GuideArtwork } from './characterGuideArtwork';
import { type Point } from './tracerGestures';

export type CanvasSize = {
  width: number;
  height: number;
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

export function getCanvasFrame(size: CanvasSize, artwork: GuideArtwork | null) {
  const vectorBounds = artwork?.kind === 'vector'
    ? getVectorGuideBounds(size, artwork.outline.aspectRatio)
    : null;
  const fontSize = artwork?.kind === 'text'
    ? Math.min(size.width * artwork.widthScale, size.height * artwork.heightScale)
    : 0;
  const scale = artwork?.kind === 'vector'
    ? vectorBounds?.height ?? 0
    : artwork ? fontSize : Math.min(size.width, size.height);

  return {
    center: { x: size.width / 2, y: size.height / 2 },
    scale,
    vectorBounds,
    fontSize,
  };
}

export type CanvasFrame = ReturnType<typeof getCanvasFrame>;

export function reprojectStroke(
  points: Point[],
  from: CanvasFrame,
  to: CanvasFrame,
) {
  if (from.scale <= 0 || to.scale <= 0) return points;
  if (from.center.x === to.center.x && from.center.y === to.center.y && from.scale === to.scale) {
    return points;
  }

  let { x: minX, y: minY } = points[0];
  let maxX = minX;
  let maxY = minY;
  for (const { x, y } of points) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }

  const width = to.center.x * 2;
  const height = to.center.y * 2;
  const inset = Math.min(1, width / 4, height / 4);
  // Use the guide scale unless the whole stroke needs to shrink to fit.
  const scale = Math.min(
    to.scale / from.scale,
    (width - inset * 2) / (maxX - minX),
    (height - inset * 2) / (maxY - minY),
  );
  // Keep guide alignment where possible and shift the whole stroke at an edge.
  const offsetX = Math.max(
    inset - minX * scale,
    Math.min(to.center.x - from.center.x * scale, width - inset - maxX * scale),
  );
  const offsetY = Math.max(
    inset - minY * scale,
    Math.min(to.center.y - from.center.y * scale, height - inset - maxY * scale),
  );
  return points.map(({ x, y }) => ({ x: x * scale + offsetX, y: y * scale + offsetY }));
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

export function eraseTouchedStrokes<Stroke extends { width: number }>(
  strokes: Stroke[],
  start: Point,
  end: Point,
  viewport: CanvasSize,
  hasPoint: (stroke: Stroke, matches: (point: Point) => boolean) => boolean,
) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const remaining = strokes.filter((stroke) => {
    const radius = 12 + getInkWidth(stroke.width, viewport) / 2;
    return !hasPoint(stroke, ({ x, y }) => {
      const progress = lengthSquared === 0
        ? 0
        : Math.max(0, Math.min(1, ((x - start.x) * dx + (y - start.y) * dy) / lengthSquared));
      return Math.hypot(x - start.x - progress * dx, y - start.y - progress * dy) <= radius;
    });
  });
  return remaining.length === strokes.length ? strokes : remaining;
}
