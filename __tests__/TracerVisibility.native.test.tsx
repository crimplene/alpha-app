import { fireEvent, render, within } from '@testing-library/react-native';
import { describe, expect, it, jest } from '@jest/globals';
import * as mockReact from 'react';
import type { PropsWithChildren } from 'react';
import { StyleSheet } from 'react-native';
import { TracerCanvas } from '../TracerCanvas';
import { CHARACTER_SOURCES, getCharacterTemplate } from '../characterCatalog';
import { INK_COLORS, PEN_THICKNESSES } from '../drawingPreferences';
import { getThemeInkColor } from '../themeStyles';
import { getInkWidth } from '../tracerGeometry';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('react-native-svg', () => {
  const Shape = ({ children, ...props }: PropsWithChildren<Record<string, unknown>>) =>
    mockReact.createElement('svg-element', { ...props, testID: props.testID ?? 'shape' }, children);
  return { __esModule: true, default: Shape, Circle: Shape, Path: Shape, Text: jest.requireActual<typeof import('react-native')>('react-native').Text };
});

const channels = (hex: string) => [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16));
const luminance = (rgb: number[]) => rgb.reduce((sum, channel, index) => {
  const value = channel / 255;
  return sum + [0.2126, 0.7152, 0.0722][index] * (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
}, 0);
const contrast = (a: number[], b: number[]) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};
const viewport = { width: 390, height: 844 };
const sample = (x: number, y = 90) => ({ nativeEvent: { identifier: 1, locationX: x, locationY: y, touches: [] } });
const templates = [
  getCharacterTemplate('alphabet:a')!,
  CHARACTER_SOURCES.matras.groups.flatMap((group) => group.characters).find((template) => template.letter === 'कॣ')!,
  CHARACTER_SOURCES.samyuktakshara.groups.flatMap((group) => group.characters).find((template) => template.letter === 'क्ष')!,
  CHARACTER_SOURCES.words.groups.flatMap((group) => group.characters).find((template) => template.transliteration === 'devanāgarī')!,
];

function setup(dark: boolean, template = templates[0]) {
  const props = {
    attemptId: 1, guide: { artwork: template.artwork, strokeOrder: template.strokeOrder, visible: true }, inkColor: INK_COLORS[0].value as string,
    penWidth: 2, viewport, isLandscape: false, isDarkMode: dark, tool: 'pen' as 'pen' | 'eraser', onToolChange: jest.fn(),
    renderLayout: ({ canvas, tools }: { canvas: mockReact.ReactNode; tools: mockReact.ReactNode }) => <>{canvas}{tools}</>,
  };
  return { props };
}

async function draw(app: Awaited<ReturnType<typeof render>>, dot = false, y = 90) {
  const canvas = app.getByLabelText('Drawing canvas');
  await fireEvent(canvas, 'responderGrant', sample(40, y));
  if (!dot) await fireEvent(canvas, 'responderMove', sample(260, y));
  await fireEvent(canvas, 'responderRelease');
}

describe('guide visibility and learner ink separation', () => {
  it.each([false, true])('renders essential guides above 3:1 on the canvas (dark: %s)', async (dark) => {
    for (const template of templates) {
      expect(template).toBeDefined();
      const { props } = setup(dark, template);
      const app = await render(<TracerCanvas {...props} />);
      const canvas = app.getByLabelText('Drawing canvas');
      await fireEvent(canvas, 'layout', { nativeEvent: { layout: { width: 300, height: 260 } } });
      const background = channels(StyleSheet.flatten(canvas.props.style).backgroundColor);
      const outline = within(app.getByTestId('vector-template-guide')).getAllByTestId('shape')[0];
      const composite = channels(outline.props.fill).map((value, index) => value * outline.props.opacity + background[index] * (1 - outline.props.opacity));
      expect(contrast(composite, background)).toBeGreaterThanOrEqual(3);
      for (const cue of app.queryAllByTestId(/^stroke-order-(path|arrow|leader)$/)) {
        expect(contrast(channels(cue.props.stroke), composite)).toBeGreaterThanOrEqual(3);
        expect(contrast(channels(cue.props.stroke), background)).toBeGreaterThanOrEqual(3);
      }
      await app.unmount();
    }
  });

  it.each([false, true])('separates all inks and widths, preserves geometry through reveal/theme and erases both layers (dark: %s)', async (dark) => {
    const { props } = setup(dark);
    props.guide.visible = false; // Quiz before Reveal
    const app = await render(<TracerCanvas {...props} />);
    const canvas = app.getByLabelText('Drawing canvas');
    await fireEvent(canvas, 'layout', { nativeEvent: { layout: { width: 300, height: 260 } } });
    for (const ink of INK_COLORS) for (const thickness of PEN_THICKNESSES) {
      await app.rerender(<TracerCanvas {...props} inkColor={ink.value} penWidth={thickness.width} />);
      await draw(app);
      await draw(app, true, 160);
      const shapes = () => within(app.getByTestId('learner-ink')).getAllByTestId('shape');
      const path = shapes().find((node) => node.props.stroke === getThemeInkColor(ink.value, dark))!;
      const geometry = { d: path.props.d, width: path.props.strokeWidth };
      expect(geometry.width).toBe(getInkWidth(thickness.width, viewport));
      expect(app.queryAllByTestId('ink-separation-path')).toHaveLength(0);
      props.guide.visible = true;
      for (const theme of [dark, !dark, dark]) {
        await app.rerender(<TracerCanvas {...props} inkColor={ink.value} penWidth={thickness.width} isDarkMode={theme} />);
        const background = StyleSheet.flatten(app.getByLabelText('Drawing canvas').props.style).backgroundColor;
        const underlay = app.getAllByTestId('ink-separation-path');
        const coloured = shapes().filter((node) => node.props.stroke === getThemeInkColor(ink.value, theme));
        expect(underlay.length).toBeGreaterThan(1); // Completed and active sections share the boundary.
        expect(underlay.map((node) => node.props.d)).toEqual(coloured.map((node) => node.props.d));
        expect(coloured[0].props.d).toBe(geometry.d);
        expect(coloured[0].props.strokeWidth).toBe(geometry.width);
        expect(underlay[0].props.stroke).toBe(background);
        expect(underlay[0].props.strokeWidth).toBeGreaterThan(geometry.width);
        expect(contrast(channels(coloured[0].props.stroke), channels(background))).toBeGreaterThanOrEqual(3);
        const dot = app.getByTestId('ink-separation-dot');
        const colouredDot = shapes().find((node) => node.props.cx === 40)!;
        expect(dot.props).toMatchObject({ cx: colouredDot.props.cx, cy: colouredDot.props.cy, fill: background });
        expect(dot.props.r).toBeGreaterThan(colouredDot.props.r);
      }
      await app.rerender(<TracerCanvas {...props} tool="eraser" />);
      await fireEvent(canvas, 'responderGrant', sample(100));
      await fireEvent(canvas, 'responderRelease');
      expect(app.queryAllByTestId('ink-separation-path')).toHaveLength(0);
      expect(app.getByTestId('ink-separation-dot')).toBeTruthy();
      await fireEvent.press(app.getByLabelText('Clear drawing'));
      expect(app.queryAllByTestId('ink-separation-dot')).toHaveLength(0);
      props.guide.visible = false;
    }
  });

  it('keeps all coloured strokes above every separation at crossings, and preserves both layers through rotation and cue toggles', async () => {
    const { props } = setup(false);
    const app = await render(<TracerCanvas {...props} />);
    const canvas = app.getByLabelText('Drawing canvas');
    const resize = (width: number, height: number) => fireEvent(canvas, 'layout', { nativeEvent: { layout: { width, height } } });
    await resize(300, 260);
    await draw(app);
    await fireEvent(canvas, 'responderGrant', sample(140, 30));
    await fireEvent(canvas, 'responderMove', sample(140, 220));
    await fireEvent(canvas, 'responderRelease');
    const geometry = () => within(app.getByTestId('learner-ink')).getAllByTestId('shape').filter((node) => node.props.stroke && node.props.d).map((node) => node.props.d);
    const original = geometry();
    for (const size of [[300, 260], [500, 200], [300, 260]]) {
      await resize(size[0], size[1]);
      const rendered = within(app.getByTestId('learner-ink')).getAllByTestId(/^(shape|ink-separation-path)$/).filter((node) => node.props.stroke && node.props.d);
      const firstInk = rendered.findIndex((node) => node.props.testID === 'shape');
      expect(firstInk).toBeGreaterThan(0);
      expect(rendered.slice(firstInk).every((node) => node.props.testID === 'shape')).toBe(true);
      expect(rendered.slice(0, firstInk).map((node) => node.props.d)).toEqual(geometry());
    }
    expect(geometry()).toEqual(original);
    await app.rerender(<TracerCanvas {...props} guide={{ ...props.guide, strokeOrder: undefined }} />);
    expect(geometry()).toEqual(original);
    await app.rerender(<TracerCanvas {...props} guide={{ ...props.guide, visible: false }} />);
    expect(app.queryAllByTestId('ink-separation-path')).toHaveLength(0);
    expect(geometry()).toEqual(original);
    await app.rerender(<TracerCanvas {...props} attemptId={2} />);
    expect(app.queryAllByTestId('ink-separation-path')).toHaveLength(0);
  });
});
