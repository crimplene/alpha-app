import { describe, expect, it } from '@jest/globals';
import fixedCaptures from '../docs/reviews/evidence/issue-127/iphone-captures.json';
import initialCaptures from '../docs/reviews/evidence/issue-127/initial-iphone-captures.json';
import { checkNativeLayout, type LayoutCapture, type Rect } from '../test-support/native-layout/assertions';

// These are detector unit tests, deliberately not represented as native device evidence.
const rect = (x: number, y: number, width = 80, height = 48): Rect => ({ x, y, width, height });
function capture(): LayoutCapture {
  return {
    platform: 'ios', viewport: { width: 390, height: 844, fontScale: 1 }, safeArea: rect(0, 50, 390, 760),
    mode: 'quiz', revealed: false,
    targets: Object.fromEntries(Object.entries({
      'activity-practice': rect(20, 70), 'activity-quiz': rect(110, 70), 'activity-flashcards': rect(200, 70),
      'quiz-prompt': rect(20, 150, 45, 48), 'quiz-answer': rect(80, 150, 50, 48),
      'quiz-actions': rect(20, 215, 300, 48), 'quiz-previous': rect(20, 215), 'quiz-reveal': rect(120, 215), 'quiz-next': rect(220, 215),
      canvas: rect(20, 300, 300, 300), 'tool-pen': rect(20, 650), 'tool-eraser': rect(120, 650), 'tool-clear': rect(220, 650),
    }).map(([id, bounds]) => [id, { rect: bounds }])),
  };
}
describe('native layout regression detector', () => {
  it('accepts a contained workspace and an unchanged Reveal', () => {
    const before = capture();
    expect(checkNativeLayout(before)).toEqual([]);
    expect(checkNativeLayout({ ...before, revealed: true }, before)).toEqual([]);
  });
  it('rejects the historical Reveal push-down even though every component exists', () => {
    const before = capture(); const after = capture(); after.revealed = true;
    after.targets.canvas.rect.y += 35;
    expect(checkNativeLayout(after, before)).toContain('canvas: moved or resized after Reveal');
  });
  it('detects activity text clipped by a scroll viewport at enlarged text', () => {
    const value = capture(); value.viewport.fontScale = 2;
    value.targets.controls = { rect: rect(20, 50, 300, 45) };
    value.targets['activity-flashcards'].clip = 'controls';
    expect(checkNativeLayout(value)).toContain('activity-flashcards: clipped by controls');
  });
  it('detects internal line overflow, controls under the canvas and unsafe targets', () => {
    const value = capture();
    value.targets['quiz-prompt'].lines = [rect(0, 0, 90, 45)];
    value.targets['tool-pen'].rect = rect(20, 400);
    value.targets['tool-clear'].rect.y = 800;
    expect(checkNativeLayout(value)).toEqual(expect.arrayContaining([
      'quiz-prompt: text exceeds its rendered bounds', 'tool-pen: overlaps canvas', 'tool-clear: outside safe area',
    ]));
  });
  it('rejects a zero-size or missing canvas and undersized or overlapping controls', () => {
    const value = capture(); value.targets.canvas.rect.height = 0;
    value.targets['tool-pen'].rect.width = 20;
    value.targets['tool-clear'].rect = { ...value.targets['tool-eraser'].rect };
    expect(checkNativeLayout(value)).toEqual(expect.arrayContaining(['canvas: empty or invalid bounds', 'canvas: less than 120dp of writing space', 'tool-pen: target smaller than 44dp', 'tool-eraser: overlaps tool-clear']));
    delete value.targets.canvas;
    expect(checkNativeLayout(value)).toContain('Missing native target: canvas');
  });
  it('fails closed on stale rotation checkpoints and missing text measurements', () => {
    const before = capture(); const after = capture(); after.revealed = true; after.viewport.width = 844;
    after.targets['quiz-prompt'].lines = [];
    expect(checkNativeLayout(after, before)).toEqual(expect.arrayContaining([
      'Reveal checkpoint viewport/font scale changed; save a new checkpoint', 'quiz-prompt: native text has no measured lines',
    ]));
  });
});

// Captured with measureInWindow/onTextLayout on iPhone 16e, iOS 26.1, at font scale 1.
it('rejects the measured native Quiz prompt overflow from the unfixed workspace', () => {
  const hiddenQuiz = initialCaptures.find(({ capture: value }) => value.mode === 'quiz')!;
  expect(checkNativeLayout(hiddenQuiz.capture as unknown as LayoutCapture)).toEqual(expect.arrayContaining([
    'quiz-pair: clipped by quiz-copy', 'quiz-pair: overlaps quiz actions',
  ]));
});

it('replays actual fixed native bounds and the enlarged-text Reveal comparison', () => {
  const snapshots = fixedCaptures as unknown as { capture: LayoutCapture; errors: string[]; revealCompared?: boolean; checkpointSaved: boolean }[];
  const valid = snapshots.filter((row) => !row.errors.length);
  expect(valid.some(({ capture: value }) => value.viewport.width > value.viewport.height && value.viewport.fontScale > 1)).toBe(true);
  expect(valid.some(({ capture: value }) => value.viewport.width < value.viewport.height && value.viewport.fontScale > 1)).toBe(true);
  for (const { capture: value } of valid) expect(checkNativeLayout(value)).toEqual([]);
  const after = snapshots.find((row) => row.revealCompared)!;
  const before = snapshots.slice(0, snapshots.indexOf(after)).reverse().find((row) => row.checkpointSaved)!;
  expect(checkNativeLayout(after.capture, before.capture)).toEqual([]);
});
