// Sample the authored absolute SVG commands, including curve interiors.
export function strokePathPoints(path: string): { x: number; y: number }[] {
  const points: { x: number; y: number }[] = [];
  let current = { x: 0, y: 0 };
  for (const segment of path.matchAll(/([MLHVQC])([^MLHVQC]*)/g)) {
    const command = segment[1];
    const values = (segment[2].match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
    const pairs = [];
    for (let index = 0; index < values.length; index += 2) {
      pairs.push({ x: values[index], y: values[index + 1] });
    }
    if (command === 'H') pairs[0] = { x: values[0], y: current.y };
    if (command === 'V') pairs[0] = { x: current.x, y: values[0] };
    const controls = command === 'M' ? pairs : [current, ...pairs];
    for (let step = 0; step <= 100; step++) {
      const t = step / 100;
      let interpolated = controls;
      while (interpolated.length > 1) {
        interpolated = interpolated.slice(0, -1).map((point, index) => ({
          x: point.x * (1 - t) + interpolated[index + 1].x * t,
          y: point.y * (1 - t) + interpolated[index + 1].y * t,
        }));
      }
      points.push(interpolated[0]);
    }
    current = pairs[pairs.length - 1];
  }
  return points;
}
