import { act, renderHook } from '@testing-library/react-native';
import { expect, it } from '@jest/globals';
import { getCanvasFrame } from '../tracerGeometry';
import { useTracerInk } from '../useTracerInk';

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
  expect(resized.path).not.toBe(completed.path);
  const [, x, y] = resized.path.split(' ');

  await act(() => {
    const start = { x: Number(x), y: Number(y) };
    result.current.erase(start, start, landscape);
  });
  expect(result.current.marks).toEqual([otherMark]);
  expect(result.current.marks[0]).toBe(otherMark);

  await act(() => { result.current.clear(); });
  expect(result.current.marks).toHaveLength(0);
});
