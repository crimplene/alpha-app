import { expect, it } from '@jest/globals';
import { CHARACTER_SOURCES } from '../characterCatalog';
import { getCanvasFrame } from '../tracerGeometry';
import { strokePathPoints } from '../test-support/strokePathPoints';
import { viramaCueFitsOutline } from '../test-support/viramaCueAlignment';

const templates = Object.values(CHARACTER_SOURCES).flatMap(({ groups }) =>
  groups.flatMap(({ characters }) => characters));

it.each(templates)('fits the complete outline for $id on phone and tablet canvases', ({ artwork, id }) => {
  expect(artwork.kind).toBe('vector');
  if (artwork.kind !== 'vector') throw new Error(id);
  const { path, aspectRatio } = artwork.outline;
  expect(path).toMatch(/^[MLQCZ\d., -]+$/);
  const coordinates = (path.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  const xs = coordinates.filter((_, index) => index % 2 === 0);
  const ys = coordinates.filter((_, index) => index % 2 === 1);
  expect(Math.min(...xs)).toBeGreaterThanOrEqual(0);
  // Outline coordinates and aspect ratios are rounded at different precisions.
  expect(Math.max(...xs)).toBeLessThanOrEqual(aspectRatio * 100 + 0.001);
  expect(Math.min(...ys)).toBeGreaterThanOrEqual(0);
  expect(Math.max(...ys)).toBeLessThanOrEqual(100);
  for (const canvas of [{ width: 280, height: 440 }, { width: 480, height: 220 }, { width: 768, height: 900 }, { width: 1100, height: 480 }]) {
    const bounds = getCanvasFrame(canvas, artwork).vectorBounds!;
    expect(bounds.left).toBeGreaterThan(0);
    expect(bounds.top).toBeGreaterThan(0);
    expect(bounds.left + bounds.width).toBeLessThan(canvas.width);
    expect(bounds.top + bounds.height).toBeLessThan(canvas.height);
    expect(bounds.left + bounds.width / 2).toBeCloseTo(canvas.width / 2);
    expect(bounds.top + bounds.height / 2).toBeCloseTo(canvas.height / 2);
    expect(bounds.width / bounds.height).toBeCloseTo(aspectRatio);
  }
  if (id.startsWith('virama:')) {
    const bottoms = (path.match(/M[^M]+/g) ?? []).map(contour =>
      Math.max(...strokePathPoints(contour).map(({ y }) => y)));
    expect(bottoms.pop()).toBeGreaterThan(Math.max(...bottoms));
  }
});

it.each(templates.filter(template => template.strokeOrder))(
  'keeps all authored cues and badges aligned for $id',
  ({ artwork, strokeOrder, id }) => {
    if (artwork.kind !== 'vector' || !strokeOrder) throw new Error(id);
    const radius = 4.5;
    const dots = strokeOrder.map(({ path }) => strokePathPoints(path)[0]);
    const geometry = strokeOrder.flatMap(({ path, arrow }) => [
      { points: strokePathPoints(path), strokeWidth: 1.6 },
      { points: strokePathPoints(arrow), strokeWidth: 2 },
    ]);
    for (const [index, { path, label }] of strokeOrder.entries()) {
      expect(label.x - radius).toBeGreaterThanOrEqual(0);
      expect(label.x + radius).toBeLessThanOrEqual(artwork.outline.aspectRatio * 100);
      expect(label.y - radius).toBeGreaterThanOrEqual(0);
      expect(label.y + radius).toBeLessThanOrEqual(100);
      expect(Math.hypot(label.x - dots[index].x, label.y - dots[index].y)).toBeLessThanOrEqual(22);
      expect(path).toMatch(/^M/);
      for (const { label: other } of strokeOrder.slice(index + 1)) {
        expect(Math.hypot(label.x - other.x, label.y - other.y) - radius * 2).toBeGreaterThanOrEqual(4);
      }
      for (const dot of dots) {
        expect(Math.hypot(label.x - dot.x, label.y - dot.y)).toBeGreaterThanOrEqual(radius + 2.2 + 0.88 / 2);
      }
      for (const { points, strokeWidth } of geometry) {
        expect(Math.min(...points.map(({ x, y }) => Math.hypot(label.x - x, label.y - y))))
          .toBeGreaterThanOrEqual(radius + strokeWidth / 2 + 0.5);
      }
    }
    if (id.startsWith('virama:')) {
      expect(viramaCueFitsOutline(artwork.outline.path, strokeOrder.at(-1)!.path)).toBe(true);
    }
  },
);
