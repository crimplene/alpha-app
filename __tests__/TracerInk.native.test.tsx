import { act, renderHook } from '@testing-library/react-native';
import { expect, it } from '@jest/globals';
import { getCharacterTemplate } from '../characterCatalog';
import { getCanvasFrame, reprojectStroke } from '../tracerGeometry';
import { useTracerInk } from '../useTracerInk';

it('preserves the proportions of a Quiz stroke near the canvas edge through rotation', async () => {
  const { result } = await renderHook(() => useTracerInk(0));
  const artwork = getCharacterTemplate('alphabet:ā')?.artwork ?? null;
  const portrait = getCanvasFrame({ width: 342, height: 356 }, artwork);
  const landscape = getCanvasFrame({ width: 466, height: 220 }, artwork);
  await act(() => result.current.draw({
    type: 'mark',
    from: { x: 286, y: 55 },
    to: { x: 342, y: 52 },
    startsStroke: true,
  }, '#123456', 7));

  function renderedStroke() {
    const [stroke] = result.current.marks;
    if (stroke.type !== 'path') throw new Error('Expected a stroke path');
    const { path } = stroke.active;
    const coordinates = path.split(' ');
    const [startX, startY] = coordinates.slice(1, 3).map(Number);
    const [endX, endY] = coordinates.slice(-2).map(Number);
    return { path, dx: endX - startX, dy: endY - startY, endX };
  }

  const before = renderedStroke();
  await act(() => result.current.resize(portrait, landscape));
  const after = renderedStroke();
  const scale = landscape.scale / portrait.scale;
  expect(after.dx).toBeCloseTo(before.dx * scale);
  expect(after.dy).toBeCloseTo(before.dy * scale);
  expect(after.endX).toBeLessThanOrEqual(466);
  await act(() => result.current.resize(landscape, portrait));
  expect(renderedStroke().path).toBe(before.path);
});

it('fits a stroke that spans the Quiz canvas with the same scale on both axes', () => {
  const artwork = getCharacterTemplate('alphabet:ā')?.artwork ?? null;
  const landscape = getCanvasFrame({ width: 466, height: 220 }, artwork);
  const portrait = getCanvasFrame({ width: 342, height: 356 }, artwork);
  const points = [{ x: 0, y: 30 }, { x: 466, y: 190 }];
  const [start, end] = reprojectStroke(points, landscape, portrait);

  expect(start.x).toBeGreaterThan(0);
  expect(end.x).toBeLessThan(342);
  expect((end.x - start.x) / 466).toBeCloseTo((end.y - start.y) / 160);
});

it('reuses completed path data during drawing and refreshes it when the canvas resizes', async () => {
  const { result } = await renderHook(() => useTracerInk(0));
  const draw = (from: { x: number; y: number }, to: { x: number; y: number }, startsStroke = true) =>
    act(() => result.current.draw({ type: 'mark', from, to, startsStroke }, '#123456', 3));

  await draw({ x: 30, y: 40 }, { x: 60, y: 40 });
  const completed = result.current.marks[0];
  expect(completed.type).toBe('path');

  await draw({ x: 110, y: 135 }, { x: 110, y: 135 });
  expect(result.current.marks[0]).toBe(completed);
  expect(result.current.marks[1].type).toBe('dot');
  await draw({ x: 110, y: 135 }, { x: 130, y: 155 }, false);
  expect(result.current.marks[0]).toBe(completed);
  expect(result.current.marks[1].type).toBe('path');

  const portrait = { width: 300, height: 500 };
  const landscape = { width: 500, height: 300 };
  await act(() => result.current.resize(getCanvasFrame(portrait, null), getCanvasFrame(landscape, null)));
  const [resized, otherMark] = result.current.marks;
  expect(resized).not.toBe(completed);
  if (resized.type !== 'path' || completed.type !== 'path') throw new Error('Expected stroke paths');
  expect(resized.active.path).not.toBe(completed.active.path);
  const [, x, y] = resized.active.path.split(' ');

  await act(() => {
    const start = { x: Number(x), y: Number(y) };
    result.current.erase(start, start, landscape);
  });
  expect(result.current.marks).toEqual([otherMark]);
  expect(result.current.marks[0]).toBe(otherMark);

  await act(() => { result.current.clear(); });
  expect(result.current.marks).toHaveLength(0);
});

it('bounds the SVG path rebuilt by one more touch move in a long stroke', async () => {
  const { result } = await renderHook(() => useTracerInk(0));
  const draw = (index: number) => result.current.draw({
    type: 'mark',
    from: { x: 10 + index * 3, y: 30 },
    to: { x: 13 + index * 3, y: 30 },
    startsStroke: index === 0,
  }, '#123456', 3);

  await act(() => {
    for (let index = 0; index < 200; index++) draw(index);
  });
  const [before] = result.current.marks;
  if (before.type !== 'path') throw new Error('Expected stroke path');
  await act(() => draw(200));
  const [stroke] = result.current.marks;
  if (stroke.type !== 'path') throw new Error('Expected stroke path');
  expect(stroke.finished.length).toBeGreaterThan(0);
  expect(stroke.finished).toBe(before.finished);
  expect(stroke.active.path.split(' ').length / 3).toBeLessThanOrEqual(64);
  const sections = [...stroke.finished, stroke.active];
  sections.slice(1).forEach((section, index) => {
    expect(section.points[0]).toEqual(sections[index].points.at(-1));
  });

  const landscape = { width: 650, height: 220 };
  const portrait = { width: 220, height: 650 };
  await act(() => result.current.resize(getCanvasFrame(landscape, null), getCanvasFrame(portrait, null)));
  await act(() => result.current.resize(getCanvasFrame(portrait, null), getCanvasFrame(landscape, null)));
  expect(result.current.marks[0]).toMatchObject(stroke);
  await act(() => result.current.erase({ x: 200, y: 30 }, { x: 200, y: 30 }, landscape));
  expect(result.current.marks).toHaveLength(0);
});
