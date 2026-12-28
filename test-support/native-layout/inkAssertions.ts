import type { RenderMark } from '../../useTracerInk';
import type { CanvasFrame } from '../../tracerGeometry';
import type { LayoutCapture, Rect } from './assertions';

export type NativeDrawing = { attemptId: number; frame: CanvasFrame; guideVisible: boolean; marks: readonly RenderMark[] };
const validFrame = (drawing: NativeDrawing | undefined) => drawing && Number.isFinite(drawing.frame.scale) && drawing.frame.scale > 0
  && Number.isFinite(drawing.frame.center.x) && Number.isFinite(drawing.frame.center.y);

// Read the exact M/L strings supplied to the SVG renderer, not cached source points.
function points(mark: RenderMark) {
  if (mark.type === 'dot') return [mark.point];
  const sections = [...mark.finished, mark.active];
  if (sections.some(({ path }) => !/^(?:[ML] -?\d+(?:\.\d+)?(?:e[+-]?\d+)? -?\d+(?:\.\d+)?(?:e[+-]?\d+)?\s*)+$/i.test(path))) return [];
  return sections.flatMap(({ path }) => {
    const numbers = path.match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi)!.map(Number);
    if (!numbers.every(Number.isFinite)) return [];
    return Array.from({ length: numbers.length / 2 }, (_, i) => ({ x: numbers[i * 2], y: numbers[i * 2 + 1] }));
  });
}
export function checkInkCheckpoint(value: LayoutCapture): string[] {
  const ink = value.drawing;
  if (value.mode !== 'quiz' || value.revealed || !value.quizPromptId || !validFrame(ink) || !ink) return ['drawing: missing Quiz/ink measurement'];
  const signatures = ink.marks.map((mark) => JSON.stringify(points(mark)));
  if (ink.marks.length < 2 || new Set(ink.marks.map((mark) => mark.id)).size !== ink.marks.length || new Set(signatures).size < 2 || ink.marks.some((mark) => points(mark).length < 2)) return ['drawing: draw two distinguishable strokes before saving'];
  return [];
}
export function checkInkPreservation(before: LayoutCapture, after: LayoutCapture, subset = false): string[] {
  const errors: string[] = [];
  const a = before.drawing; const b = after.drawing;
  if (!validFrame(a) || !validFrame(b) || !a || !b) return ['drawing: missing valid ink frame'];
  if (before.quizPromptId !== after.quizPromptId || !after.quizPromptId || a.attemptId !== b.attemptId) errors.push('drawing: Quiz prompt or attempt changed');
  if (after.mode !== 'quiz' || !after.revealed || !b.guideVisible) errors.push('drawing: revealed Quiz state was not retained');
  if (!subset && JSON.stringify(a.marks.map((m) => m.id)) !== JSON.stringify(b.marks.map((m) => m.id))) errors.push('drawing: stroke identities changed');
  for (const mark of a.marks) {
    const current = b.marks.find(({ id }) => id === mark.id);
    if (!current) { if (!subset) errors.push(`drawing: missing stroke ${mark.id}`); continue; }
    const from = points(mark); const to = points(current);
    const tolerance = Math.max(1 / a.frame.scale, 1 / b.frame.scale) + 1e-8; // 1 native dp, normalized to guide scale.
    if (mark.color !== current.color || mark.width !== current.width || !from.length || from.length !== to.length
      || from.some((p, i) => Math.abs((p.x - a.frame.center.x) / a.frame.scale - (to[i].x - b.frame.center.x) / b.frame.scale) > tolerance
        || Math.abs((p.y - a.frame.center.y) / a.frame.scale - (to[i].y - b.frame.center.y) / b.frame.scale) > tolerance)) errors.push(`drawing: stroke ${mark.id} lost guide alignment`);
  }
  const canvas = after.targets.canvas?.rect;
  const guide = after.targets['canvas-guide']?.rect;
  const inkViewport = after.targets['canvas-ink']?.rect;
  const bounds = b.frame.vectorBounds;
  const matches = (actual: Rect | undefined, expected: Rect) => actual && Object.keys(expected).every((key) => Math.abs(actual[key as keyof Rect] - expected[key as keyof Rect]) <= 1);
  if (!inkViewport || !bounds || !matches(guide, { x: inkViewport.x + (bounds?.left ?? 0), y: inkViewport.y + (bounds?.top ?? 0), width: bounds?.width ?? 0, height: bounds?.height ?? 0 })) errors.push('drawing: native guide bounds do not match ink frame');
  if (!canvas || !matches(after.targets['canvas-ink']?.rect, { x: canvas.x + 1, y: canvas.y + 1, width: canvas.width - 2, height: canvas.height - 2 })) errors.push('drawing: native ink viewport does not match canvas');
  return errors;
}
export function checkInkEdit(before: LayoutCapture, after: LayoutCapture, action: 'erase' | 'continue' | 'clear'): string[] {
  const a = before.drawing; const b = after.drawing;
  if (!a || !b) return ['drawing: missing edit measurement'];
  const errors = checkInkPreservation(before, after, true);
  if (action === 'erase' && (b.marks.length !== a.marks.length - 1 || !b.marks.every((mark) => a.marks.some(({ id }) => id === mark.id)))) errors.push('drawing: eraser must remove exactly one stroke');
  if (action === 'continue' && (b.marks.length !== a.marks.length + 1 || !a.marks.every((mark) => b.marks.some(({ id }) => id === mark.id)))) errors.push('drawing: continued input must add one stroke');
  if (action === 'clear' && b.marks.length !== 0) errors.push('drawing: Clear left ink behind');
  return errors;
}
