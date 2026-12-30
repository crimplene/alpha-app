// Runtime validation coverage for drawing, templates, and orientation behavior.
import { act, fireEvent, render, waitFor, within } from '@testing-library/react-native';
import { Dimensions, StyleSheet } from 'react-native';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import * as mockReact from 'react';
import type { PropsWithChildren } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../test-support/TestApp';
import { AppSettings } from '../AppSettings';
import { getInkWidth } from '../tracerGeometry';
import { getFlashcardOptions, getNextFlashcardCharacter } from '../characterQuestions';
import {
  loadFlashcardStats,
  saveFlashcardStats,
} from '../flashcardStats';
import { loadAppTheme, saveAppTheme } from '../appearancePreferences';
import { ALPHABET_CHARACTERS, CHARACTER_SOURCES, getActiveCharacterGroups, getLessonGroups } from '../characterCatalog';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('react-native-safe-area-context', () => {
  const SafeAreaView = ({ children, ...props }: PropsWithChildren<Record<string, unknown>>) =>
    mockReact.createElement(
      'safe-area-view',
      { ...props, testID: props.testID ?? 'safe-area-view' },
      children,
    );

  return {
    SafeAreaProvider: ({ children }: PropsWithChildren) =>
      mockReact.createElement(mockReact.Fragment, null, children),
    SafeAreaView,
  };
});

jest.mock('react-native-svg', () => {
  const SvgElement = ({ children, ...props }: PropsWithChildren<Record<string, unknown>>) =>
    mockReact.createElement(
      'svg-element',
      {
        ...props,
        testID: props.testID ?? ('r' in props ? 'svg-shape' : 'svg-root'),
      },
      children,
    );

  return {
    __esModule: true,
    default: SvgElement,
    Circle: SvgElement,
    Path: SvgElement,
    Text: jest.requireActual<typeof import('react-native')>('react-native').Text,
  };
});

describe('drawing canvas', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  const wordGuides = getLessonGroups('words').flatMap(({ title, characters }, lesson) =>
    characters.map((template) => ({ ...template, title, lesson, source: 'Words' })),
  );
  const matraGuides = getActiveCharacterGroups('matras', 0).flatMap(({ title, characters }) =>
    characters.map((template) => ({ ...template, title, lesson: 0, source: 'Mātrā' })),
  );
  const conjunctGuides = getLessonGroups('samyuktakshara').flatMap(({ title, characters }, lesson) =>
    characters.map((template) => ({ ...template, title, lesson, source: 'Saṃyuktākṣara' })),
  );

  it.each([wordGuides[0], matraGuides[0], conjunctGuides[0]])('fits and centres the full $source Character Template $letter in Guided Tracing', async ({
    artwork, letter, transliteration, components, title, lesson, source,
  }) => {
    const { getByLabelText } = await render(<App />);
    const openPicker = () => fireEvent.press(getByLabelText(/^Choose (character|word)$/));
    await openPicker();
    await fireEvent.press(getByLabelText(source));
    await openPicker();
    if (lesson !== 0) {
      await fireEvent.press(getByLabelText(`Lesson ${lesson + 1}, ${title}`));
      await openPicker();
    }
    const label = components ? `${transliteration}, ${letter}, components ${components}` : `${transliteration}, ${letter}`;
    await fireEvent.press(getByLabelText(label));
    const canvas = getByLabelText('Drawing canvas');

    for (const size of [{ width: 280, height: 440 }, { width: 480, height: 220 }]) {
      await fireEvent(canvas, 'layout', { nativeEvent: { layout: size } });
      const svg = within(canvas).getByTestId('vector-template-guide');
      const [, , viewBoxWidth, viewBoxHeight] = svg.props.viewBox.split(' ').map(Number);
      const path: string = within(svg).getByTestId('svg-root').props.d;
      expect(artwork).toMatchObject({ kind: 'vector', outline: { path } });

      // These outlines use absolute M, L, Q, C and Z. Check the entire path,
      // including control points, against the viewBox used by the renderer.
      expect(path).toMatch(/^(?:[MLQCZ\d. -]+)$/);
      const coordinates = (path.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
      expect(coordinates.length).toBeGreaterThan(0);
      const xs = coordinates.filter((_, index) => index % 2 === 0);
      const ys = coordinates.filter((_, index) => index % 2 === 1);
      expect(Math.min(...xs)).toBeGreaterThanOrEqual(0);
      expect(Math.max(...xs)).toBeLessThanOrEqual(viewBoxWidth);
      expect(Math.min(...ys)).toBeGreaterThanOrEqual(0);
      expect(Math.max(...ys)).toBeLessThanOrEqual(viewBoxHeight);

      const { left, top } = StyleSheet.flatten(svg.props.style);
      expect(left).toBeGreaterThan(0);
      expect(top).toBeGreaterThan(0);
      expect(left + svg.props.width).toBeLessThan(size.width);
      expect(top + svg.props.height).toBeLessThan(size.height);
      expect(left + svg.props.width / 2).toBeCloseTo(size.width / 2);
      expect(top + svg.props.height / 2).toBeCloseTo(size.height / 2);
    }
  });

  it('shows distinct guides for the same display text in different sets', async () => {
    const virama = getActiveCharacterGroups('virama', 0)[0].characters[0];
    const displayText = jest.replaceProperty(virama, 'letter', 'क');
    try {
      const { getByLabelText, getByTestId } = await render(<App />);
      const openPicker = () => fireEvent.press(getByLabelText(/^Choose (character|word)$/));
      await openPicker();
      await fireEvent.press(getByLabelText('ka, क'));
      await fireEvent(getByLabelText('Drawing canvas'), 'layout', {
        nativeEvent: { layout: { width: 300, height: 500 } },
      });
      const guidePath = () =>
        within(getByTestId('vector-template-guide')).getByTestId('svg-root').props.d;
      const alphabetPath = guidePath();
      await openPicker();
      await fireEvent.press(getByLabelText('Virāma'));
      expect(guidePath()).toBe(virama.artwork.kind === 'vector' ? virama.artwork.outline.path : undefined);
      expect(guidePath()).not.toBe(alphabetPath);
    } finally {
      displayText.restore();
    }
  });

  it('fits the complete Virāma kh outline and keeps ink aligned with its mark on resize', async () => {
    const { getByLabelText } = await render(<App />);
    await fireEvent.press(getByLabelText(/^Choose (character|word)$/));
    await fireEvent.press(getByLabelText('Virāma'));
    await fireEvent.press(getByLabelText(/^Choose (character|word)$/));
    await fireEvent.press(getByLabelText('kh, ख्'));
    await fireEvent(getByLabelText('Stroke order'), 'valueChange', false);

    const canvas = getByLabelText('Drawing canvas');
    for (const [index, [width, height]] of [[280, 640], [640, 280], [768, 900], [1100, 480]].entries()) {
      await fireEvent(canvas, 'layout', {
        nativeEvent: { layout: { width, height, x: 0, y: 0 } },
      });
      const outline = within(canvas).getByTestId('vector-template-guide');
      const { left, top } = StyleSheet.flatten(outline.props.style);
      expect(left).toBeGreaterThan(0);
      expect(top).toBeGreaterThan(0);
      expect(left * 2 + outline.props.width).toBeCloseTo(width);
      expect(top * 2 + outline.props.height).toBeCloseTo(height);
      expect(within(canvas).queryByText('kh')).toBeNull();
      expect(getByLabelText('Selected character: kh, ख्')).toBeTruthy();

      const [, , viewBoxWidth, viewBoxHeight] = outline.props.viewBox.split(' ').map(Number);
      const path = outline.children[0];
      if (typeof path === 'string') throw new Error('Expected a Virāma outline');
      const subpaths: string[] = path.props.d.match(/M[^M]+/g);
      expect(subpaths.length).toBeGreaterThan(1);
      const bounds = subpaths.map((subpath) => {
        const coordinates = (subpath.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
        const xs = coordinates.filter((_, index) => index % 2 === 0);
        const ys = coordinates.filter((_, index) => index % 2 === 1);
        expect(Math.min(...xs)).toBeGreaterThan(0);
        expect(Math.max(...xs)).toBeLessThan(viewBoxWidth);
        expect(Math.min(...ys)).toBeGreaterThan(0);
        expect(Math.max(...ys)).toBeLessThan(viewBoxHeight);
        return {
          centerX: (Math.min(...xs) + Math.max(...xs)) / 2,
          top: Math.min(...ys),
          bottom: Math.max(...ys),
        };
      });
      const mark = bounds[bounds.length - 1];
      expect(mark.top).toBeGreaterThan(bounds[0].bottom);
      const markX = left + outline.props.width * mark.centerX / viewBoxWidth;
      const markY = top + outline.props.height * (mark.top + mark.bottom) / 2 / viewBoxHeight;
      if (index === 0) {
        await fireEvent(canvas, 'responderGrant', {
          nativeEvent: { locationX: markX, locationY: markY, touches: [] },
        });
        await fireEvent(canvas, 'responderRelease');
      }

      const ink = within(canvas).getByTestId('svg-shape');
      expect(ink.props.cx).toBeCloseTo(markX);
      expect(ink.props.cy).toBeCloseTo(markY);
    }
  });

  it.each([ALPHABET_CHARACTERS[0], ALPHABET_CHARACTERS.find(({ letter }) => letter === 'ट')!])(
    'shows the $letter Alphabet guide and accepts ink in Guided Tracing',
    async ({ letter, transliteration, artwork }) => {
      const { getByLabelText } = await render(<App />);
      await fireEvent.press(getByLabelText(/^Choose (character|word)$/));
      await fireEvent.press(getByLabelText(`${transliteration}, ${letter}`));

      const canvas = getByLabelText('Drawing canvas');
      await fireEvent(canvas, 'layout', { nativeEvent: { layout: { width: 300, height: 500 } } });
      const outline = within(canvas).getByTestId('vector-template-guide');
      expect(within(outline).getAllByTestId('svg-root').map((node) => node.props.d))
        .toContain(artwork.outline.path);

      const tap = { locationX: 150, locationY: 250 };
      const countMarksAtTap = () => within(canvas).queryAllByTestId('svg-shape')
        .filter(({ props }) => props.cx === tap.locationX && props.cy === tap.locationY).length;
      const marksBeforeTap = countMarksAtTap();

      await fireEvent(canvas, 'responderGrant', {
        nativeEvent: { ...tap, touches: [] },
      });
      await fireEvent(canvas, 'responderRelease');
      expect(countMarksAtTap()).toBe(marksBeforeTap + 1);
      expect(getByLabelText('Clear drawing').props.accessibilityState.disabled).toBe(false);
    },
  );

  it.each(CHARACTER_SOURCES.virama.groups.flatMap(({ characters }) => characters).filter(({ letter }) => ['क्', 'ख्', 'ह्'].includes(letter)))(
    'fits the complete $letter guide on phone and tablet canvases',
    async ({ letter, transliteration, artwork }) => {
      const { getByLabelText } = await render(<App />);
      await fireEvent.press(getByLabelText(/^Choose (character|word)$/));
      await fireEvent.press(getByLabelText('Virāma'));
      await fireEvent.press(getByLabelText(/^Choose (character|word)$/));
      await fireEvent.press(getByLabelText(`${transliteration}, ${letter}`));

      const canvas = getByLabelText('Drawing canvas');
      const layout = (width: number, height: number) =>
        fireEvent(canvas, 'layout', { nativeEvent: { layout: { width, height } } });
      const guide = () => within(canvas).getByTestId('vector-template-guide');

      await layout(280, 640);
      const outline = guide();
      const [, , viewBoxWidth, viewBoxHeight] = outline.props.viewBox.split(' ').map(Number);
      const path = within(outline).getByTestId('svg-root').props.d;
      expect(artwork).toMatchObject({ kind: 'vector', outline: { path } });
      // The generated outlines use absolute M, L, Q, and Z commands and end with the mark.
      const contours: string[] = path.match(/M[^M]+/g) ?? [];
      expect(contours.length).toBeGreaterThan(1);
      const bottomEdges = contours.map((contour) => {
        const coordinates = (contour.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
        const xs = coordinates.filter((_, index) => index % 2 === 0);
        const ys = coordinates.filter((_, index) => index % 2 === 1);
        expect(Math.min(...xs)).toBeGreaterThan(0);
        expect(Math.max(...xs)).toBeLessThan(viewBoxWidth);
        expect(Math.min(...ys)).toBeGreaterThan(0);
        expect(Math.max(...ys)).toBeLessThan(viewBoxHeight);
        return Math.max(...ys);
      });
      const markBottom = bottomEdges.pop();
      expect(markBottom).toBeGreaterThan(Math.max(...bottomEdges));

      for (const [width, height] of [[280, 640], [640, 280], [768, 900], [1100, 480]]) {
        await layout(width, height);
        const { width: guideWidth, height: guideHeight, style } = guide().props;
        const { left, top } = StyleSheet.flatten(style);
        expect(left).toBeGreaterThan(0);
        expect(top).toBeGreaterThan(0);
        expect(left + guideWidth).toBeLessThan(width);
        expect(top + guideHeight).toBeLessThan(height);
        expect(guideWidth / guideHeight).toBeCloseTo(viewBoxWidth / viewBoxHeight);
      }
    },
  );

  it('keeps ink at the same relative position on an alphabet guide after rotation', async () => {
    const { getByLabelText, getByTestId, getAllByTestId } = await render(<App />);
    await fireEvent.press(getByLabelText(/^Choose (character|word)$/));
    await fireEvent.press(getByLabelText('Alphabet'));
    await fireEvent(getByLabelText('Stroke order'), 'valueChange', false);

    const canvas = getByLabelText('Drawing canvas');
    const resize = (width: number, height: number) =>
      fireEvent(canvas, 'layout', { nativeEvent: { layout: { width, height } } });

    await resize(360, 640);
    const before = getByTestId('vector-template-guide').props.height;
    await fireEvent(canvas, 'responderGrant', {
      nativeEvent: { locationX: 180, locationY: 320 + before / 4, touches: [] },
    });
    await fireEvent(canvas, 'responderRelease');

    await resize(640, 360);
    const after = getByTestId('vector-template-guide').props.height;
    const [stroke] = getAllByTestId('svg-shape').filter((shape) => shape.props.cy !== undefined);
    expect(stroke.props.cx).toBeCloseTo(320);
    expect(stroke.props.cy).toBeCloseTo(180 + after / 4);
  });

  it('keeps ink near the canvas edges visible after rotating a wide word guide', async () => {
    const { getByLabelText, getAllByTestId, getByRole } = await render(<App />);
    const openPicker = () => fireEvent.press(getByLabelText(/^Choose (character|word)$/));
    await openPicker();
    await fireEvent.press(getByLabelText('Words'));
    await openPicker();
    await fireEvent.press(getByLabelText('Lesson 3, Words 11–15'));
    await openPicker();
    await fireEvent.press(getByLabelText('pratyāhāra, प्रत्याहार'));

    const canvas = getByLabelText('Drawing canvas');
    const resize = (width: number, height: number) =>
      fireEvent(canvas, 'layout', { nativeEvent: { layout: { width, height } } });
    const ink = () => getAllByTestId('svg-shape').map(({ props }) => [props.cx, props.cy]);
    const points = [[150, 15], [150, 385], [12, 200], [288, 200]];

    await resize(300, 400);
    for (const [locationX, locationY] of points) {
      await fireEvent(canvas, 'responderGrant', {
        nativeEvent: { locationX, locationY, touches: [] },
      });
      await fireEvent(canvas, 'responderRelease');
    }

    await resize(500, 250);
    const landscapeInk = ink();
    expect(landscapeInk).toHaveLength(points.length);
    for (const [x, y] of landscapeInk) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(500);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(250);
    }
    await resize(300, 400);
    expect(ink()).toHaveLength(points.length);
    ink().forEach(([x, y], index) => {
      expect(x).toBeCloseTo(points[index][0]);
      expect(y).toBeCloseTo(points[index][1]);
    });

    await resize(500, 250);
    await fireEvent.press(getByRole('button', { name: 'Eraser' }));
    const [locationX, locationY] = landscapeInk[0];
    await fireEvent(canvas, 'responderGrant', {
      nativeEvent: { locationX, locationY, touches: [] },
    });
    await fireEvent(canvas, 'responderRelease');
    expect(ink()).toHaveLength(points.length - 1);
  });

  it.each([
    { guide: 'Mātrā' },
    { guide: 'Saṃyuktākṣara' },
    { guide: 'Words' },
    { guide: 'no guide' },
  ])('keeps ink aligned through repeated rotations with $guide', async ({ guide }) => {
    const { getByLabelText, getByRole, getByTestId, queryByLabelText, queryByTestId } = await render(<App />);
    if (guide !== 'no guide') {
      await fireEvent.press(getByLabelText(/^Choose (character|word)$/));
      await fireEvent.press(getByLabelText(guide));
      const strokeOrder = queryByLabelText('Stroke order');
      if (strokeOrder) await fireEvent(strokeOrder, 'valueChange', false);
    }

    const canvas = getByLabelText('Drawing canvas');
    const resize = (width: number, height: number) =>
      fireEvent(canvas, 'layout', { nativeEvent: { layout: { width, height } } });
    const touch = async (locationX: number, locationY: number) => {
      await fireEvent(canvas, 'responderGrant', { nativeEvent: { locationX, locationY, touches: [] } });
      await fireEvent(canvas, 'responderRelease');
    };

    await resize(300, 500);
    const guideScale = (shortSide: number) => guide === 'no guide'
      ? shortSide
      : getByTestId('vector-template-guide').props.height;
    const portraitScale = guideScale(300);
    if (guide === 'no guide') {
      expect(canvas.props.accessibilityHint).toBe('Use one finger to draw or erase.');
    }
    await touch(190, 290);
    await resize(600, 360);
    const landscapeScale = guideScale(360) / portraitScale;
    const landscapeX = 300 + 40 * landscapeScale;
    const landscapeY = 180 + 40 * landscapeScale;

    for (let rotation = 0; rotation < 2; rotation++) {
      await resize(600, 360);
      expect(getByTestId('svg-shape').props.cx).toBeCloseTo(landscapeX);
      expect(getByTestId('svg-shape').props.cy).toBeCloseTo(landscapeY);
      await resize(300, 500);
      expect(getByTestId('svg-shape').props.cx).toBeCloseTo(190);
      expect(getByTestId('svg-shape').props.cy).toBeCloseTo(290);
    }

    await resize(600, 360);
    await fireEvent.press(getByRole('button', { name: 'Eraser' }));
    await touch(190, 290);
    expect(getByTestId('svg-shape')).toBeTruthy();
    const inkRadius = getByTestId('svg-shape').props.r;
    await touch(landscapeX + 12 + inkRadius + 1, landscapeY);
    expect(getByTestId('svg-shape')).toBeTruthy();
    await touch(landscapeX + 12 + inkRadius / 2, landscapeY);
    expect(queryByTestId('svg-shape')).toBeNull();
  });

  it('cancels a pending pen gesture on a new attempt and preserves the selected tool', async () => {
    const { getByLabelText, getByRole } = await render(<App />);
    const canvas = getByLabelText('Drawing canvas');
    await fireEvent(canvas, 'responderGrant', {
      nativeEvent: { locationX: 30, locationY: 40, touches: [] },
    });

    await fireEvent.press(getByLabelText('Quiz mode'));
    await fireEvent(canvas, 'responderRelease');
    expect(getByLabelText('Clear drawing').props.accessibilityState.disabled).toBe(true);

    await fireEvent.press(getByRole('button', { name: 'Eraser' }));
    await fireEvent.press(getByLabelText('Practice mode'));
    expect(getByRole('button', { name: 'Eraser' }).props.accessibilityState.selected).toBe(true);
  });

  it('switches immediately to unavailable Quiz without borrowing content and clears ink on return', async () => {
    const { getByLabelText, queryByText } = await render(<App />);
    await fireEvent.press(getByLabelText(/^Choose (character|word)$/));
    await fireEvent.press(getByLabelText('Virāma'));

    const canvas = getByLabelText('Drawing canvas');
    await fireEvent(canvas, 'responderGrant', {
      nativeEvent: { locationX: 30, locationY: 40, touches: [] },
    });
    await fireEvent(canvas, 'responderRelease');

    expect(getByLabelText('Clear drawing').props.accessibilityState.disabled).toBe(false);
    await fireEvent.press(getByLabelText('Quiz mode'));
    expect(queryByText('Change experience?')).toBeNull();
    expect(getByLabelText('Quiz mode').props.accessibilityState.selected).toBe(true);
    expect(queryByText('Quiz is unavailable for this selection. Choose content in Practice.')).toBeTruthy();

    await fireEvent.press(getByLabelText('Practice mode'));
    expect(getByLabelText('Selected character: k, क्')).toBeTruthy();
    expect(getByLabelText('Clear drawing').props.accessibilityState.disabled).toBe(true);
  });

  // Cover each picker source and conjunct lesson through the app.
  // Catalog-wide geometry belongs in CharacterGuideGeometry.native.test.tsx.
  it.each([
    ['a', 'अ', 5, 'Alphabet'],
    ['kḹ', 'कॣ', 7, 'Mātrā'],
    ['th', 'थ्', 4, 'Virāma'],
    ['kṣa', 'क्ष', 3, 'Saṃyuktākṣara'],
    ['kra', 'क्र', 5, 'Saṃyuktākṣara', 2],
    ['nta', 'न्त', 4, 'Saṃyuktākṣara', 3],
    ['sta', 'स्त', 5, 'Saṃyuktākṣara', 4],
    ['stra', 'स्त्र', 6, 'Saṃyuktākṣara', 5],
  ] as const)(
    'renders and toggles each stroke-order cue for Guided Tracing %s (%s)',
    async (...[transliteration, letter, count, characterSet, lesson]) => {
      const app = await render(<App />);
      await fireEvent.press(app.getByLabelText(/^Choose (character|word)$/));
      await fireEvent.press(app.getByLabelText(characterSet));
      await fireEvent.press(app.getByLabelText(/^Choose (character|word)$/));
      if (lesson) {
        await fireEvent.press(app.getByLabelText(`Lesson ${lesson},`, { exact: false }));
        await fireEvent.press(app.getByLabelText(/^Choose (character|word)$/));
      }
      await fireEvent.press(app.getByRole('radio', { name: new RegExp(`^${transliteration}, ${letter}`) }));
      const canvas = app.getByLabelText('Drawing canvas');
      for (const layout of [{ width: 280, height: 440 }, { width: 480, height: 220 }]) {
        await fireEvent(canvas, 'layout', { nativeEvent: { layout } });
        const guide = within(canvas).getByTestId('vector-template-guide');
        const content = within(guide);
        const numbers = content.getAllByTestId('stroke-order-number');
        expect(numbers.map(({ children }) => children[0])).toEqual(
          Array.from({ length: count }, (_, index) => String(index + 1)),
        );
        const markers = content.getAllByTestId('svg-shape');
        expect(markers).toHaveLength(count);
        const startDots = content.queryAllByTestId('stroke-order-start');
        const leaders = content.queryAllByTestId('stroke-order-leader');
        expect(startDots).toHaveLength(count);
        expect(leaders).toHaveLength(count);
        const paths = content.getAllByTestId('stroke-order-path');
        expect(paths).toHaveLength(count);
        const arrows = content.getAllByTestId('stroke-order-arrow');
        expect(arrows).toHaveLength(count);
        for (const [index, { props: { d } }] of paths.entries()) {
          const [, x, y] = d.match(/^M(-?[\d.]+)[ ,]+(-?[\d.]+)/) ?? [];
          const { cx, cy } = markers[index].props;
          const distanceToStart = Math.hypot(cx - Number(x), cy - Number(y));
          expect(distanceToStart).toBeLessThanOrEqual(22);
          expect(startDots[index].props).toMatchObject({ cx: Number(x), cy: Number(y) });
          expect(startDots[index].props.r).toBeGreaterThan(2);
          expect(startDots[index].props.fill).not.toBe(paths[index].props.stroke);
          expect(startDots[index].props.stroke).not.toBe(startDots[index].props.fill);
          expect(leaders[index].props.d).toBe(`M${cx} ${cy} L${Number(x)} ${Number(y)}`);
        }

      }
      await fireEvent(canvas, 'responderGrant', {
        nativeEvent: { locationX: 30, locationY: 40, touches: [] },
      });
      await fireEvent(canvas, 'responderRelease');
      await fireEvent(app.getByLabelText('Stroke order'), 'valueChange', false);
      expect(app.queryByTestId('stroke-order-path')).toBeNull();
      expect(within(canvas).getByTestId('vector-template-guide')).toBeTruthy();
      expect(app.getByLabelText('Clear drawing').props.accessibilityState.disabled).toBe(false);
    },
  );

  it('toggles authored stroke order without clearing ink and restores the choice on relaunch', async () => {
    const selectAuthoredTemplate = async (app: Awaited<ReturnType<typeof render>>) => {
      await fireEvent.press(app.getByLabelText(/^Choose (character|word)$/));
      await fireEvent.press(app.getByLabelText('ṭa, ट'));
      const canvas = app.getByLabelText('Drawing canvas');
      await fireEvent(canvas, 'layout', { nativeEvent: { layout: { width: 300, height: 500 } } });
      return canvas;
    };

    const app = await render(<App />);
    expect(app.queryByLabelText('Stroke order')).toBeNull();
    const canvas = await selectAuthoredTemplate(app);
    expect(within(app.getByTestId('mode-workspace')).getByLabelText('Stroke order')).toBeTruthy();
    expect(within(app.getByTestId('workspace-controls')).queryByLabelText('Stroke order')).toBeNull();
    expect(app.getAllByTestId('stroke-order-number').map((cue) => cue.children[0])).toEqual(['1', '2']);
    const [body, headline] = app.getAllByTestId('stroke-order-path');
    expect(body.props.d).toContain('M58 12 V37');
    expect(headline.props.d).toBe('M3 5.7 H77');
    expect(app.getAllByTestId('stroke-order-arrow').map((cue) => cue.props.d)).toEqual([
      'M67 85 L75 84 L72 91',
      'M71 1.7 L77 5.7 L71 9.7',
    ]);
    await fireEvent(canvas, 'responderGrant', {
      nativeEvent: { locationX: 30, locationY: 40, touches: [] },
    });
    await fireEvent(canvas, 'responderRelease');

    await fireEvent(app.getByLabelText('Stroke order'), 'valueChange', false);
    expect(app.queryByTestId('stroke-order-number')).toBeNull();
    expect(app.queryByTestId('stroke-order-path')).toBeNull();
    expect(app.queryByTestId('stroke-order-arrow')).toBeNull();
    expect(app.getByTestId('vector-template-guide')).toBeTruthy();
    expect(app.getByLabelText('Clear drawing').props.accessibilityState.disabled).toBe(false);
    await waitFor(async () => {
      expect(await AsyncStorage.getItem('drawing-preferences')).toContain('"showStrokeOrder":false');
    });
    await app.unmount();

    const relaunched = await render(<App />);
    await selectAuthoredTemplate(relaunched);
    expect(relaunched.getByLabelText('Stroke order').props.accessibilityState.checked).toBe(false);
    expect(relaunched.queryByTestId('stroke-order-number')).toBeNull();
  });

  it('restores selected ink and pen size from a previous session', async () => {
    await AsyncStorage.setItem(
      'drawing-preferences',
      JSON.stringify({ inkColor: '#4577A8', penWidth: 7 }),
    );
    const { getByLabelText, getByTestId } = await render(<App />);
    await fireEvent.press(getByLabelText('Settings'));

    await waitFor(() => {
      expect(getByLabelText('Blue ink').props.accessibilityState.checked).toBe(true);
      expect(getByLabelText('Pen thickness').props.accessibilityValue.now).toBe(2);
    });
    expect(getByTestId('app-settings-modal')).toBeTruthy();
    await fireEvent.press(getByLabelText('Done'));
  });

  it('restores the saved ink when pen width changes during a delayed read', async () => {
    let finishRead!: (stored: string) => void;
    const delayedRead = new Promise<string>((resolve) => { finishRead = resolve; });
    const read = jest.mocked(AsyncStorage.getItem);
    const originalRead = read.getMockImplementation()!;
    read.mockImplementation((key) =>
      key === 'drawing-preferences' ? delayedRead : originalRead(key),
    );

    try {
      const { getByLabelText } = await render(<App />);
      await fireEvent.press(getByLabelText('Settings'));
      await fireEvent(getByLabelText('Pen thickness'), 'valueChange', 0);
      await act(() => finishRead(JSON.stringify({ inkColor: '#4577A8', penWidth: 7 })));

      expect(getByLabelText('Blue ink').props.accessibilityState.checked).toBe(true);
      expect(getByLabelText('Pen thickness').props.accessibilityValue.now).toBe(0);
    } finally {
      read.mockImplementation(originalRead);
    }
  });

  it('finishes drawing preference writes in order and restores the latest edit on relaunch', async () => {
    let finishFirstWrite!: () => void;
    const firstWrite = new Promise<void>((resolve) => { finishFirstWrite = resolve; });
    const write = jest.mocked(AsyncStorage.setItem);
    const originalWrite = write.getMockImplementation()!;
    const writes: string[] = [];
    write.mockImplementation(async (key, value) => {
      if (key === 'drawing-preferences') {
        writes.push(value);
        if (JSON.parse(value).inkColor === '#4577A8') await firstWrite;
      }
      return originalWrite(key, value);
    });

    try {
      const app = await render(<App />);
      await fireEvent.press(app.getByLabelText('Settings'));
      await fireEvent.press(app.getByLabelText('Blue ink'));
      await waitFor(() => expect(writes.some((value) => value.includes('#4577A8'))).toBe(true));
      await fireEvent.press(app.getByLabelText('Red ink'));
      expect(writes.some((value) => value.includes('#C45B4D'))).toBe(false);
      await app.unmount();

      const relaunched = await render(<App />);
      await act(() => finishFirstWrite());
      await fireEvent.press(relaunched.getByLabelText('Settings'));
      await waitFor(() => {
        expect(relaunched.getByLabelText('Red ink').props.accessibilityState.checked).toBe(true);
      });
      expect(await AsyncStorage.getItem('drawing-preferences')).toContain('#C45B4D');
    } finally {
      await act(() => finishFirstWrite());
      write.mockImplementation(originalWrite);
    }
  });

  it('saves new drawing preferences after loading malformed JSON', async () => {
    const malformed = '{"inkColor":';
    await AsyncStorage.setItem('drawing-preferences', malformed);
    const app = await render(<App />);
    expect(await AsyncStorage.getItem('drawing-preferences')).toBe(malformed);

    await fireEvent.press(app.getByLabelText('Settings'));
    await fireEvent.press(app.getByLabelText('Blue ink'));
    await waitFor(async () => {
      expect(await AsyncStorage.getItem('drawing-preferences')).toBe(
        JSON.stringify({ inkColor: '#4577A8', penWidth: 4, showStrokeOrder: true }),
      );
    });
    await app.unmount();

    const relaunched = await render(<App />);
    await fireEvent.press(relaunched.getByLabelText('Settings'));
    expect(relaunched.getByLabelText('Blue ink').props.accessibilityState.checked).toBe(true);
  });

  it('reports a read failure and merges edits when loading succeeds on the next change', async () => {
    await AsyncStorage.setItem(
      'drawing-preferences',
      JSON.stringify({ inkColor: '#4577A8', penWidth: 7 }),
    );
    const read = jest.mocked(AsyncStorage.getItem);
    const originalRead = read.getMockImplementation()!;
    let failDrawingRead = true;
    read.mockImplementation((key) => {
      if (key === 'drawing-preferences' && failDrawingRead) {
        failDrawingRead = false;
        return Promise.reject(new Error('Read unavailable'));
      }
      return originalRead(key);
    });
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});

    try {
      const { getByLabelText, findByText, queryByText } = await render(<App />);
      const error = 'Drawing preferences could not be loaded.';
      expect(await findByText(error)).toBeTruthy();
      expect(await AsyncStorage.getItem('drawing-preferences')).toContain('#4577A8');

      await fireEvent.press(getByLabelText('Settings'));
      await fireEvent(getByLabelText('Pen thickness'), 'valueChange', 0);
      await waitFor(async () => {
        expect(queryByText(error)).toBeNull();
        expect(getByLabelText('Blue ink').props.accessibilityState.checked).toBe(true);
        expect(await AsyncStorage.getItem('drawing-preferences')).toBe(
          JSON.stringify({ inkColor: '#4577A8', penWidth: 2, showStrokeOrder: true }),
        );
      });
    } finally {
      read.mockImplementation(originalRead);
      log.mockRestore();
    }
  });

  it('reports a failed save without blocking the next preference edit', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});

    try {
      const { getByLabelText, findByText, queryByText } = await render(<App />);
      await fireEvent.press(getByLabelText('Settings'));
      jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('Write unavailable'));
      await fireEvent.press(getByLabelText('Blue ink'));
      const error = 'Drawing preferences could not be saved.';
      expect(await findByText(error)).toBeTruthy();
      expect(getByLabelText('Blue ink').props.accessibilityState.checked).toBe(true);

      await fireEvent.press(getByLabelText('Red ink'));
      await waitFor(async () => {
        expect(queryByText(error)).toBeNull();
        expect(await AsyncStorage.getItem('drawing-preferences')).toContain('#C45B4D');
      });
    } finally {
      log.mockRestore();
    }
  });

  it('saves ink and pen size choices for the next session', async () => {
    const { getByLabelText } = await render(<App />);
    await fireEvent.press(getByLabelText('Settings'));
    await waitFor(() => expect(getByLabelText('Pen thickness')).toBeTruthy());

    await fireEvent.press(getByLabelText('Blue ink'));
    await fireEvent(getByLabelText('Pen thickness'), 'valueChange', 0);

    await waitFor(async () => {
      expect(await AsyncStorage.getItem('drawing-preferences')).toBe(
        JSON.stringify({ inkColor: '#4577A8', penWidth: 2, showStrokeOrder: true }),
      );
    });
  });

  it.each([1, 2])('keeps Guided Tracing and Quiz tools outside scrollable controls in compact portrait at font scale %s', async (fontScale) => {
    const window = Dimensions.get('window');
    const screen = Dimensions.get('screen');
    const portrait = { ...window, width: 320, height: 568, fontScale };
    await act(() => Dimensions.set({ window: portrait, screen: portrait }));

    try {
      const { getByLabelText, getByTestId } = await render(<App />);
      const controls = getByTestId('workspace-controls');
      expect(controls.props.scrollEnabled).toBe(true);
      expect(StyleSheet.flatten(controls.props.style).maxHeight).toBe(fontScale === 1 ? '24%' : '16%');
      await fireEvent.press(getByLabelText(/^Choose (character|word)$/));
      await fireEvent.press(getByLabelText('a, अ'));

      const exerciseTools = async () => {
        const workspace = within(getByTestId('mode-workspace'));
        const surface = workspace.getByTestId('writing-surface');
        const canvas = within(surface).getByLabelText('Drawing canvas');
        expect(StyleSheet.flatten(surface.props.style).minHeight).toBe(0);
        const tools = within(workspace.getByTestId('tracer-tools'));
        expect(within(getByTestId('workspace-controls')).queryByTestId('tracer-tools')).toBeNull();
        const pen = tools.getByRole('button', { name: 'Pen' });
        const eraser = tools.getByRole('button', { name: 'Eraser' });
        const clear = tools.getByLabelText('Clear drawing');

        await fireEvent.press(pen);
        await fireEvent(canvas, 'layout', { nativeEvent: { layout: { width: 272, height: 140 } } });
        await fireEvent(canvas, 'responderGrant', {
          nativeEvent: { locationX: 100, locationY: 65, touches: [] },
        });
        await fireEvent(canvas, 'responderRelease');
        expect(clear.props.accessibilityState.disabled).toBe(false);
        await fireEvent.press(eraser);
        expect(eraser.props.accessibilityState.selected).toBe(true);
        await fireEvent.press(clear);
        expect(clear.props.accessibilityState.disabled).toBe(true);
      };

      expect(within(getByTestId('mode-workspace')).queryByTestId('writing-prompt')).toBeNull();
      await exerciseTools();
      await fireEvent.press(within(controls).getByLabelText('Quiz mode'));
      await fireEvent.press(getByLabelText('Reveal answer'));
      expect(within(getByTestId('writing-prompt')).getByLabelText('Retry quiz question')).toBeTruthy();
      await exerciseTools();
    } finally {
      await act(() => Dimensions.set({ window, screen }));
    }
  });

  it('preserves Guided Tracing ink while changing Settings in compact landscape', async () => {
    const originalWindow = Dimensions.get('window');
    const originalScreen = Dimensions.get('screen');
    const landscape = { ...originalWindow, width: 844, height: 390 };
    await act(() => Dimensions.set({ window: landscape, screen: landscape }));

    try {
      const { getByLabelText, getByRole, getByTestId, queryByTestId } = await render(<App />);
      await fireEvent.press(getByLabelText(/^Choose (character|word)$/));
      await fireEvent.press(getByLabelText('a, अ'));
      await fireEvent(getByLabelText('Stroke order'), 'valueChange', false);
      const canvas = getByLabelText('Drawing canvas');
      await fireEvent(canvas, 'layout', { nativeEvent: { layout: { width: 500, height: 260 } } });
      await fireEvent(canvas, 'responderGrant', {
        nativeEvent: { locationX: 100, locationY: 120, touches: [] },
      });
      await fireEvent(canvas, 'responderRelease');

      await fireEvent.press(getByLabelText('Settings'));
      expect(queryByTestId('docked-ink-settings')).toBeNull();
      const settings = within(getByTestId('app-settings-modal'));
      await fireEvent.press(settings.getByLabelText('Blue ink'));
      await fireEvent(settings.getByLabelText('Pen thickness'), 'valueChange', 2);
      expect(settings.getByLabelText('Blue ink').props.accessibilityState.checked).toBe(true);
      expect(settings.getByLabelText('Pen thickness').props.accessibilityValue.now).toBe(2);
      await fireEvent.press(getByLabelText('Done'));
      expect(within(canvas).getByTestId('vector-template-guide')).toBeTruthy();
      expect(within(canvas).getByTestId('svg-shape').props).toMatchObject({ cx: 100, cy: 120 });
      expect(getByRole('button', { name: 'Pen' })).toBeTruthy();
      expect(getByRole('button', { name: 'Eraser' })).toBeTruthy();
      expect(getByLabelText('Clear drawing').props.accessibilityState.disabled).toBe(false);
    } finally {
      await act(() => Dimensions.set({ window: originalWindow, screen: originalScreen }));
    }
  });

  it('applies selected ink and pen thickness to a new stroke', async () => {
    const { getByLabelText, getAllByTestId, getAllByText } = await render(<App />);
    await fireEvent.press(getByLabelText('Settings'));
    await fireEvent.press(getByLabelText('Blue ink'));
    await fireEvent(getByLabelText('Pen thickness'), 'valueChange', 2);

    expect(getByLabelText('Blue ink').props.accessibilityState.checked).toBe(true);
    expect(getByLabelText('Pen thickness').props.accessibilityValue.now).toBe(2);
    expect(getAllByText('Bold')).toHaveLength(1);
    await fireEvent.press(getByLabelText('Done'));

    const canvas = getByLabelText('Drawing canvas');
    await fireEvent(canvas, 'responderGrant', {
      nativeEvent: { locationX: 40, locationY: 50, touches: [] },
    });
    await fireEvent(canvas, 'responderRelease');

    const { width, height } = Dimensions.get('window');
    expect(getAllByTestId('svg-shape')[0].props).toMatchObject({
      fill: '#4577A8',
      r: getInkWidth(7, { width, height }) / 2,
    });
  });

  it('erases a touched stroke and returns to drawing when Pen is selected', async () => {
    const { getByLabelText, getByText, getAllByTestId } = await render(<App />);
    const canvas = getByLabelText('Drawing canvas');
    const touch = async (locationX: number, locationY: number) => {
      await fireEvent(canvas, 'responderGrant', { nativeEvent: { locationX, locationY, touches: [] } });
      await fireEvent(canvas, 'responderRelease');
    };
    await touch(30, 40);
    await touch(100, 100);
    await fireEvent.press(getByText('Eraser'));
    await fireEvent(canvas, 'responderGrant', {
      nativeEvent: { locationX: 30, locationY: 40, touches: [] },
    });
    await fireEvent(canvas, 'responderTerminate');
    expect(getAllByTestId('svg-shape').map((shape) => shape.props.cx)).toEqual([30, 100]);
    await touch(30, 40);
    expect(getAllByTestId('svg-shape').map((shape) => shape.props.cx)).toEqual([100]);
    await fireEvent.press(getByText('Pen'));
    await touch(60, 60);
    expect(getAllByTestId('svg-shape').map((shape) => shape.props.cx)).toEqual([100, 60]);
  });

  it('prompts for Pen when Eraser is used on an empty canvas or removes the last stroke', async () => {
    const { getByLabelText, getByRole, getByText, queryByText } = await render(<App />);
    const touch = async (locationX: number) => {
      const canvas = getByLabelText('Drawing canvas');
      await fireEvent(canvas, 'responderGrant', {
        nativeEvent: { locationX, locationY: 50, touches: [] },
      });
      await fireEvent(canvas, 'responderRelease');
    };
    const cue = 'Tap Pen to draw';
    const pen = () => getByRole('button', { name: 'Pen' });
    const eraser = () => getByRole('button', { name: 'Eraser' });

    await fireEvent.press(eraser());
    expect(queryByText(cue)).toBeNull();
    await touch(50);
    const emptyCanvasCue = getByText(cue);
    await touch(50);
    expect(getByText(cue)).toBe(emptyCanvasCue);
    await fireEvent.press(pen());
    expect(queryByText(cue)).toBeNull();
    await touch(50);
    await touch(130);
    await fireEvent.press(eraser());
    await touch(50);
    expect(queryByText(cue)).toBeNull();
    await touch(130);
    expect(getByText(cue)).toBeTruthy();
    expect(eraser().props.accessibilityState.selected).toBe(true);
    await touch(130);
    expect(getByText(cue)).toBeTruthy();

    await fireEvent.press(pen());
    expect(queryByText(cue)).toBeNull();
    await touch(50);
    await fireEvent.press(eraser());
    await touch(50);
    expect(getByText(cue)).toBeTruthy();
    await fireEvent.press(getByLabelText('Quiz mode'));
    expect(queryByText(cue)).toBeNull();
  });

  it.each(['Pen', 'Eraser'] as const)('handles the Pen cue after Clear with %s selected', async (tool) => {
    const { getByLabelText, getByRole, queryByText } = await render(<App />);
    await fireEvent.press(getByLabelText(/^Choose (character|word)$/));
    await fireEvent.press(getByLabelText('Alphabet'));

    const canvas = getByLabelText('Drawing canvas');
    await fireEvent(canvas, 'responderGrant', {
      nativeEvent: { locationX: 50, locationY: 50, touches: [] },
    });
    await fireEvent(canvas, 'responderRelease');
    await fireEvent.press(getByRole('button', { name: tool }));
    await fireEvent.press(getByLabelText('Clear drawing'));

    expect(Boolean(queryByText('Tap Pen to draw'))).toBe(tool === 'Eraser');
    expect(getByRole('button', { name: tool }).props.accessibilityState.selected).toBe(true);
  });

  it('mentions the two-finger swipe only when a template is selected', async () => {
    const { getByLabelText, getByText, queryByText } = await render(<App />);
    const canvas = () => getByLabelText('Drawing canvas');

    expect(getByText('One finger to draw')).toBeTruthy();
    expect(queryByText(/two fingers/i)).toBeNull();
    expect(canvas().props.accessibilityHint).toBe('Use one finger to draw or erase.');

    await fireEvent.press(getByLabelText(/^Choose (character|word)$/));
    await fireEvent.press(getByLabelText('Alphabet'));

    expect(canvas().props.accessibilityHint).toContain('Swipe with two fingers');
  });

  it('starts empty and draws and clears a mark', async () => {
    const { getByLabelText, getAllByTestId, queryAllByTestId } = await render(<App />);
    const canvas = getByLabelText('Drawing canvas');
    const clearButton = getByLabelText('Clear drawing');

    expect(clearButton.props.accessibilityState.disabled).toBe(true);

    await fireEvent(canvas, 'responderGrant', {
      nativeEvent: { locationX: 40, locationY: 50, touches: [] },
    });
    await fireEvent(canvas, 'responderRelease');

    expect(clearButton.props.accessibilityState.disabled).toBe(false);
    expect(getAllByTestId('svg-shape')).toHaveLength(1);

    await fireEvent.press(clearButton);
    expect(getByLabelText('Clear drawing').props.accessibilityState.disabled).toBe(true);
    expect(queryAllByTestId('svg-shape')).toHaveLength(0);
  });

});

describe('flashcards', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('renders the catalog outline for the śa Flashcard', async () => {
    await saveFlashcardStats({ श: { attempts: 1, successes: 0 } });
    const app = await render(<App />);
    await fireEvent.press(app.getByLabelText('Flashcards mode'));
    await waitFor(() => expect(
      app.getByLabelText('Review due cards').props.accessibilityState.disabled,
    ).toBe(false));
    await fireEvent.press(app.getByLabelText('Review due cards'));

    const card = app.getByLabelText('Flashcard character श');
    expect(within(card).getByTestId('flashcard-outline').props.d)
      .toBe(ALPHABET_CHARACTERS.find(({ id }) => id === 'alphabet:śa')?.artwork.outline.path);
  });

  it('starts with due cards and switches to mixed practice when the queue is clear', async () => {
    await AsyncStorage.setItem(
      'flashcard-character-stats',
      JSON.stringify({ अ: { attempts: 1, successes: 0 } }),
    );
    const { getByLabelText, getByTestId } = await render(<App />);
    await fireEvent.press(getByLabelText('Flashcards mode'));
    await waitFor(() => {
      expect(
        getByLabelText('Review due cards').props.accessibilityState.disabled,
      ).toBe(false);
    });

    await fireEvent.press(getByLabelText('Review due cards'));
    expect(getByLabelText('Flashcard character अ')).toBeTruthy();
    expect(
      getByLabelText('Review due cards').props.accessibilityState.selected,
    ).toBe(true);

    await fireEvent.press(getByLabelText('Flashcard option a'));
    await waitFor(() => {
      expect(getByLabelText('Continue mixed practice')).toBeTruthy();
    });
    await fireEvent.press(getByLabelText('Continue mixed practice'));

    expect(getByTestId('flashcard-review-complete')).toBeTruthy();
    expect(
      getByLabelText('Mixed practice').props.accessibilityState.selected,
    ).toBe(true);
  });

  it('keeps Flashcards feedback and Next in a scrollable landscape workspace', async () => {
    const originalWindow = Dimensions.get('window');
    const originalScreen = Dimensions.get('screen');
    const viewport = { ...originalWindow, width: 667, height: 320, fontScale: 1.5 };
    await act(() => Dimensions.set({ window: viewport, screen: viewport }));

    try {
      const { getByLabelText, getByTestId } = await render(<App />);
      await fireEvent.press(getByLabelText('Flashcards mode'));
      const workspace = getByTestId('flashcard-screen');
      const cards = within(workspace);
      const option = cards.getAllByLabelText(/^Flashcard option /)[0];
      await waitFor(() => expect(option.props.accessibilityState.disabled).toBe(false));
      await fireEvent.press(option);

      expect(workspace.props.contentContainerStyle).toBeDefined();
      expect(workspace.props.scrollEnabled).not.toBe(false);
      expect(cards.getByTestId('flashcard-feedback')).toBeTruthy();
      await fireEvent.press(cards.getByLabelText('Next flashcard'));
      expect(cards.queryByTestId('flashcard-feedback')).toBeNull();
    } finally {
      await act(() => Dimensions.set({ window: originalWindow, screen: originalScreen }));
    }
  });

  it('resets the session on re-entry and saves progress after a failed write', async () => {
    const random = jest.spyOn(Math, 'random').mockReturnValue(0);
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const { getByLabelText, getByText, queryByTestId, queryByText } = await render(<App />);
      const answer = getNextFlashcardCharacter(undefined, () => 0);
      await fireEvent.press(getByLabelText('Flashcards mode'));
      const option = () => getByLabelText(`Flashcard option ${answer.transliteration}`);
      await waitFor(() => expect(option().props.accessibilityState.disabled).toBe(false));

      jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('Write unavailable'));
      await fireEvent.press(option());
      const error = 'Flashcard progress could not be saved.';
      await waitFor(() => expect(getByText(error)).toBeTruthy());
      expect(getByText('Success 1')).toBeTruthy();

      await fireEvent.press(getByLabelText('Practice mode'));
      await fireEvent.press(getByLabelText('Flashcards mode'));
      expect(getByText('Success 0')).toBeTruthy();
      expect(queryByTestId('flashcard-feedback')).toBeNull();
      expect(getByText('Correctly identified 1 of 1 times')).toBeTruthy();

      await fireEvent.press(option());
      await waitFor(async () => {
        expect(await loadFlashcardStats()).toMatchObject({
          [answer.letter]: { attempts: 2, successes: 2 },
        });
        expect(queryByText(error)).toBeNull();
      });
    } finally {
      random.mockRestore();
      log.mockRestore();
    }
  });

  it('records answers, locks the choices, and offers the next card', async () => {
    const {
      getAllByLabelText,
      getByLabelText,
      getByTestId,
      getByText,
      queryByLabelText,
    } = await render(<App />);
    const deterministicRandom = jest.spyOn(Math, 'random').mockReturnValue(0);
    await fireEvent.press(getByLabelText('Flashcards mode'));
    deterministicRandom.mockRestore();

    const firstTarget = getNextFlashcardCharacter(undefined, () => 0);
    await waitFor(() => {
      expect(getByTestId('flashcard-screen')).toBeTruthy();
      expect(getAllByLabelText(/^Flashcard option /)).toHaveLength(3);
      expect(
        getByLabelText(`Flashcard option ${firstTarget.transliteration}`).props
          .accessibilityState.disabled,
      ).toBe(false);
    });
    expect(queryByLabelText('Drawing canvas')).toBeNull();
    expect(queryByLabelText('Settings')).toBeTruthy();

    await fireEvent.press(
      getByLabelText(`Flashcard option ${firstTarget.transliteration}`),
    );
    expect(getByTestId('flashcard-feedback').props.children).toBe('Correct!');
    expect(
      getByLabelText(`Flashcard option ${firstTarget.transliteration}`).props
        .accessibilityState.disabled,
    ).toBe(true);
    expect(getByLabelText('Next flashcard')).toBeTruthy();

    const secondTarget = getNextFlashcardCharacter(firstTarget.id, () => 0);
    const nextRandom = jest.spyOn(Math, 'random').mockReturnValue(0);
    await fireEvent.press(getByLabelText('Next flashcard'));
    nextRandom.mockRestore();
    const wrongOption = getFlashcardOptions(secondTarget, () => 0).find(
      ({ letter }) => letter !== secondTarget.letter,
    );
    if (!wrongOption) throw new Error('Expected a flashcard distractor.');
    await fireEvent.press(
      getByLabelText(`Flashcard option ${wrongOption.transliteration}`),
    );

    expect(getByText('Success 1')).toBeTruthy();
    expect(getByText('Failure 1')).toBeTruthy();
    expect(getByTestId('flashcard-feedback').props.children).toContain('Not quite');
    await waitFor(async () => {
      const saved = JSON.parse(
        (await AsyncStorage.getItem('flashcard-character-stats')) ?? '{}',
      ) as Record<
        string,
        {
          attempts: number;
          successes: number;
          reviewLevel: number;
          consecutiveCorrect: number;
          dueAt: string;
        }
      >;
      expect(saved[firstTarget.letter]).toMatchObject({
        attempts: 1,
        successes: 1,
        reviewLevel: 1,
        consecutiveCorrect: 1,
      });
      expect(saved[secondTarget.letter]).toMatchObject({
        attempts: 1,
        successes: 0,
        reviewLevel: 0,
        consecutiveCorrect: 0,
      });
    });
  });
});

describe('appearance settings', () => {
  it('uses landscape animation when Drawing Settings is presented as a sheet', async () => {
    const app = await render(
      <AppSettings
        isLandscape
        inkColor="#27312D"
        penWidth={4}
        appTheme="light"
        preferencesError={null}
        appThemeError={null}
        onInkColorChange={jest.fn()}
        onPenWidthChange={jest.fn()}
        onAppThemeChange={jest.fn()}
      />,
    );
    await fireEvent.press(app.getByLabelText('Settings'));

    const modal = app.getByTestId('app-settings-modal');
    expect(modal.props.animationType).toBe('fade');
    expect(within(modal).getByLabelText('Pen thickness')).toBeTruthy();
  });

  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('restores dark mode and lets the user switch back in settings', async () => {
    await saveAppTheme('dark');
    const {
      getByLabelText,
      getByTestId,
      queryByLabelText,
    } = await render(<App />);

    await waitFor(() => {
      expect(
        StyleSheet.flatten(getByTestId('safe-area-view').props.style).backgroundColor,
      ).toBe('#151B17');
    });
    expect(queryByLabelText('Dark theme')).toBeNull();
    const canvas = getByLabelText('Drawing canvas');
    await fireEvent(canvas, 'responderGrant', {
      nativeEvent: { locationX: 40, locationY: 50, touches: [] },
    });
    await fireEvent(canvas, 'responderRelease');
    expect(getByTestId('svg-shape').props.fill).toBe('#F1F1E9');

    await fireEvent.press(getByLabelText('Settings'));
    expect(getByLabelText('Dark theme').props.accessibilityState.checked).toBe(true);
    await fireEvent.press(getByLabelText('Light theme'));

    await waitFor(async () => {
      expect(
        StyleSheet.flatten(getByTestId('safe-area-view').props.style).backgroundColor,
      ).toBe('#F4EFE4');
      expect(getByTestId('svg-shape').props.fill).toBe('#27312D');
      await expect(loadAppTheme()).resolves.toBe('light');
    });
  });
});

describe('template picker', () => {
  it('keeps the picker full-screen and allows landscape rotation', async () => {
    const { getByLabelText, getByTestId } = await render(<App />);
    await fireEvent.press(getByLabelText(/^Choose (character|word)$/));

    expect(getByTestId('character-picker-modal').props).toMatchObject({
      presentationStyle: 'fullScreen',
      supportedOrientations: [
        'portrait',
        'portrait-upside-down',
        'landscape',
        'landscape-left',
        'landscape-right',
      ],
    });
  });

  describe('Devanāgarī quiz', () => {
    const originalWindow = Dimensions.get('window');
    const originalScreen = Dimensions.get('screen');
    const setViewport = (width: number, height: number) =>
      act(() => {
        const window = { ...originalWindow, width, height };
        Dimensions.set({ window, screen: window });
      });

    afterEach(async () => {
      await act(() => {
        Dimensions.set({ window: originalWindow, screen: originalScreen });
      });
    });

    it('reveals the same Alphabet outline that practice shows', async () => {
      const { getByLabelText, getByTestId, queryByTestId } = await render(<App />);
      await fireEvent.press(getByLabelText(/^Choose (character|word)$/));
      await fireEvent.press(getByLabelText('Alphabet'));
      const canvas = getByLabelText('Drawing canvas');
      await fireEvent(canvas, 'layout', {
        nativeEvent: { layout: { width: 300, height: 500 } },
      });
      const practiceOutline = getByTestId('vector-template-guide');
      const practicePath = within(practiceOutline).getByTestId('svg-root').props.d;

      const random = jest.spyOn(Math, 'random').mockReturnValue(0);
      try {
        await fireEvent.press(getByLabelText('Quiz mode'));
      } finally {
        random.mockRestore();
      }
      await fireEvent(getByLabelText('Drawing canvas'), 'layout', {
        nativeEvent: { layout: { width: 300, height: 500 } },
      });
      expect(queryByTestId('vector-template-guide')).toBeNull();
      await fireEvent.press(getByLabelText('Reveal answer'));
      const quizOutline = getByTestId('vector-template-guide');
      expect(within(quizOutline).getByTestId('svg-root').props.d).toBe(practicePath);
      expect(quizOutline.props.viewBox).toBe(practiceOutline.props.viewBox);
    });

    it('shares prompt history between Next and two-finger swipes', async () => {
      const { getByLabelText, queryByLabelText } = await render(<App />);
      await fireEvent.press(getByLabelText('Quiz mode'));
      const canvas = getByLabelText('Drawing canvas');
      const prompt = () => getByLabelText(/^Quiz prompt:/).props.accessibilityLabel;
      const clearDrawing = () => getByLabelText('Clear drawing').props.accessibilityState.disabled;
      const touches = (pageX: number) => [
        { identifier: 0, pageX, pageY: 50 },
        { identifier: 1, pageX: pageX + 10, pageY: 60 },
      ];
      const swipe = async (direction: 'left' | 'right') => {
        await fireEvent(canvas, 'responderGrant', {
          nativeEvent: { identifier: 0, locationX: 150, locationY: 50, touches: touches(150) },
        });
        await fireEvent(canvas, 'responderStart', { nativeEvent: { touches: touches(150) } });
        const endX = direction === 'left' ? 50 : 250;
        await fireEvent(canvas, 'responderMove', { nativeEvent: { touches: touches(endX) } });
        await fireEvent(canvas, 'responderRelease');
      };

      const first = prompt();
      await fireEvent(canvas, 'responderGrant', {
        nativeEvent: { locationX: 40, locationY: 50, touches: [] },
      });
      await fireEvent(canvas, 'responderRelease');
      await fireEvent.press(getByLabelText('Reveal answer'));

      await swipe('right');
      expect(prompt()).toBe(first);
      expect(clearDrawing()).toBe(false);
      expect(getByLabelText(/^Devanāgarī answer:/)).toBeTruthy();

      await swipe('left');
      const second = prompt();
      expect(second).not.toBe(first);
      expect(clearDrawing()).toBe(true);
      expect(queryByLabelText(/^Devanāgarī answer:/)).toBeNull();

      await fireEvent.press(getByLabelText('Next quiz question'));
      const third = prompt();
      expect(third).not.toBe(second);

      await swipe('right');
      expect(prompt()).toBe(second);
      await swipe('right');
      expect(prompt()).toBe(first);

      await fireEvent.press(getByLabelText('Next quiz question'));
      expect(prompt()).toBe(second);
      await swipe('left');
      expect(prompt()).toBe(third);
      expect(clearDrawing()).toBe(true);
    });

    it('keeps open Quiz Settings available across portrait and narrow/wide landscape layouts', async () => {
      await setViewport(390, 844);
      const { getByLabelText, getByTestId, getByRole, queryByTestId } = await render(<App />);
      await fireEvent.press(getByLabelText('Quiz mode'));
      const canvas = getByLabelText('Drawing canvas');
      await fireEvent(canvas, 'layout', { nativeEvent: { layout: { width: 300, height: 500 } } });
      await fireEvent(canvas, 'responderGrant', {
        nativeEvent: { locationX: 130, locationY: 260, touches: [] },
      });
      await fireEvent(canvas, 'responderRelease');
      await fireEvent.press(getByLabelText('Reveal answer'));
      await fireEvent.press(getByLabelText('Settings'));
      expect(within(getByTestId('app-settings-modal')).getByLabelText('Pen thickness')).toBeTruthy();
      await fireEvent.press(getByLabelText('Blue ink'));

      await setViewport(844, 390);
      expect(queryByTestId('docked-ink-settings')).toBeNull();
      const settings = within(getByTestId('app-settings-modal'));
      expect(settings.getByLabelText('Blue ink').props.accessibilityState.checked).toBe(true);
      expect(getByTestId('vector-template-guide')).toBeTruthy();
      expect(getByTestId('svg-shape')).toBeTruthy();
      expect(getByRole('button', { name: 'Pen' })).toBeTruthy();
      expect(getByRole('button', { name: 'Eraser' })).toBeTruthy();
      expect(getByLabelText('Clear drawing')).toBeTruthy();

      await setViewport(1100, 760);
      expect(queryByTestId('docked-ink-settings')).toBeNull();
      const appearance = within(getByTestId('app-settings-modal'));
      expect(appearance.getByLabelText('Light theme')).toBeTruthy();
      expect(appearance.getByLabelText('Pen thickness')).toBeTruthy();

      await setViewport(390, 844);
      expect(within(getByTestId('app-settings-modal')).getByLabelText('Pen thickness')).toBeTruthy();
      expect(getByLabelText('Blue ink').props.accessibilityState.checked).toBe(true);
      await fireEvent.press(getByLabelText('Done'));
      expect(queryByTestId('app-settings-modal')).toBeNull();
      expect(getByTestId('vector-template-guide')).toBeTruthy();
    });

    it('keeps Settings reachable after closing and switching from Quiz to Flashcards', async () => {
      await setViewport(844, 390);
      const { getByLabelText, getByTestId, queryByTestId } = await render(<App />);
      await fireEvent.press(getByLabelText('Quiz mode'));
      await fireEvent.press(getByLabelText('Settings'));
      expect(getByTestId('app-settings-modal')).toBeTruthy();
      await fireEvent.press(getByLabelText('Done'));

      await fireEvent.press(getByLabelText('Flashcards mode'));
      expect(queryByTestId('app-settings-modal')).toBeNull();

      await fireEvent.press(getByLabelText('Quiz mode'));
      expect(queryByTestId('docked-ink-settings')).toBeNull();
    });

    it.each([
      { width: 300, height: 500 },
      { width: 760, height: 1100 },
    ])('preserves a revealed attempt through rotation from $width × $height', async ({ width, height }) => {
      await setViewport(width, height);
      const { getByLabelText, getByRole, getByTestId, getAllByTestId, queryByTestId } = await render(<App />);
      await fireEvent.press(getByLabelText('Quiz mode'));
      await fireEvent.press(getByLabelText('Settings'));
      await fireEvent.press(getByLabelText('Blue ink'));
      await fireEvent(getByLabelText('Pen thickness'), 'valueChange', 2);
      await fireEvent.press(getByLabelText('Done'));

      const prompt = getByLabelText(/^Quiz prompt:/).props.accessibilityLabel;
      const canvas = getByLabelText('Drawing canvas');
      const resize = (width: number, height: number) =>
        fireEvent(canvas, 'layout', { nativeEvent: { layout: { width, height } } });
      const draw = async () => {
        await fireEvent(canvas, 'responderGrant', {
          nativeEvent: { locationX: width / 2, locationY: height * 0.6, touches: [] },
        });
        await fireEvent(canvas, 'responderRelease');
      };
      const ink = () => getAllByTestId('svg-shape')[0].props;
      const guideHeight = () => getByTestId('vector-template-guide').props.height;

      await resize(width, height);
      expect(queryByTestId('vector-template-guide')).toBeNull();
      await draw();
      const originalInk = ink();

      await setViewport(height, width);
      await resize(height, width);
      expect(queryByTestId('vector-template-guide')).toBeNull();
      const hiddenLandscapeInk = ink();
      await setViewport(width, height);
      await resize(width, height);
      expect(ink().cx).toBeCloseTo(originalInk.cx);
      expect(ink().cy).toBeCloseTo(originalInk.cy);

      await fireEvent.press(getByLabelText('Reveal answer'));
      expect(getByLabelText(/^Devanāgarī answer:/)).toBeTruthy();
      expect(ink()).toMatchObject({ cx: originalInk.cx, cy: originalInk.cy, fill: originalInk.fill });
      const portraitGuideHeight = guideHeight();

      await fireEvent.press(getByRole('button', { name: 'Eraser' }));
      await setViewport(height, width);
      await resize(height, width);
      expect(getByRole('button', { name: 'Eraser' }).props.accessibilityState.selected).toBe(true);
      const besideCanvas = StyleSheet.flatten(getByTestId('writing-body').props.style).flexDirection === 'row';
      expect(StyleSheet.flatten(getByTestId('writing-prompt').props.style).minHeight).toBe(besideCanvas ? 0 : 58);
      expect(getByLabelText(/^Quiz prompt:/).props.accessibilityLabel).toBe(prompt);
      expect(getByLabelText('Retry quiz question')).toBeTruthy();
      expect(ink().cx).toBeCloseTo(hiddenLandscapeInk.cx);
      expect(ink().cy).toBeCloseTo(hiddenLandscapeInk.cy);
      expect(ink().cx).toBeCloseTo(height / 2);
      expect((ink().cy - width / 2) / guideHeight()).toBeCloseTo(
        (originalInk.cy - height / 2) / portraitGuideHeight,
      );
      expect(ink().fill).toBe('#4577A8');

      await fireEvent.press(getByLabelText('Settings'));
      const settings = within(getByTestId('app-settings-modal'));
      expect(settings.getByLabelText('Blue ink').props.accessibilityState.checked).toBe(true);
      expect(settings.getByLabelText('Pen thickness').props.accessibilityValue.now).toBe(2);
      expect(getByTestId('vector-template-guide')).toBeTruthy();
      await fireEvent.press(getByLabelText('Done'));

      await fireEvent.press(getByLabelText('Retry quiz question'));
      expect(getByLabelText(/^Quiz prompt:/).props.accessibilityLabel).toBe(prompt);
      expect(queryByTestId('vector-template-guide')).toBeNull();
      expect(getByLabelText('Clear drawing').props.accessibilityState.disabled).toBe(true);

      await fireEvent.press(getByRole('button', { name: 'Pen' }));
      await setViewport(width, height);
      await resize(width, height);
      await draw();
      await fireEvent.press(getByLabelText('Reveal answer'));
      await fireEvent.press(getByLabelText('Next quiz question'));
      expect(getByLabelText(/^Quiz prompt:/).props.accessibilityLabel).not.toBe(prompt);
      expect(getByLabelText('Reveal answer')).toBeTruthy();
      expect(queryByTestId('vector-template-guide')).toBeNull();
      expect(getByLabelText('Clear drawing').props.accessibilityState.disabled).toBe(true);
    });
  });

  it('switches template sources and updates the canvas guide', async () => {
    const { getByLabelText, getByText, queryByText } = await render(<App />);
    await fireEvent.press(getByLabelText(/^Choose (character|word)$/));
    expect(within(getByLabelText('Template source')).getAllByRole('radio')
      .map(({ props }) => props.accessibilityLabel))
      .toEqual(['Alphabet', 'Mātrā', 'Virāma', 'Saṃyuktākṣara', 'Words']);
    expect(getByText('Choose an alphabet character to trace')).toBeTruthy();
    await fireEvent.press(getByLabelText('Words'));

    expect(queryByText('Choose a template')).toBeNull();
    expect(getByLabelText('Selected word: ahiṃsā, अहिंसा')).toBeTruthy();
    await fireEvent(getByLabelText('Drawing canvas'), 'layout', {
      nativeEvent: { layout: { width: 800, height: 600, x: 0, y: 0 } },
    });
    expect(getByLabelText(/^Selected (character|word): ahiṃsā,/)).toBeTruthy();

    await fireEvent.press(getByLabelText(/^Choose (character|word)$/));
    expect(getByText('Choose a Sanskrit word to trace')).toBeTruthy();
    expect(getByLabelText('ahiṃsā, अहिंसा').props.accessibilityState.checked).toBe(true);
  });

  it('keeps ink for the current template and clears it immediately for a different template', async () => {
    const { getByLabelText, getByText, queryByText } = await render(<App />);
    const choose = async (label: string) => {
      await fireEvent.press(getByLabelText(/^Choose (character|word)$/));
      await fireEvent.press(getByLabelText(label));
    };
    await choose('a, अ');
    const canvas = getByLabelText('Drawing canvas');
    await fireEvent(canvas, 'responderGrant', {
      nativeEvent: { locationX: 30, locationY: 40, touches: [] },
    });
    await fireEvent(canvas, 'responderRelease');

    await choose('a, अ');
    expect(getByLabelText('Selected character: a, अ')).toBeTruthy();
    expect(getByLabelText('Clear drawing').props.accessibilityState.disabled).toBe(false);

    await choose('ā, आ');
    expect(queryByText('Change template?')).toBeNull();
    expect(getByLabelText('Selected character: ā, आ')).toBeTruthy();
    expect(getByLabelText('Clear drawing').props.accessibilityState.disabled).toBe(true);
  });

  it('swipes through a lesson and clears ink without prompting', async () => {
    const { getByLabelText, getByText, queryByText } = await render(<App />);
    await fireEvent.press(getByLabelText(/^Choose (character|word)$/));
    await fireEvent.press(getByLabelText('Saṃyuktākṣara'));
    await fireEvent.press(getByLabelText(/^Choose (character|word)$/));
    await fireEvent.press(getByLabelText('Lesson 2, Conjuncts involving र (ra)'));

    expect(getByLabelText('Selected character: kra, क्र')).toBeTruthy();
    await fireEvent(getByLabelText('Drawing canvas'), 'layout', {
      nativeEvent: { layout: { width: 800, height: 600, x: 0, y: 0 } },
    });
    expect(getByLabelText(/^Selected (character|word): kra,/)).toBeTruthy();

    const canvas = getByLabelText('Drawing canvas');
    const swipe = async (pageX: number) => {
      const touches = (x: number) => [
        { identifier: 0, pageX: x, pageY: 50 },
        { identifier: 1, pageX: x + 10, pageY: 60 },
      ];
      await fireEvent(canvas, 'responderGrant', {
        nativeEvent: { identifier: 0, locationX: 150, locationY: 50, touches: touches(150) },
      });
      await fireEvent(canvas, 'responderStart', { nativeEvent: { touches: touches(150) } });
      await fireEvent(canvas, 'responderMove', { nativeEvent: { touches: touches(pageX) } });
      await fireEvent(canvas, 'responderMove', { nativeEvent: { touches: touches(pageX) } });
      await fireEvent(canvas, 'responderRelease');
    };
    const draw = async () => {
      await fireEvent(canvas, 'responderGrant', {
        nativeEvent: { locationX: 30, locationY: 40, touches: [] },
      });
      await fireEvent(canvas, 'responderRelease');
      expect(getByLabelText('Clear drawing').props.accessibilityState.disabled).toBe(false);
    };
    await draw();
    await swipe(50);
    expect(queryByText('Change template?')).toBeNull();
    expect(getByLabelText(/^Selected (character|word): gra,/)).toBeTruthy();
    expect(getByLabelText('Clear drawing').props.accessibilityState.disabled).toBe(true);

    await draw();
    await swipe(250);
    expect(queryByText('Change template?')).toBeNull();
    expect(getByLabelText(/^Selected (character|word): kra,/)).toBeTruthy();
    expect(getByLabelText('Clear drawing').props.accessibilityState.disabled).toBe(true);
    await swipe(250);
    expect(getByLabelText(/^Selected (character|word): rma,/)).toBeTruthy();
    await swipe(50);
    expect(getByLabelText(/^Selected (character|word): kra,/)).toBeTruthy();
  });

  it('cancels a Guided Tracing swipe when the native responder reports a partial lift', async () => {
    const { getByLabelText, getByText } = await render(<App />);
    await fireEvent.press(getByLabelText(/^Choose (character|word)$/));
    await fireEvent.press(getByLabelText('Alphabet'));
    const canvas = getByLabelText('Drawing canvas');
    const fingers = (pageX: number) => [
      { identifier: 0, pageX, pageY: 50 },
      { identifier: 1, pageX: pageX + 10, pageY: 50 },
    ];
    const contacts = fingers(150);
    await fireEvent(canvas, 'responderGrant', {
      nativeEvent: { ...contacts[0], locationX: 150, locationY: 50, touches: contacts.slice(0, 1) },
    });
    await fireEvent(canvas, 'responderStart', { nativeEvent: { touches: contacts } });
    await fireEvent(canvas, 'responderEnd', { nativeEvent: { touches: contacts.slice(0, 1) } });
    await fireEvent(canvas, 'responderMove', { nativeEvent: { touches: fingers(50) } });
    await fireEvent(canvas, 'responderRelease');
    expect(getByLabelText(/^Selected (character|word): a,/)).toBeTruthy();
    expect(getByLabelText('Clear drawing').props.accessibilityState.disabled).toBe(true);
  });

  it('adapts picker navigation to a landscape layout', async () => {
    const { getByLabelText, getAllByTestId, getByTestId } = await render(<App />);

    await fireEvent.press(getByLabelText(/^Choose (character|word)$/));
    const safeAreas = getAllByTestId('safe-area-view');
    await fireEvent(safeAreas[safeAreas.length - 1], 'layout', {
      nativeEvent: { layout: { width: 844, height: 390, x: 0, y: 0 } },
    });
    expect(StyleSheet.flatten(getByTestId('character-picker-body').props.style).flexDirection).toBe(
      'row',
    );
    expect(getByLabelText('Alphabet')).toBeTruthy();
    expect(getByLabelText('Words')).toBeTruthy();
  });
});

// Contrast is evaluated from the rendered label and its nearest painted ancestor,
// not a second copy of the theme's expected hex values.
describe('readable secondary text', () => {
  type Node = ReturnType<ReturnType<typeof within>['getByText']>;
  const channels = (hex: string) => {
    if (!/^#[\da-f]{6}$/i.test(hex)) throw new Error(`Expected opaque sRGB colour: ${hex}`);
    return [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255);
  };
  const luminance = (hex: string) => channels(hex).reduce((sum, value, index) => {
    const linear = value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    return sum + linear * [0.2126, 0.7152, 0.0722][index];
  }, 0);
  const contrast = (label: Node) => {
    const foreground = StyleSheet.flatten(label.props.style).color;
    let ancestor: Node | null = label;
    let background: string | undefined;
    while (ancestor && !background) {
      background = StyleSheet.flatten(ancestor.props.style)?.backgroundColor;
      ancestor = ancestor.parent;
    }
    if (!background) throw new Error('Label has no painted background');
    const [dark, light] = [luminance(foreground), luminance(background)].sort((a, b) => a - b);
    return (light + 0.05) / (dark + 0.05);
  };

  beforeEach(async () => { await AsyncStorage.clear(); });

  it.each(['light', 'dark'] as const)('keeps enabled activity and template labels readable in %s mode', async (theme) => {
    await saveAppTheme(theme);
    const app = await render(<App />);
    await waitFor(() => expect(StyleSheet.flatten(app.getByTestId('safe-area-view').props.style).backgroundColor)
      .toBe(theme === 'dark' ? '#151B17' : '#F4EFE4'));
    for (const text of ['Practice', 'Quiz', 'Flashcards', 'Choose character']) {
      expect(contrast(app.getByText(text))).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(['light', 'dark'] as const)('keeps picker context, selected and unselected transliterations and components readable in %s mode', async (theme) => {
    await saveAppTheme(theme);
    const app = await render(<App />);
    await waitFor(() => expect(StyleSheet.flatten(app.getByTestId('safe-area-view').props.style).backgroundColor)
      .toBe(theme === 'dark' ? '#151B17' : '#F4EFE4'));
    await fireEvent.press(app.getByLabelText(/^Choose (character|word)$/));
    expect(contrast(app.getByText('Choose an alphabet character to trace'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(app.getByText('Words'))).toBeGreaterThanOrEqual(4.5);
    await fireEvent.press(app.getByLabelText('Saṃyuktākṣara'));
    await fireEvent.press(app.getByLabelText(/^Choose (character|word)$/));
    const picker = within(app.getByTestId('character-picker-modal'));
    for (const label of ['kṣa', 'kta', 'क् + ष', 'क् + त', 'LESSON 1', 'LESSON 2']) {
      expect(contrast(picker.getByText(label))).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(['light', 'dark'] as const)('keeps Flashcard recognition statistics readable in %s mode', async (theme) => {
    await saveAppTheme(theme);
    const app = await render(<App />);
    await waitFor(() => expect(StyleSheet.flatten(app.getByTestId('safe-area-view').props.style).backgroundColor)
      .toBe(theme === 'dark' ? '#151B17' : '#F4EFE4'));
    await fireEvent.press(app.getByLabelText('Flashcards mode'));
    const stats = await app.findByText(/Correctly identified/);
    expect(contrast(stats)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('shared workspace control groups', () => {
  beforeEach(async () => { await AsyncStorage.clear(); });

  it.each([
    { width: 320, height: 568, fontScale: 1 },
    { width: 320, height: 568, fontScale: 2 },
    { width: 844, height: 390, fontScale: 1 },
    { width: 844, height: 390, fontScale: 2 },
  ])('centres the Quiz vector in a matching prompt line box at $width / $fontScale', async (size) => {
    const window = Dimensions.get('window'); const screen = Dimensions.get('screen');
    await act(() => Dimensions.set({ window: { ...window, ...size }, screen: { ...screen, ...size } }));
    try {
      const app = await render(<App />);
      await fireEvent.press(app.getByLabelText('Quiz mode'));
      await fireEvent.press(app.getByLabelText('Reveal answer'));
      const prompt = StyleSheet.flatten(app.getByTestId('quiz-prompt').props.style);
      const answer = StyleSheet.flatten(app.getByLabelText(/^Devanāgarī answer:/).props.style);
      expect(answer.height).toBe(prompt.lineHeight * size.fontScale);
      expect(prompt.includeFontPadding).toBe(false);
      expect(StyleSheet.flatten(app.getByTestId('quiz-character-pair').props.style).alignItems).toBe('center');
    } finally { await act(() => Dimensions.set({ window, screen })); }
  });

  it.each([
    { width: 320, height: 568, fontScale: 1 },
    { width: 320, height: 568, fontScale: 2 },
    { width: 844, height: 390, fontScale: 1 },
    { width: 844, height: 390, fontScale: 2 },
  ])('places stroke order by orientation at $width × $height, font scale $fontScale', async (size) => {
    const window = Dimensions.get('window');
    const screen = Dimensions.get('screen');
    await act(() => Dimensions.set({ window: { ...window, ...size }, screen: { ...screen, ...size } }));
    try {
      const app = await render(<App />);
      await fireEvent.press(app.getByLabelText(/^Choose (character|word)$/));
      await fireEvent.press(app.getByLabelText('a, अ'));
      const tools = within(app.getByTestId('tracer-tools'));
      const sidebar = within(app.getByTestId('workspace-controls'));
      const isLandscape = size.width > size.height;
      expect((isLandscape ? sidebar : tools).getByLabelText('Stroke order')).toBeTruthy();
      expect((isLandscape ? tools : sidebar).queryByLabelText('Stroke order')).toBeNull();
      for (const label of ['Pen', 'Eraser']) expect(tools.getByRole('button', { name: label })).toBeTruthy();
      const canvas = app.getByLabelText('Drawing canvas');
      await fireEvent(canvas, 'layout', { nativeEvent: { layout: { width: 250, height: 180 } } });
      await fireEvent(canvas, 'responderGrant', { nativeEvent: { locationX: 30, locationY: 40, touches: [] } });
      await fireEvent(canvas, 'responderRelease');
      await fireEvent(app.getByLabelText('Stroke order'), 'valueChange', false);
      expect(within(canvas).getByTestId('svg-shape').props).toMatchObject({ cx: 30, cy: 40 });
      expect(app.queryByTestId('stroke-order-path')).toBeNull();
      await fireEvent.press(tools.getByRole('button', { name: 'Eraser' }));
      await fireEvent.press(tools.getByLabelText('Clear drawing'));
      expect(app.getByText('Tap Pen to draw')).toBeTruthy();
    } finally { await act(() => Dimensions.set({ window, screen })); }
  });

  it.each([1, 2])('reserves space for the landscape Stroke order label at font scale %s', async (fontScale) => {
    const window = Dimensions.get('window'); const screen = Dimensions.get('screen');
    const landscape = { ...window, width: 844, height: 390, fontScale };
    await act(() => Dimensions.set({ window: landscape, screen: landscape }));
    try {
      const app = await render(<App />);
      await fireEvent.press(app.getByLabelText(/^Choose (character|word)$/));
      await fireEvent.press(app.getByLabelText('a, अ'));
      const row = app.getByText('Stroke order').parent;
      expect(StyleSheet.flatten(row?.props.style).minWidth ?? 0).toBeGreaterThanOrEqual(150);
      if (fontScale === 2) {
        expect(StyleSheet.flatten(app.getByTestId('tracer-tools').props.style).flexDirection).toBe('column');
      }
    } finally { await act(() => Dimensions.set({ window, screen })); }
  });

  it.each([
    { width: 320, height: 568, fontScale: 1 },
    { width: 320, height: 568, fontScale: 2 },
    { width: 844, height: 390, fontScale: 1 },
    { width: 844, height: 390, fontScale: 2 },
  ])('reserves the answer beside the Quiz prompt before Reveal at $width / $fontScale', async (size) => {
    const window = Dimensions.get('window'); const screen = Dimensions.get('screen');
    await act(() => Dimensions.set({ window: { ...window, ...size }, screen: { ...screen, ...size } }));
    try {
      const app = await render(<App />);
      await fireEvent.press(app.getByLabelText('Quiz mode'));
      const pair = app.getByTestId('quiz-character-pair');
      expect(StyleSheet.flatten(pair.props.style).flexDirection).toBe('row');
      const reserved = app.getByTestId('quiz-answer-slot', { includeHiddenElements: true });
      const beforeStyle = StyleSheet.flatten(reserved.props.style);
      expect(beforeStyle.opacity).toBe(0);
      expect(app.queryByLabelText(/^Devanāgarī answer:/)).toBeNull();
      expect(within(pair).getByTestId('quiz-prompt')).toBeTruthy();
      await fireEvent.press(app.getByLabelText('Reveal answer'));
      expect(within(pair).getByLabelText(/^Devanāgarī answer:/)).toBeTruthy();
      const { opacity: beforeOpacity, ...beforeGeometry } = beforeStyle;
      const { opacity: afterOpacity, ...afterGeometry } = StyleSheet.flatten(app.getByTestId('quiz-answer-slot', { includeHiddenElements: true }).props.style);
      expect(beforeOpacity).toBe(0); expect(afterOpacity).toBe(1);
      expect(afterGeometry).toEqual(beforeGeometry);
      expect(app.getByText('Write in Devanāgarī')).toBeTruthy();
      await fireEvent.press(app.getByLabelText('Retry quiz question'));
      expect(app.queryByLabelText(/^Devanāgarī answer:/)).toBeNull();
    } finally { await act(() => Dimensions.set({ window, screen })); }
  });

  it.each([
    { width: 320, height: 568, fontScale: 1 },
    { width: 320, height: 568, fontScale: 2 },
    { width: 844, height: 390, fontScale: 1 },
    { width: 844, height: 390, fontScale: 2 },
  ])('keeps compact drawing buttons readable without a Pen summary at $width / $fontScale', async (size) => {
    const window = Dimensions.get('window'); const screen = Dimensions.get('screen');
    await act(() => Dimensions.set({ window: { ...window, ...size }, screen: { ...screen, ...size } }));
    try {
      const app = await render(<App />);
      for (const mode of ['Practice', 'Quiz']) {
        await fireEvent.press(app.getByLabelText(`${mode} mode`));
        expect(StyleSheet.flatten(app.getByTestId('tracer-tools').props.style).minHeight ?? 0).toBe(0);
        const tools = within(app.getByTestId('tracer-tools'));
        const pen = tools.getByRole('button', { name: 'Pen' });
        const eraser = tools.getByRole('button', { name: 'Eraser' });
        const clear = tools.getByLabelText('Clear drawing');
        const row = StyleSheet.flatten(app.getByTestId('tracer-tool-row').props.style);
        expect(row.alignItems).toBe('stretch');
        for (const button of [pen, eraser, clear]) {
          const grow = StyleSheet.flatten(button.props.style).flexGrow;
          // Rows fill their weighted slots; stacked tools retain intrinsic height.
          if (row.flexDirection === 'column') expect(grow).toBe(0);
          else expect(grow).toBeGreaterThan(0);
          expect(StyleSheet.flatten(button.props.style).minHeight).toBeGreaterThanOrEqual(48);
        }
        expect(within(pen).queryByTestId('pen-settings-indicator')).toBeNull();
      }
    } finally { await act(() => Dimensions.set({ window, screen })); }
  });

  it('provides Previous beside Reveal/Retry and Next, preserving history while starting fresh drawings', async () => {
    const app = await render(<App />);
    await fireEvent.press(app.getByLabelText('Quiz mode'));
    const prompt = within(app.getByTestId('writing-prompt'));
    expect(prompt.getByLabelText('Previous quiz question').props.accessibilityState.disabled).toBe(true);
    const first = app.getByTestId('quiz-prompt').props.accessibilityLabel;
    await fireEvent.press(prompt.getByLabelText('Next quiz question'));
    const canvas = app.getByLabelText('Drawing canvas');
    await fireEvent(canvas, 'layout', { nativeEvent: { layout: { width: 250, height: 180 } } });
    await fireEvent(canvas, 'responderGrant', { nativeEvent: { locationX: 60, locationY: 50, touches: [] } });
    await fireEvent(canvas, 'responderRelease');
    await fireEvent.press(prompt.getByLabelText('Reveal answer'));
    expect(prompt.getByLabelText('Retry quiz question')).toBeTruthy();
    await fireEvent.press(prompt.getByLabelText('Previous quiz question'));
    expect(app.getByTestId('quiz-prompt').props.accessibilityLabel).toBe(first);
    expect(within(canvas).queryByTestId('svg-shape')).toBeNull();
    expect(prompt.queryByLabelText(/^Devanāgarī answer:/)).toBeNull();
    expect(prompt.getByLabelText('Reveal answer')).toBeTruthy();
    expect(prompt.getByLabelText('Previous quiz question').props.accessibilityState.disabled).toBe(true);
  });

  it.each([1, 2])('preserves Quiz Reveal and completed ink through workspace rotation at font scale %s', async (fontScale) => {
    const window = Dimensions.get('window'); const screen = Dimensions.get('screen');
    const portrait = { ...window, width: 390, height: 844, fontScale };
    await act(() => Dimensions.set({ window: portrait, screen: portrait }));
    try {
      const app = await render(<App />);
      await fireEvent.press(app.getByLabelText('Quiz mode'));
      const prompt = app.getByTestId('quiz-prompt').props.accessibilityLabel;
      const canvas = app.getByLabelText('Drawing canvas');
      await fireEvent(canvas, 'layout', { nativeEvent: { layout: { width: 360, height: 640 } } });
      await fireEvent(canvas, 'responderGrant', { nativeEvent: { locationX: 180, locationY: 320, touches: [] } });
      await fireEvent(canvas, 'responderRelease');
      await fireEvent.press(app.getByLabelText('Reveal answer'));
      const guideHeight = app.getByTestId('vector-template-guide').props.height;
      await fireEvent(canvas, 'responderGrant', { nativeEvent: { locationX: 180, locationY: 320 + guideHeight / 4, touches: [] } });
      await fireEvent(canvas, 'responderRelease');
      const landscape = { ...window, width: 844, height: 390, fontScale };
      await act(() => Dimensions.set({ window: landscape, screen: landscape }));
      await fireEvent(canvas, 'layout', { nativeEvent: { layout: { width: 640, height: 360 } } });
      const marks = within(canvas).getAllByTestId('svg-shape');
      expect(marks).toHaveLength(2);
      expect(marks[0].props.cx).toBeCloseTo(320);
      expect(marks[0].props.cy).toBeCloseTo(180);
      expect(marks[1].props.cy).toBeCloseTo(180 + app.getByTestId('vector-template-guide').props.height / 4);
      expect(app.getByTestId('quiz-prompt').props.accessibilityLabel).toBe(prompt);
      expect(app.getByLabelText('Retry quiz question')).toBeTruthy();
      const tools = within(app.getByTestId('tracer-tools'));
      expect(tools.getByRole('button', { name: 'Pen' })).toBeTruthy();
      expect(tools.getByRole('button', { name: 'Eraser' })).toBeTruthy();
      expect(tools.getByLabelText('Clear drawing').props.accessibilityState.disabled).toBe(false);
      expect(tools.queryByLabelText('Stroke order')).toBeNull();
    } finally { await act(() => Dimensions.set({ window, screen })); }
  });

  it('reflows activity choices for enlarged text instead of squeezing labels into a horizontal row', async () => {
    const window = Dimensions.get('window'); const screen = Dimensions.get('screen');
    const size = { ...window, width: 320, height: 568, fontScale: 2 };
    await act(() => Dimensions.set({ window: size, screen: size }));
    try {
      const app = await render(<App />);
      let choices = app.getByLabelText('Practice mode').parent;
      while (choices && choices.props.accessibilityRole !== 'tablist') choices = choices.parent;
      if (!choices) throw new Error('Activity choices must be grouped');
      expect(StyleSheet.flatten(choices.props.style).flexDirection).toBe('row');
      expect(StyleSheet.flatten(choices.props.style).flexWrap).toBe('wrap');
      for (const mode of ['Practice', 'Quiz', 'Flashcards']) {
        const button = within(choices).getByLabelText(`${mode} mode`);
        expect(StyleSheet.flatten(button.props.style).minHeight).toBeGreaterThanOrEqual(48);
        expect(within(button).getByText(mode).props.numberOfLines).toBeUndefined();
        await fireEvent.press(button);
        expect(button.props.accessibilityState.selected).toBe(true);
      }
    } finally { await act(() => Dimensions.set({ window, screen })); }
  });
});


describe('Quiz answer accessibility', () => {
  beforeEach(async () => { await AsyncStorage.clear(); });

  it('names the revealed form from its own template without leaking answers after navigation', async () => {
    const app = await render(<App />);
    await fireEvent.press(app.getByLabelText('Choose character'));
    await fireEvent.press(app.getByLabelText('a, अ'));
    await fireEvent.press(app.getByLabelText('Quiz mode'));
    const character = () => {
      const romanisation = app.getByLabelText(/^Quiz prompt:/).props.accessibilityLabel.replace('Quiz prompt: ', '');
      const entry = ALPHABET_CHARACTERS.find((template) => template.transliteration === romanisation);
      if (!entry) throw new Error('Quiz prompt must use its own Alphabet template');
      return entry;
    };
    const hiddenAnswer = () => {
      const slot = app.getByTestId('quiz-answer-slot', { includeHiddenElements: true });
      expect(slot.props.accessibilityLabel).toBeUndefined();
      expect(slot.props.accessible).toBe(false);
      expect(slot.props.accessibilityElementsHidden).toBe(true);
      expect(slot.props.importantForAccessibility).toBe('no-hide-descendants');
      expect(app.queryByTestId('character-preview-vector', { includeHiddenElements: true })).toBeNull();
      expect(app.queryByLabelText(new RegExp(character().letter), { includeHiddenElements: true })).toBeNull();
    };
    hiddenAnswer();
    for (const action of ['Retry quiz question', 'Next quiz question', 'Previous quiz question']) {
      const expected = character();
      await fireEvent.press(app.getByLabelText('Reveal answer'));
      const answer = app.getByLabelText(`Devanāgarī answer: ${expected.letter}, ${expected.transliteration}`);
      expect(answer.props.accessible).toBe(true);
      expect(answer.props.accessibilityElementsHidden).toBe(false);
      await fireEvent.press(app.getByLabelText(action));
      hiddenAnswer();
    }
  });
});
