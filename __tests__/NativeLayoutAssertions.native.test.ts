import { describe, expect, it } from '@jest/globals';
import fixedCaptures from '../docs/reviews/evidence/issue-127/iphone-captures.json';
import initialCaptures from '../docs/reviews/evidence/issue-127/initial-iphone-captures.json';
import { checkNativeLayout, type LayoutCapture, type Rect } from '../test-support/native-layout/assertions';

// These are detector unit tests, deliberately not represented as native device evidence.
const rect = (x: number, y: number, width = 80, height = 48): Rect => ({ x, y, width, height });
function capture(): LayoutCapture {
  const value: LayoutCapture = {
    platform: 'ios', viewport: { width: 390, height: 844, fontScale: 1 }, safeArea: rect(0, 50, 390, 760),
    mode: 'quiz', revealed: false, content: { selectedContent: 'character', strokeOrderAvailable: true },
    targets: Object.fromEntries(Object.entries({
      'activity-practice': rect(20, 70), 'activity-quiz': rect(110, 70), 'activity-flashcards': rect(200, 70),
      'quiz-prompt': rect(20, 150, 45, 48), 'quiz-answer': rect(80, 150, 50, 48),
      'quiz-actions': rect(20, 215, 300, 48), 'quiz-previous': rect(20, 215), 'quiz-reveal': rect(120, 215), 'quiz-next': rect(220, 215),
      canvas: rect(20, 300, 300, 300), 'tool-pen': rect(20, 650), 'tool-eraser': rect(120, 650), 'tool-clear': rect(220, 650),
    }).map(([id, bounds]) => [id, { rect: bounds }])),
  };
  for (const [id, parent] of Object.entries({
    'activity-practice-text': 'activity-practice', 'activity-quiz-text': 'activity-quiz', 'activity-flashcards-text': 'activity-flashcards',
    'pen-text': 'tool-pen', 'eraser-text': 'tool-eraser', 'clear-text': 'tool-clear',
    'quiz-previous-text': 'quiz-previous', 'quiz-reveal-text': 'quiz-reveal', 'quiz-next-text': 'quiz-next',
  })) value.targets[id] = { rect: { ...value.targets[parent].rect }, parent, lines: [rect(0, 0)] };
  value.targets['quiz-prompt'].lines = [rect(0, 0, 45, 48)];
  value.targets['quiz-hint'] = { rect: rect(140, 150), lines: [rect(0, 0)] };
  return value;
}
function reveal(value: LayoutCapture): LayoutCapture {
  value.revealed = true;
  value.targets['quiz-retry-text'] = { ...value.targets['quiz-reveal-text'] };
  return value;
}
// Legacy recordings predate explicit applicability. Annotate known scenarios without
// inventing native measurements or deriving expectations from their registrations.
function recordedCapture(index: number): LayoutCapture {
  const value = JSON.parse(JSON.stringify(fixedCaptures[index].capture)) as LayoutCapture;
  value.content = { selectedContent: index === 0 ? 'none' : value.mode === 'practice' ? 'word' : 'character', strokeOrderAvailable: false };
  return value;
}
describe('native layout regression detector', () => {
  it('accepts a contained workspace and an unchanged Reveal', () => {
    const before = capture();
    expect(checkNativeLayout(before)).toEqual([]);
    expect(checkNativeLayout(reveal(capture()), before)).toEqual([]);
  });
  it('rejects the historical Reveal push-down even though every component exists', () => {
    const before = capture(); const after = reveal(capture());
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
    const before = capture(); const after = reveal(capture()); after.viewport.width = 844;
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

it('replays complete native recordings and rejects historical captures missing later instrumentation', () => {
  const snapshots = fixedCaptures.map((row, index) => ({ ...row, capture: recordedCapture(index) }));
  const complete = snapshots.slice(5).filter((row) => !row.errors.length);
  expect(complete.some(({ capture: value }) => value.viewport.width > value.viewport.height && value.viewport.fontScale > 1)).toBe(true);
  expect(complete.some(({ capture: value }) => value.viewport.width < value.viewport.height && value.viewport.fontScale > 1)).toBe(true);
  for (const { capture: value } of complete) expect(checkNativeLayout(value)).toEqual([]);
  expect(checkNativeLayout(recordedCapture(2))).toContain('Missing native target: quiz-previous-text');
  const after = snapshots.find((row) => row.revealCompared)!;
  const before = snapshots.slice(0, snapshots.indexOf(after)).reverse().find((row) => row.checkpointSaved)!;
  expect(checkNativeLayout(after.capture, before.capture)).toEqual([]);
});

it('rejects lost text registrations from the recorded Word Practice capture (#153)', () => {
  const value = recordedCapture(fixedCaptures.length - 1);
  for (const id of Object.keys(value.targets)) if (id.endsWith('-text') || id === 'selected-name') delete value.targets[id];
  expect(checkNativeLayout(value)).toEqual(expect.arrayContaining([
    'Missing native target: activity-practice-text', 'Missing native target: pen-text',
    'Missing native target: choose-template-text', 'Missing native target: selected-name',
  ]));
});

it('rejects a missing line measurement property on a required recorded label (#153)', () => {
  const value = recordedCapture(fixedCaptures.length - 1);
  delete value.targets['selected-name'].lines;
  expect(checkNativeLayout(value)).toContain('selected-name: native text has no measured lines');
});

function practiceCapture(selectedContent: LayoutCapture['content']['selectedContent'], strokeOrderAvailable: boolean): LayoutCapture {
  const value = capture(); value.mode = 'practice';
  value.content = { selectedContent, strokeOrderAvailable };
  for (const id of Object.keys(value.targets)) if (id.startsWith('quiz-')) delete value.targets[id];
  value.targets['selected-content'] = { rect: rect(20, 140, 300, 60) };
  value.targets['choose-template'] = { rect: rect(220, 150), parent: 'selected-content' };
  value.targets['choose-template-text'] = { rect: rect(220, 150), parent: 'choose-template', lines: [rect(0, 0)] };
  if (selectedContent !== 'none') value.targets['selected-name'] = { rect: rect(20, 150), parent: 'selected-content', lines: [rect(0, 0)] };
  if (selectedContent === 'character' && strokeOrderAvailable) {
    value.targets['stroke-control'] = { rect: rect(20, 215, 300, 48) };
    value.targets['stroke-control-text'] = { rect: rect(20, 215), parent: 'stroke-control', lines: [rect(0, 0)] };
  }
  return value;
}

it.each([
  ['none', false], ['character', false], ['character', true], ['word', false], ['word', true],
] as const)('requires only applicable Practice targets for %s / stroke availability %s', (selected, available) => {
  const value = practiceCapture(selected, available);
  expect(checkNativeLayout(value)).toEqual([]);
  if (selected !== 'none') {
    delete value.targets['selected-name'];
    expect(checkNativeLayout(value)).toContain('Missing native target: selected-name');
  }
  if (selected === 'character' && available) {
    delete value.targets['stroke-control'];
    delete value.targets['stroke-control-text'];
    expect(checkNativeLayout(value)).toEqual(expect.arrayContaining([
      'Missing native target: stroke-control', 'Missing native target: stroke-control-text',
    ]));
  }
});

it('rejects missing eligible Stroke order targets when replaying recorded Practice bounds', () => {
  const value = recordedCapture(fixedCaptures.length - 1);
  // Controlled applicability mutation; these remain recorded Word bounds, not a new native run.
  value.content = { selectedContent: 'character', strokeOrderAvailable: true };
  expect(checkNativeLayout(value)).toEqual([
    'Missing native target: stroke-control', 'Missing native target: stroke-control-text',
  ]);
});

it.each([false, true])('requires every applicable Quiz label and line measurement (revealed=%s)', (revealed) => {
  const baseline = revealed ? reveal(capture()) : capture();
  const labels = ['quiz-prompt', 'quiz-hint', 'quiz-previous-text', 'quiz-reveal-text', 'quiz-next-text', ...(revealed ? ['quiz-retry-text'] : [])];
  expect(checkNativeLayout(baseline)).toEqual([]);
  for (const id of labels) {
    const value = structuredClone(baseline);
    delete value.targets[id];
    expect(checkNativeLayout(value)).toContain(`Missing native target: ${id}`);
    value.targets[id] = { ...baseline.targets[id], lines: undefined };
    expect(checkNativeLayout(value)).toContain(`${id}: native text has no measured lines`);
  }
  expect(baseline.targets['quiz-answer'].lines).toBeUndefined(); // Vector slot, including hidden answer.
});

it('checks Flashcards activity labels without requiring writing controls, selected content or Stroke order', () => {
  const value = capture(); value.mode = 'flashcards';
  for (const id of Object.keys(value.targets)) if (!id.startsWith('activity-')) delete value.targets[id];
  expect(checkNativeLayout(value)).toEqual([]);
  delete value.targets['activity-quiz-text'];
  expect(checkNativeLayout(value)).toContain('Missing native target: activity-quiz-text');
});

it('fails closed when capture applicability is absent rather than inferring it from registrations', () => {
  const value = recordedCapture(fixedCaptures.length - 1);
  Reflect.deleteProperty(value, 'content');
  expect(checkNativeLayout(value)).toContain('Missing workspace content applicability');
});
