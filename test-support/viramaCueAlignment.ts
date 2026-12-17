import { strokePathPoints } from './strokePathPoints';

// The positioned Virāma mark is the last closed subpath in each full outline.
export function viramaCueFitsOutline(outline: string, cue: string): boolean {
  const mark = outline.match(/M[^M]+/g)?.at(-1);
  if (!mark) return false;
  const boundary = strokePathPoints(mark);
  const points = strokePathPoints(cue);
  if (boundary.length < 3 || points.length < 2) return false;
  const left = Math.min(...boundary.map(({ x }) => x));
  const right = Math.max(...boundary.map(({ x }) => x));
  const top = Math.min(...boundary.map(({ y }) => y));
  const bottom = Math.max(...boundary.map(({ y }) => y));
  const width = right - left;
  const height = bottom - top;
  const start = points[0];
  const end = points[points.length - 1];
  // Cover the mark from its upper-left start to its lower-right tip.
  if (start.x > left + width / 4 || start.y > top + height / 2 ||
      end.x < right - width / 4 || end.y < bottom - height / 4) return false;
  return points.every(({ x, y }) => {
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
