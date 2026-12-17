import { strokePathPoints } from './strokePathPoints';

// The positioned Virāma mark is the last closed subpath in each full outline.
export function viramaCueFitsOutline(outline: string, cue: string): boolean {
  const mark = outline.match(/M[^M]+/g)?.at(-1);
  if (!mark) return false;
  const boundary = strokePathPoints(mark);
  return strokePathPoints(cue).every(({ x, y }) => {
    let inside = false;
    for (let i = 0, j = boundary.length - 1; i < boundary.length; j = i++) {
      const a = boundary[i];
      const b = boundary[j];
      if ((a.y > y) !== (b.y > y) &&
          x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) {
        inside = !inside;
      }
    }
    return inside;
  });
}
