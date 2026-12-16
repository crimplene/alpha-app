export type Point = { x: number; y: number };

type PagePoint = { pageX: number; pageY: number };
type TouchIdentifier = number | string;
type TouchSample = PagePoint & { identifier: TouchIdentifier };
type Sample = TouchSample & {
  locationX: number;
  locationY: number;
  touches: readonly TouchSample[];
};
type Bounds = { width: number; height: number };

export type TracerGestureAction =
  | { type: 'mark'; from: Point; to: Point; startsStroke: boolean }
  | { type: 'swipe'; direction: 1 | -1 };

const DRAW_DISTANCE = 6;
const SWIPE_DISTANCE = 72;

const isPoint = ({ x, y }: Point) => Number.isFinite(x) && Number.isFinite(y);
const pagePoint = ({ pageX, pageY }: PagePoint): Point => ({ x: pageX, y: pageY });

function touchCenter(touches: readonly TouchSample[]): Point | null {
  if (touches.length !== 2) return null;
  const [first, second] = touches;
  const center = { x: (first.pageX + second.pageX) / 2, y: (first.pageY + second.pageY) / 2 };
  return isPoint(center) ? center : null;
}

function hasTouch(touches: readonly TouchSample[], identifier: TouchIdentifier) {
  return touches.some((touch) => touch.identifier === identifier);
}

function contains(point: Point, { width, height }: Bounds) {
  return point.x >= 0 && point.y >= 0 &&
    (width === 0 || point.x <= width) && (height === 0 || point.y <= height);
}

// Clip the exit segment along its direction so it reaches the actual crossing point.
function clipExit(from: Point, to: Point, bounds: Bounds): Point {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const xLimit = to.x < 0 ? 0 : bounds.width;
  const yLimit = to.y < 0 ? 0 : bounds.height;
  const xRatio = to.x < 0 || (bounds.width > 0 && to.x > bounds.width)
    ? (xLimit - from.x) / dx : 1;
  const yRatio = to.y < 0 || (bounds.height > 0 && to.y > bounds.height)
    ? (yLimit - from.y) / dy : 1;
  const ratio = Math.min(xRatio, yRatio);
  return { x: from.x + dx * ratio, y: from.y + dy * ratio };
}

export function createTracerGestures() {
  type Gesture =
    | { phase: 'pending' | 'drawing'; last: Point | null; origin: Point | null; identifier: TouchIdentifier }
    | { phase: 'swiping'; start: Point; identifiers: TouchIdentifier[] };

  let gesture: Gesture | null = null;

  return {
    grant(sample: Sample, bounds: Bounds) {
      const local = { x: sample.locationX, y: sample.locationY };
      const page = pagePoint(sample);
      gesture = isPoint(local) && contains(local, bounds) ? {
        phase: 'pending',
        last: local,
        origin: isPoint(page) ? { x: page.x - local.x, y: page.y - local.y } : null,
        identifier: sample.identifier,
      } : null;
    },

    start(touches: readonly TouchSample[], canSwipe: boolean) {
      if (gesture?.phase === 'swiping') {
        // A third contact cannot join an in-progress swipe.
        if (touches.length > gesture.identifiers.length) gesture = null;
        return;
      }
      if (gesture?.phase !== 'pending' || !canSwipe || touches.length < 2) return;

      const start = touchCenter(touches);
      gesture = start && hasTouch(touches, gesture.identifier)
        ? { phase: 'swiping', start, identifiers: touches.map((touch) => touch.identifier) }
        : null;
    },

    end(touches: readonly TouchSample[]) {
      // The last contact is handled by release or terminate. Only handle partial lifts here.
      if (!gesture || touches.length === 0) return;
      const ownsContacts = gesture.phase === 'swiping'
        ? gesture.identifiers.every((identifier) => hasTouch(touches, identifier))
        : hasTouch(touches, gesture.identifier);
      if (!ownsContacts) gesture = null;
    },

    move(sample: Sample, bounds: Bounds): TracerGestureAction | undefined {
      if (!gesture) return;
      if (gesture.phase === 'swiping') {
        const center = touchCenter(sample.touches);
        if (!center || !gesture.identifiers.every((identifier) => hasTouch(sample.touches, identifier))) {
          gesture = null;
          return;
        }
        const dx = center.x - gesture.start.x;
        const dy = center.y - gesture.start.y;
        if (Math.abs(dx) >= SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy) * 1.5) {
          gesture = null;
          return { type: 'swipe', direction: dx < 0 ? 1 : -1 };
        }
        return;
      }

      const { origin, identifier, last, phase } = gesture;
      const activeTouch = sample.identifier === identifier ? sample :
        sample.touches.find((touch) => touch.identifier === identifier);
      const point = origin && activeTouch
        ? { x: activeTouch.pageX - origin.x, y: activeTouch.pageY - origin.y }
        : { x: sample.locationX, y: sample.locationY };

      if (!activeTouch) {
        gesture = null;
        return;
      }

      if (!isPoint(point)) {
        gesture.phase = 'drawing';
        gesture.last = null;
        return;
      }

      const inside = contains(point, bounds);
      if (!last) {
        if (!inside) return;
        gesture.last = point;
        return { type: 'mark', from: point, to: point, startsStroke: true };
      }

      const end = inside ? point : clipExit(last, point, bounds);
      if (phase === 'pending' && inside && Math.hypot(end.x - last.x, end.y - last.y) < DRAW_DISTANCE) return;
      gesture.phase = 'drawing';
      gesture.last = inside ? point : null;
      return { type: 'mark', from: last, to: end, startsStroke: phase === 'pending' };
    },

    release(): TracerGestureAction | undefined {
      const point = gesture?.phase === 'pending' ? gesture.last : null;
      gesture = null;
      if (point) return { type: 'mark', from: point, to: point, startsStroke: true };
    },

    cancel() {
      gesture = null;
    },
  };
}
