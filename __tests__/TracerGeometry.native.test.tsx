import { expect, it } from '@jest/globals';
import { getCharacterTemplate } from '../characterCatalog';
import { getCanvasFrame, getInkWidth } from '../tracerGeometry';

it('scales pen width with the screen short side and caps tablet scaling', () => {
  expect(getInkWidth(7, { width: 390, height: 844 })).toBe(7);
  expect(getInkWidth(7, { width: 1024, height: 768 })).toBeCloseTo((7 * 768) / 390);
  expect(getInkWidth(7, { width: 768, height: 1024 })).toBeCloseTo((7 * 768) / 390);
  expect(getInkWidth(7, { width: 1366, height: 1024 })).toBe(17.5);
});

it('keeps practice templates within the canvas height on iPad layouts', () => {
  const canvasSizes = [
    { width: 900, height: 540 },
    { width: 1100, height: 480 },
  ];
  const guides = [
    getCharacterTemplate('samyuktakshara:kṣa')!,
    getCharacterTemplate('samyuktakshara:stra')!,
  ];

  for (const canvasSize of canvasSizes) {
    for (const { artwork } of guides) {
      const { vectorBounds } = getCanvasFrame(canvasSize, artwork);
      expect(vectorBounds?.height).toBeGreaterThan(0);
      expect(vectorBounds?.height).toBeLessThanOrEqual(canvasSize.height * 0.75);
    }
  }
});
