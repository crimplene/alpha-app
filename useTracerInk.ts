import { useLayoutEffect, useRef, useState } from 'react';
import { eraseTouchedStrokes, reprojectStroke, type CanvasFrame, type CanvasSize } from './tracerGeometry';
import { type Point, type TracerGestureAction } from './tracerGestures';

type StrokeStyle = {
  id: number;
  color: string;
  width: number;
};

type RenderMark = StrokeStyle & (
  | { type: 'dot'; point: Point }
  | { type: 'path'; path: string }
);

type Stroke = RenderMark & {
  points: Point[];
  source?: { frame: CanvasFrame; points: Point[] };
};

type Mark = Extract<TracerGestureAction, { type: 'mark' }>;

const EMPTY_STROKES: Stroke[] = [];
const DRAW_POINT_SPACING = 3;

function buildStroke({ id, color, width }: StrokeStyle, points: Point[]): Stroke {
  if (points.length === 1) return { type: 'dot', id, color, width, points, point: points[0] };
  const path = points.map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ');
  return { type: 'path', id, color, width, points, path };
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
    const points = [...active.points, ...interpolatePoints(from, to)];
    publish([...current.slice(0, -1), buildStroke(active, points)]);
  }

  function erase(from: Point, to: Point, viewport: CanvasSize) {
    const remaining = eraseTouchedStrokes(latestStrokes.current, from, to, viewport);
    publish(remaining);
    return remaining.length === 0;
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
      const source = stroke.source ?? { frame: from, points: stroke.points };
      const points = reprojectStroke(source.points, source.frame, to);
      return { ...buildStroke(stroke, points), source };
    }));
  }

  const marks: readonly RenderMark[] = strokes;
  return { marks, draw, erase, clear, resize };
}
