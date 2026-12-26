import { describe, expect, it } from '@jest/globals';
import { getThemeColors, getThemeInkColor, getThemeStyles } from '../themeStyles';

const luminance = (hex: string) => [1, 3, 5].reduce((sum, offset, index) => {
  const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
  return sum + [0.2126, 0.7152, 0.0722][index]
    * (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
}, 0);
const contrast = (a: string, b: string) => {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
};

describe('semantic interface text roles', () => {
  it.each([false, true])('resolves readable copy on normal, selected and pressed surfaces (dark: %s)', (dark) => {
    const colours = getThemeColors(dark);
    // Explicit roles must win even when the original style uses an unrelated colour.
    const styles = getThemeStyles({ copy: { color: '#FF00FF', fontSize: 12 } }, dark, { copy: 'secondaryText' });
    for (const surface of [colours.page, colours.surface, colours.control, colours.selected, colours.pressed]) {
      expect(contrast(styles.copy.color, surface)).toBeGreaterThanOrEqual(4.5);
    }
    expect(styles.copy.fontSize).toBe(12);
  });

  it('keeps instructional artwork and saved ink identities independent of text roles', () => {
    const styles = { guide: { color: '#718477', opacity: 0.38 } };
    expect(getThemeStyles(styles, false).guide).toEqual(styles.guide);
    expect(getThemeStyles(styles, true).guide).toEqual({ color: '#A1BFA7', opacity: 0.38 });
    expect(getThemeInkColor('#4577A8', false)).toBe('#4577A8');
    expect(getThemeInkColor('#C18A35', true)).toBe('#F0BD65');
    expect(styles.guide).toEqual({ color: '#718477', opacity: 0.38 });
  });
});


describe('Gold drawing-ink contrast', () => {
  it('clears the unrounded graphic baseline on the light canvas and composited outline', () => {
    const canvas = getThemeColors(false).surface;
    const gold = getThemeInkColor('#C18A35', false);
    expect(contrast(gold, canvas)).toBeGreaterThanOrEqual(3);
    // Match the actual light guide's 38% opacity without rounding its RGB composite.
    const guideChannels = [1, 3, 5].map((offset) =>
      parseInt('#718477'.slice(offset, offset + 2), 16) * 0.38
      + parseInt(canvas.slice(offset, offset + 2), 16) * 0.62);
    const guideLuminance = guideChannels.reduce((sum, channel, index) => {
      const value = channel / 255;
      return sum + [0.2126, 0.7152, 0.0722][index]
        * (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    }, 0);
    const [dark, light] = [luminance(gold), guideLuminance].sort((a, b) => a - b);
    expect((light + 0.05) / (dark + 0.05)).toBeGreaterThanOrEqual(3);
    expect(getThemeInkColor('#C18A35', true)).toBe('#F0BD65');
    expect(getThemeInkColor('#123456', false)).toBe('#123456');
  });
});
