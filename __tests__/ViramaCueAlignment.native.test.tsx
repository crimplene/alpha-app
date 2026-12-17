import { describe, expect, it } from '@jest/globals';
import { VIRAMA_GUIDES, VIRAMA_STROKE_ORDERS } from '../characterGuideArtwork';
import { viramaCueFitsOutline } from '../test-support/viramaCueAlignment';

describe('Virāma cue alignment', () => {
  it.each(['', 'M44 79', 'M44 79 L45 79', 'M44 79 Q55 77 61 81'])(
    'rejects an empty or truncated cue %s',
    (cue) => {
      expect(viramaCueFitsOutline(VIRAMA_GUIDES['क्'].path, cue)).toBe(false);
    },
  );

  it.each(['क्', 'ख्', 'ह्'] as const)('rejects displaced cues for %s', (letter) => {
    const outline = VIRAMA_GUIDES[letter].path;
    const cue = VIRAMA_STROKE_ORDERS[letter].at(-1)!.path;
    expect(viramaCueFitsOutline(outline, cue)).toBe(true);
    let coordinate = 0;
    const shifted = cue.replace(/[\d.]+/g, (value) =>
      String(Number(value) + (coordinate++ % 2 === 0 ? 15 : 0)));
    expect(viramaCueFitsOutline(outline, shifted)).toBe(false);
    const wrongEndpoint = cue.replace(/[\d.]+$/, '70');
    expect(viramaCueFitsOutline(outline, wrongEndpoint)).toBe(false);
  });

  it('rejects the former द् cue that extended beyond its mark', () => {
    expect(viramaCueFitsOutline(VIRAMA_GUIDES['द्'].path,
      'M32 79 Q43 77 49 81 Q55 84 62 94.5')).toBe(false);
    expect(viramaCueFitsOutline(VIRAMA_GUIDES['द्'].path,
      VIRAMA_STROKE_ORDERS['द्'].at(-1)!.path)).toBe(true);
  });
});
