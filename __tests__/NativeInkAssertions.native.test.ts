import { expect, it } from '@jest/globals';
import recorded from '../docs/reviews/evidence/issue-153/android-user-verified-captures.json';
import { checkInkCheckpoint, checkInkEdit, checkInkPreservation, type NativeDrawing } from '../test-support/native-layout/inkAssertions';
import { reprojectStroke } from '../tracerGeometry';
import { checkNativeLayout, type LayoutCapture } from '../test-support/native-layout/assertions';

function pair() {
  const before = structuredClone(recorded.find((r) => r.capture.mode === 'quiz' && !r.capture.revealed)!.capture) as unknown as LayoutCapture;
  const after = structuredClone(recorded.find((r) => r.capture.mode === 'quiz' && r.capture.revealed)!.capture) as unknown as LayoutCapture;
  const drawing: NativeDrawing = { attemptId: 3, frame: { center: { x: 156, y: 156 }, scale: 200, vectorBounds: { left: 56, top: 56, width: 200, height: 200 }, fontSize: 0 }, guideVisible: false,
    marks: [
      { id: 1, type: 'path', color: '#123456', width: 4, finished: [], active: { path: 'M 100 100 L 140 100', points: [{ x: 100, y: 100 }, { x: 140, y: 100 }] } },
      { id: 2, type: 'path', color: '#123456', width: 4, finished: [], active: { path: 'M 190 140 L 190 180', points: [{ x: 190, y: 140 }, { x: 190, y: 180 }] } },
    ] };
  Object.assign(before, { drawing, quizPromptId: 'alphabet-a' });
  Object.assign(after, { drawing: { ...structuredClone(drawing), guideVisible: true }, quizPromptId: 'alphabet-a' });
  const canvas = after.targets.canvas.rect;
  after.targets['canvas-guide'] = { rect: { x: canvas.x + 57, y: canvas.y + 57, width: 200, height: 200 } };
  after.targets['canvas-ink'] = { rect: { x: canvas.x + 1, y: canvas.y + 1, width: canvas.width - 2, height: canvas.height - 2 } };
  return { before, after, drawing };
}
it('rejects native Reveal that drops non-empty learner ink (#154)', () => {
  const { before, after } = pair();
  Object.assign(after, { drawing: { ...pair().drawing, marks: [] } });
  expect(checkNativeLayout(after, before)).toContain('drawing: stroke identities changed');
});
it('rejects shifted rendered ink even when both stroke IDs remain (#154)', () => {
  const { before, after } = pair();
  const drawing = structuredClone(pair().drawing);
  if (drawing.marks[0].type !== 'path') throw new Error('Expected a path fixture');
  drawing.marks[0].active.path = 'M 130 100 L 170 100';
  Object.assign(after, { drawing });
  expect(checkNativeLayout(after, before)).toContain('drawing: stroke 1 lost guide alignment');
});


it('requires two distinguishable non-empty native strokes before saving an ink checkpoint', () => {
  const { before } = pair();
  expect(checkInkCheckpoint(before)).toEqual([]);
  before.drawing!.marks = [];
  expect(checkInkCheckpoint(before)).toContain('drawing: draw two distinguishable strokes before saving');
});
it('accepts retained ink on Reveal and rejects native guide viewport drift', () => {
  const { before, after } = pair();
  expect(checkNativeLayout(after, before)).toEqual([]);
  after.targets['canvas-guide'].rect.x += 10;
  expect(checkNativeLayout(after, before)).toContain('drawing: native guide bounds do not match ink frame');
});
it('compares all rendered points relative to the guide across rotation', () => {
  const { before, after } = pair();
  const from = before.drawing!.frame;
  const to = { ...from, center: { x: 100, y: 100 }, scale: 120, vectorBounds: { left: 40, top: 40, width: 120, height: 120 } };
  after.drawing!.frame = to;
  after.drawing!.marks = before.drawing!.marks.map((mark) => {
    if (mark.type !== 'path') return mark;
    const projected = reprojectStroke(mark.active.points, from, to);
    return { ...mark, active: { points: projected, path: projected.map((p, i) => `${i ? 'L' : 'M'} ${p.x} ${p.y}`).join(' ') } };
  });
  const canvas = after.targets.canvas.rect;
  after.targets['canvas-guide'].rect = { x: canvas.x + 41, y: canvas.y + 41, width: 120, height: 120 };
  expect(checkInkPreservation(before, after)).toEqual([]);
  after.drawing!.attemptId++;
  expect(checkInkPreservation(before, after)).toContain('drawing: Quiz prompt or attempt changed');
});
it('requires one erased stroke, a new continued stroke and a genuinely empty Clear', () => {
  const { before, after } = pair();
  expect(checkInkEdit(before, after, 'erase')).toContain('drawing: eraser must remove exactly one stroke');
  after.drawing!.marks = after.drawing!.marks.slice(1);
  expect(checkInkEdit(before, after, 'erase')).toEqual([]);
  const edited = structuredClone(after);
  after.drawing!.marks = [...after.drawing!.marks, { ...after.drawing!.marks[0], id: 3 }];
  expect(checkInkEdit(edited, after, 'continue')).toEqual([]);
  expect(checkInkEdit(before, after, 'clear')).toContain('drawing: Clear left ink behind');
  after.drawing!.marks = [];
  expect(checkInkEdit(before, after, 'clear')).toEqual([]);
});
it('detects a changed prompt, hidden answer and missing ink or SVG instrumentation', () => {
  const { before, after } = pair();
  after.quizPromptId = 'different'; after.revealed = false;
  delete after.targets['canvas-ink'];
  expect(checkInkPreservation(before, after)).toEqual(expect.arrayContaining([
    'drawing: Quiz prompt or attempt changed', 'drawing: revealed Quiz state was not retained', 'drawing: native ink viewport does not match canvas',
  ]));
  delete after.drawing;
  expect(checkInkPreservation(before, after)).toContain('drawing: missing valid ink frame');
});
