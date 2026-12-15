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

type CanvasFrame = ReturnType<typeof getCanvasFrame>;

function projectAxis(fromCenter: number, toCenter: number, fromGuide: number, toGuide: number) {
  return (coordinate: number) => {
    const offset = coordinate - fromCenter;
    const distance = Math.abs(offset);
    // Preserve alignment over the guide and interpolate the margin to the canvas edge.
    const projected = distance <= fromGuide
      ? distance * toGuide / fromGuide
      : toGuide + (distance - fromGuide) * (toCenter - toGuide) / (fromCenter - fromGuide);
    return toCenter + Math.sign(offset) * projected;
  };
}

export function reprojectStrokes<Stroke extends { points: Point[] }>(
  strokes: Stroke[],
  from: CanvasFrame,
  to: CanvasFrame,
) {
  if (from.scale <= 0 || to.scale <= 0) return strokes;

  // Text and blank canvases have no outline bounds, so use a centered region
  // based on the existing ink scale with room to interpolate at each edge.
  const projectX = projectAxis(
    from.center.x, to.center.x,
    from.vectorBounds ? from.vectorBounds.width / 2 : from.scale * 0.45,
    to.vectorBounds ? to.vectorBounds.width / 2 : to.scale * 0.45,
  );
  const projectY = projectAxis(
    from.center.y, to.center.y,
    from.vectorBounds ? from.vectorBounds.height / 2 : from.scale * 0.45,
    to.vectorBounds ? to.vectorBounds.height / 2 : to.scale * 0.45,
  );
  return strokes.map((stroke) => ({
    ...stroke,
    points: stroke.points.map(({ x, y }) => ({
      x: projectX(x),
      y: projectY(y),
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
