import { useLayoutEffect, useRef, useState } from 'react';
import { eraseTouchedStrokes, reprojectStroke, type CanvasFrame, type CanvasSize } from './tracerGeometry';
import { type Point, type TracerGestureAction } from './tracerGestures';

type StrokeStyle = {
  id: number;
  color: string;
  width: number;
};

export type PathSection = { points: Point[]; path: string };

export type RenderMark = StrokeStyle & (
  | { type: 'dot'; point: Point }
  | { type: 'path'; finished: readonly PathSection[]; active: PathSection }
);

type Stroke = RenderMark & {
  source?: { frame: CanvasFrame; points: Point[] };
};

type Mark = Extract<TracerGestureAction, { type: 'mark' }>;

const EMPTY_STROKES: Stroke[] = [];
const DRAW_POINT_SPACING = 3;
const SECTION_POINTS = 64;
const EMPTY_SECTIONS: readonly PathSection[] = [];

function buildSection(points: Point[]): PathSection {
  return {
    points,
    path: points.map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'} ${x} ${y}`).join(' '),
  };
}

function buildStroke({ id, color, width }: StrokeStyle, points: Point[], finished = EMPTY_SECTIONS): Stroke {
  if (points.length === 1) return { type: 'dot', id, color, width, point: points[0] };

  const completed: PathSection[] = [];
  let start = 0;
  while (points.length - start > SECTION_POINTS) {
    completed.push(buildSection(points.slice(start, start + SECTION_POINTS)));
    // The next section begins at this section's endpoint.
    start += SECTION_POINTS - 1;
  }
  return {
    type: 'path', id, color, width,
    finished: completed.length ? [...finished, ...completed] : finished,
    active: buildSection(points.slice(start)),
  };
}

function strokePoints(stroke: Stroke): Point[] {
  if (stroke.type === 'dot') return [stroke.point];
  if (!stroke.finished.length) return stroke.active.points;
  return [
    ...stroke.finished.flatMap(({ points }) => points.slice(0, -1)),
    ...stroke.active.points,
  ];
}

function strokeHasPoint(stroke: Stroke, matches: (point: Point) => boolean) {
  if (stroke.type === 'dot') return matches(stroke.point);
  return stroke.finished.some(({ points }) => points.some(matches)) || stroke.active.points.some(matches);
}

function interpolatePoints(start: Point, end: Point): Point[] {
  const distance = Math.hypot(end.x - start.x, end.y - start.y);
  const steps = Math.ceil(distance / DRAW_POINT_SPACING);

  return Array.from({ length: steps }, (_, index) => {
    const progress = (index + 1) / steps;
    return {
      x: start.x + (end.x - start.x) * progress,
      y: start.y + (end.y - start.y) * progress,
    };
  });
}

export function useTracerInk(attemptId: number) {
  const [strokes, setStrokes] = useState(EMPTY_STROKES);
  // A responder can deliver multiple events before React renders the next snapshot.
  const latestStrokes = useRef(EMPTY_STROKES);
  const nextStrokeId = useRef(0);
  const [currentAttempt, setCurrentAttempt] = useState(attemptId);

  if (currentAttempt !== attemptId) {
    setCurrentAttempt(attemptId);
    setStrokes(EMPTY_STROKES);
  }

  useLayoutEffect(() => {
    latestStrokes.current = EMPTY_STROKES;
  }, [attemptId]);

  function publish(next: Stroke[]) {
    if (next === latestStrokes.current) return;
    latestStrokes.current = next;
    setStrokes(next);
  }

  function draw({ from, to, startsStroke }: Mark, color: string, width: number) {
    const current = latestStrokes.current;
    if (startsStroke) {
      const points = [from, ...interpolatePoints(from, to)];
      publish([...current, buildStroke({ id: nextStrokeId.current++, color, width }, points)]);
      return;
    }

    const active = current[current.length - 1];
    if (!active || (from.x === to.x && from.y === to.y)) return;
    const tail = active.type === 'path' ? active.active.points : [active.point];
    const points = [...tail, ...interpolatePoints(from, to)];
    const finished = active.type === 'path' ? active.finished : EMPTY_SECTIONS;
    publish([...current.slice(0, -1), buildStroke(active, points, finished)]);
  }

  function erase(from: Point, to: Point, viewport: CanvasSize) {
    const before = latestStrokes.current;
    const remaining = eraseTouchedStrokes(before, from, to, viewport, strokeHasPoint);
    publish(remaining);
    return { empty: remaining.length === 0, erased: remaining.length < before.length };
  }

  function clear() {
    const hadInk = latestStrokes.current.length > 0;
    publish(EMPTY_STROKES);
    return hadInk;
  }

  function resize(from: CanvasFrame, to: CanvasFrame) {
    const current = latestStrokes.current;
    if (current.length === 0 || from.scale <= 0 || to.scale <= 0) return;

    publish(current.map((stroke) => {
      // Project from the drawn geometry so a fitted stroke returns to its original position.
      const source = stroke.source ?? { frame: from, points: strokePoints(stroke) };
      const points = reprojectStroke(source.points, source.frame, to);
      return { ...buildStroke(stroke, points), source };
    }));
  }

  const marks: readonly RenderMark[] = strokes;
  return { marks, draw, erase, clear, resize };
}
