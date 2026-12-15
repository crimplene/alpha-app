import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { eraseTouchedStrokes, getCanvasFrame, reprojectStrokes, type CanvasSize } from './tracerGeometry';
import { type Point, type TracerGestureAction } from './tracerGestures';

type Stroke = {
  id: number;
  color: string;
  width: number;
  points: Point[];
};

type Mark = Extract<TracerGestureAction, { type: 'mark' }>;
type CanvasFrame = ReturnType<typeof getCanvasFrame>;

const EMPTY_STROKES: Stroke[] = [];
const DRAW_POINT_SPACING = 3;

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
      publish([...current, { id: nextStrokeId.current++, color, width, points }]);
      return;
    }

    const active = current[current.length - 1];
    if (!active || (from.x === to.x && from.y === to.y)) return;
    publish([
      ...current.slice(0, -1),
      { ...active, points: [...active.points, ...interpolatePoints(from, to)] },
    ]);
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
    if (latestStrokes.current.length === 0) return;
    publish(reprojectStrokes(latestStrokes.current, from, to));
  }

  const marks = useMemo(() => strokes.map(({ id, color, width, points }) => {
    if (points.length === 1) return { type: 'dot', id, color, width, point: points[0] } as const;
    const path = points.map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ');
    return { type: 'path', id, color, width, path } as const;
  }), [strokes]);

  return { marks, draw, erase, clear, resize };
}
