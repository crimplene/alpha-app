import { checkInkPreservation, type NativeDrawing } from './inkAssertions';
/** Bounds in native window coordinates, in logical points/dp (not screenshot pixels). */
export type Rect = { x: number; y: number; width: number; height: number };
export type Target = {
  rect: Rect;
  parent?: string;
  clip?: string;
  lines?: readonly Rect[];
};
/** Supplied by workspace state, never inferred from the measurement registry. */
export type WorkspaceContent = {
  selectedContent: 'none' | 'character' | 'word';
  strokeOrderAvailable: boolean;
};
export type LayoutCapture = {
  platform: string;
  viewport: { width: number; height: number; fontScale: number };
  safeArea: Rect;
  mode: 'practice' | 'quiz' | 'flashcards';
  revealed: boolean;
  content: WorkspaceContent;
  targets: Record<string, Target>;
  drawing?: NativeDrawing;
  quizPromptId?: string;
  /** Optional on historical recordings; supplied by current opt-in app state. */
  templateId?: string;
  theme?: 'light' | 'dark';
  capturedAt?: string;
};

const EPSILON = 1; // Native pixel rounding can differ by a fraction of a dp.
const valid = (r: Rect) => Object.values(r).every(Number.isFinite) && r.width > 0 && r.height > 0;
const contains = (outer: Rect, inner: Rect) => inner.x >= outer.x - EPSILON && inner.y >= outer.y - EPSILON
  && inner.x + inner.width <= outer.x + outer.width + EPSILON && inner.y + inner.height <= outer.y + outer.height + EPSILON;
const overlaps = (a: Rect, b: Rect) => Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > EPSILON
  && Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) > EPSILON;

export function checkNativeLayout(capture: LayoutCapture, beforeReveal?: LayoutCapture): string[] {
  const errors: string[] = [];
  const { targets, mode } = capture;
  const required = ['activity-practice', 'activity-quiz', 'activity-flashcards'];
  const requiredText = ['activity-practice-text', 'activity-quiz-text', 'activity-flashcards-text'];
  if (mode !== 'flashcards') {
    required.push('canvas', 'tool-pen', 'tool-eraser', 'tool-clear');
    requiredText.push('pen-text', 'eraser-text', 'clear-text');
  }
  if (!capture.content) errors.push('Missing workspace content applicability');
  if (mode === 'practice') {
    required.push('selected-content', 'choose-template');
    requiredText.push('choose-template-text');
    if (capture.content && capture.content.selectedContent !== 'none') requiredText.push('selected-name');
    if (capture.content?.selectedContent === 'character' && capture.content.strokeOrderAvailable) {
      required.push('stroke-control');
      requiredText.push('stroke-control-text');
    }
  }
  if (mode === 'quiz') {
    // The vector answer slot remains mounted while hidden; it is not native text.
    required.push('quiz-prompt', 'quiz-answer', 'quiz-actions', 'quiz-previous', 'quiz-reveal', 'quiz-next');
    requiredText.push('quiz-prompt', 'quiz-hint', 'quiz-previous-text', 'quiz-reveal-text', 'quiz-next-text');
    if (capture.revealed) requiredText.push('quiz-retry-text');
  }
  required.push(...requiredText);
  if (!valid(capture.safeArea)) errors.push('Missing or invalid native safe-area bounds');
  for (const id of required) if (!targets[id]) errors.push(`Missing native target: ${id}`);

  for (const [id, target] of Object.entries(targets)) {
    if (!valid(target.rect)) { errors.push(`${id}: empty or invalid bounds`); continue; }
    if (!contains(capture.safeArea, target.rect)) errors.push(`${id}: outside safe area`);
    for (const ancestor of [target.parent, target.clip]) {
      if (!ancestor) continue;
      const bounds = targets[ancestor]?.rect;
      if (!bounds) errors.push(`${id}: missing containing target ${ancestor}`);
      else if (!contains(bounds, target.rect)) errors.push(`${id}: clipped by ${ancestor}`);
    }
    if (requiredText.includes(id) || target.lines) {
      if (!target.lines?.length) errors.push(`${id}: native text has no measured lines`);
      const local = { x: 0, y: 0, width: target.rect.width, height: target.rect.height };
      for (const line of target.lines ?? []) if (!contains(local, line)) errors.push(`${id}: text exceeds its rendered bounds`);
    }
  }
  const controls = Object.keys(targets).filter((id) => /^(activity-(practice|quiz|flashcards)|tool-(pen|eraser|clear)|quiz-(previous|reveal|next)|choose-template|stroke-control)$/.test(id));
  controls.forEach((id, index) => {
    const rect = targets[id].rect;
    if (rect.width < 44 - EPSILON || rect.height < 44 - EPSILON) errors.push(`${id}: target smaller than 44dp`);
    for (const other of controls.slice(index + 1)) if (overlaps(rect, targets[other].rect)) errors.push(`${id}: overlaps ${other}`);
    if (targets.canvas && overlaps(rect, targets.canvas.rect)) errors.push(`${id}: overlaps canvas`);
  });
  if (targets.canvas && Math.min(targets.canvas.rect.width, targets.canvas.rect.height) < 120) errors.push('canvas: less than 120dp of writing space');
  if (targets['selected-name'] && targets.canvas && overlaps(targets['selected-name'].rect, targets.canvas.rect)) errors.push('selected-name: overlaps canvas');
  if (targets['quiz-pair'] && targets['quiz-actions'] && overlaps(targets['quiz-pair'].rect, targets['quiz-actions'].rect)) errors.push('quiz-pair: overlaps quiz actions');
  if (mode === 'quiz' && targets['quiz-prompt'] && targets['quiz-answer'] && overlaps(targets['quiz-prompt'].rect, targets['quiz-answer'].rect)) errors.push('quiz-prompt: overlaps answer');
  if (beforeReveal?.drawing?.marks.length) errors.push(...checkInkPreservation(beforeReveal, capture));
  if (beforeReveal) {
    if (beforeReveal.mode !== 'quiz' || beforeReveal.revealed || mode !== 'quiz' || !capture.revealed) errors.push('Reveal checkpoint must compare hidden and revealed Quiz states');
    if (JSON.stringify(beforeReveal.viewport) !== JSON.stringify(capture.viewport)) errors.push('Reveal checkpoint viewport/font scale changed; save a new checkpoint');
    for (const id of ['canvas', 'quiz-prompt', 'quiz-answer', 'quiz-actions', 'tool-pen', 'tool-eraser', 'tool-clear']) {
      const before = beforeReveal.targets[id]?.rect;
      const after = targets[id]?.rect;
      if (!before || !after) { errors.push(`${id}: missing Reveal checkpoint bounds`); continue; }
      if (Object.keys(before).some((key) => Math.abs(before[key as keyof Rect] - after[key as keyof Rect]) > EPSILON)) errors.push(`${id}: moved or resized after Reveal`);
    }
  }
  return [...new Set(errors)];
}
