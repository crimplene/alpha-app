// Runtime validation coverage for drawing, templates, and orientation behavior.
import { act, fireEvent, render, waitFor, within } from '@testing-library/react-native';
import { AppState, Dimensions, StyleSheet, type AppStateStatus } from 'react-native';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import * as mockReact from 'react';
import type { PropsWithChildren } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../test-support/TestApp';
import { DrawingSettings } from '../DrawingSettings';
import { getCanvasFrame, getInkWidth } from '../tracerGeometry';
import { getFlashcardOptions, getNextFlashcardCharacter } from '../characterQuestions';
import { getFlashcardReview } from '../flashcardReview';
import { getNextQuizCharacter } from '../WritingQuiz';
import { loadDrawingPreferences } from '../drawingPreferences';
import {
  INCORRECT_RETRY_DELAY_MS,
  loadFlashcardStats,
  recordFlashcardAttempt,
  saveFlashcardStats,
} from '../flashcardStats';
import { loadAppTheme, saveAppTheme } from '../appearancePreferences';
import { ALPHABET_CHARACTERS, CHARACTER_SOURCES, getActiveCharacterGroups, getCharacterTemplate, getLessonGroups, resolveTemplateSelection } from '../characterCatalog';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('react-native-safe-area-context', () => {
  const SafeAreaView = ({ children, ...props }: PropsWithChildren<Record<string, unknown>>) =>
    mockReact.createElement(
      'safe-area-view',
      { ...props, testID: 'safe-area-view' },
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

  it('ignores stored preferences that are not valid drawing options', async () => {
    await AsyncStorage.setItem(
      'drawing-preferences',
      JSON.stringify({ inkColor: '#ffffff', penWidth: 3 }),
    );

    await expect(loadDrawingPreferences()).resolves.toEqual({});
  });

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
      getCharacterTemplate('matras:kḹ')!,
      getCharacterTemplate('samyuktakshara:stra')!,
    ];

    for (const canvasSize of canvasSizes) {
      for (const { artwork } of guides) {
        const { fontSize } = getCanvasFrame(canvasSize, artwork);
        expect(fontSize).toBeGreaterThan(0);
        expect(fontSize * 1.2).toBeLessThanOrEqual(canvasSize.height * 0.75);
      }
    }
  });

  const wordGuides = getLessonGroups('words').flatMap(({ title, characters }, lesson) =>
    characters.map((template) => ({ ...template, title, lesson })),
  );

  it.each(wordGuides)('fits the full $letter guide in portrait and landscape', async ({
    artwork, letter, transliteration, title, lesson,
  }) => {
    const { getByLabelText } = await render(<App />);
    const openPicker = () => fireEvent.press(getByLabelText('Choose Sanskrit character template'));
    await openPicker();
    await fireEvent.press(getByLabelText('Words'));
    await openPicker();
    if (lesson !== 0) {
      await fireEvent.press(getByLabelText(`Lesson ${lesson + 1}, ${title}`));
      await openPicker();
    }
    await fireEvent.press(getByLabelText(`${transliteration}, ${letter}`));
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
    }
  });

  it.each(['alphabet', 'virama'] as const)('supplies a vector guide for every %s template', (source) => {
    const templates = getActiveCharacterGroups(source, 0)
      .flatMap(({ characters }) => characters);
    expect(templates.length).toBeGreaterThan(0);
    for (const { artwork } of templates) {
      expect(artwork).toMatchObject({
        kind: 'vector',
        outline: { path: expect.stringMatching(/^M/) },
      });
      expect(artwork.kind === 'vector' && artwork.outline.aspectRatio).toBeGreaterThan(0);
    }
  });

  it('assigns a unique template ID across every character set and lesson', () => {
    const templates = Object.values(CHARACTER_SOURCES).flatMap(({ groups }) =>
      groups.flatMap(({ characters }) => characters),
    );
    const ids = templates.map(({ id }) => id);
    expect(ids.every(Boolean)).toBe(true);
    expect(new Set(ids).size).toBe(templates.length);
  });

  it('shows distinct guides for the same display text in different sets', async () => {
    const virama = getActiveCharacterGroups('virama', 0)[0].characters[0];
    const displayText = jest.replaceProperty(virama, 'letter', 'क');
    try {
      const { getByLabelText, getByTestId } = await render(<App />);
      const openPicker = () => fireEvent.press(getByLabelText('Choose Sanskrit character template'));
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

  it('finds the same template after changing its display text, outline, and lesson', () => {
    const [firstLesson, secondLesson] = getLessonGroups('samyuktakshara');
    const [original, ...remaining] = firstLesson.characters;
    const revised = {
      ...original,
      letter: 'क्ष्',
      artwork: { kind: 'vector' as const, outline: { aspectRatio: 1, path: 'M0 0 L10 10' } },
    };
    const first = jest.replaceProperty(firstLesson, 'characters', remaining);
    const second = jest.replaceProperty(secondLesson, 'characters', [...secondLesson.characters, revised]);
    try {
      expect(getCharacterTemplate(original.id)).toMatchObject({
        letter: 'क्ष्',
        artwork: { kind: 'vector' as const, outline: { aspectRatio: 1, path: 'M0 0 L10 10' } },
      });
      expect(resolveTemplateSelection(original.id)).toMatchObject({ source: 'samyuktakshara', lesson: 1 });
    } finally {
      second.restore();
      first.restore();
    }
  });

  it('fits the complete Virāma kh outline and keeps ink aligned with its mark on resize', async () => {
    const { getByLabelText } = await render(<App />);
    await fireEvent.press(getByLabelText('Choose Sanskrit character template'));
    await fireEvent.press(getByLabelText('Virāma'));
    await fireEvent.press(getByLabelText('Choose Sanskrit character template'));
    await fireEvent.press(getByLabelText('kh, ख्'));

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
      expect(within(canvas).getByText('kh')).toBeTruthy();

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

  it.each(ALPHABET_CHARACTERS)(
    'shows the $letter Alphabet guide and accepts ink in Guided Tracing',
    async ({ letter, transliteration, artwork }) => {
      const { getByLabelText } = await render(<App />);
      await fireEvent.press(getByLabelText('Choose Sanskrit character template'));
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

  it.each(CHARACTER_SOURCES.virama.groups.flatMap(({ characters }) => characters))(
    'fits the complete $letter guide on phone and tablet canvases',
    async ({ letter, transliteration, artwork }) => {
      const { getByLabelText } = await render(<App />);
      await fireEvent.press(getByLabelText('Choose Sanskrit character template'));
      await fireEvent.press(getByLabelText('Virāma'));
      await fireEvent.press(getByLabelText('Choose Sanskrit character template'));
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
    await fireEvent.press(getByLabelText('Choose Sanskrit character template'));
    await fireEvent.press(getByLabelText('Alphabet'));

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
    const openPicker = () => fireEvent.press(getByLabelText('Choose Sanskrit character template'));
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
    { guide: 'Words' },
    { guide: 'no guide' },
  ])('keeps ink aligned through repeated rotations with $guide', async ({ guide }) => {
    const { getByLabelText, getByRole, getByTestId, queryByTestId } = await render(<App />);
    if (guide !== 'no guide') {
      await fireEvent.press(getByLabelText('Choose Sanskrit character template'));
      await fireEvent.press(getByLabelText(guide));
    }

    const canvas = getByLabelText('Drawing canvas');
    const resize = (width: number, height: number) =>
      fireEvent(canvas, 'layout', { nativeEvent: { layout: { width, height } } });
    const touch = async (locationX: number, locationY: number) => {
      await fireEvent(canvas, 'responderGrant', { nativeEvent: { locationX, locationY, touches: [] } });
      await fireEvent(canvas, 'responderRelease');
    };

    await resize(300, 500);
    const guideScale = (shortSide: number) => {
      if (guide === 'Words') return getByTestId('vector-template-guide').props.height;
      if (guide === 'Mātrā') return StyleSheet.flatten(within(canvas).getByText('का').props.style).fontSize;
      return shortSide;
    };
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

  it('switches from Practice to Quiz immediately and clears the previous drawing', async () => {
    const { getByLabelText, queryByText } = await render(<App />);
    await fireEvent.press(getByLabelText('Choose Sanskrit character template'));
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
    expect(getByLabelText('Clear drawing').props.accessibilityState.disabled).toBe(true);

    await fireEvent.press(getByLabelText('Practice mode'));
    expect(queryByText('क्')).toBeTruthy();
  });

  it('toggles authored stroke order without clearing ink and restores the choice on relaunch', async () => {
    const selectAuthoredTemplate = async (app: Awaited<ReturnType<typeof render>>) => {
      await fireEvent.press(app.getByLabelText('Choose Sanskrit character template'));
      await fireEvent.press(app.getByLabelText('ṭa, ट'));
      const canvas = app.getByLabelText('Drawing canvas');
      await fireEvent(canvas, 'layout', { nativeEvent: { layout: { width: 300, height: 500 } } });
      return canvas;
    };

    const app = await render(<App />);
    expect(app.queryByLabelText('Stroke order')).toBeNull();
    const canvas = await selectAuthoredTemplate(app);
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
    await fireEvent.press(getByLabelText('Ink and pen settings'));

    await waitFor(() => {
      expect(getByLabelText('Blue ink').props.accessibilityState.checked).toBe(true);
      expect(getByLabelText('Pen thickness').props.accessibilityValue.now).toBe(2);
    });
    expect(getByTestId('ink-settings-modal')).toBeTruthy();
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
      await fireEvent.press(getByLabelText('Ink and pen settings'));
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
      await fireEvent.press(app.getByLabelText('Ink and pen settings'));
      await fireEvent.press(app.getByLabelText('Blue ink'));
      await waitFor(() => expect(writes.some((value) => value.includes('#4577A8'))).toBe(true));
      await fireEvent.press(app.getByLabelText('Red ink'));
      expect(writes.some((value) => value.includes('#C45B4D'))).toBe(false);
      await app.unmount();

      const relaunched = await render(<App />);
      await act(() => finishFirstWrite());
      await fireEvent.press(relaunched.getByLabelText('Ink and pen settings'));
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

    await fireEvent.press(app.getByLabelText('Ink and pen settings'));
    await fireEvent.press(app.getByLabelText('Blue ink'));
    await waitFor(async () => {
      expect(await AsyncStorage.getItem('drawing-preferences')).toBe(
        JSON.stringify({ inkColor: '#4577A8', penWidth: 4, showStrokeOrder: true }),
      );
    });
    await app.unmount();

    const relaunched = await render(<App />);
    await fireEvent.press(relaunched.getByLabelText('Ink and pen settings'));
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

      await fireEvent.press(getByLabelText('Ink and pen settings'));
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
      await fireEvent.press(getByLabelText('Ink and pen settings'));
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
    await fireEvent.press(getByLabelText('Ink and pen settings'));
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
      expect(StyleSheet.flatten(controls.props.style).maxHeight).toBe('36%');
      await fireEvent.press(within(controls).getByLabelText('Choose Sanskrit character template'));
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

  it('keeps the Guided Tracing canvas accessible while adjusting ink in compact landscape', async () => {
    const originalWindow = Dimensions.get('window');
    const originalScreen = Dimensions.get('screen');
    const landscape = { ...originalWindow, width: 844, height: 390 };
    await act(() => Dimensions.set({ window: landscape, screen: landscape }));

    try {
      const { getByLabelText, getByRole, getByTestId, queryByTestId } = await render(<App />);
      await fireEvent.press(getByLabelText('Choose Sanskrit character template'));
      await fireEvent.press(getByLabelText('a, अ'));
      const canvas = getByLabelText('Drawing canvas');
      await fireEvent(canvas, 'layout', { nativeEvent: { layout: { width: 500, height: 260 } } });
      await fireEvent(canvas, 'responderGrant', {
        nativeEvent: { locationX: 100, locationY: 120, touches: [] },
      });
      await fireEvent(canvas, 'responderRelease');

      await fireEvent.press(getByLabelText('Ink and pen settings'));
      expect(queryByTestId('ink-settings-modal')).toBeNull();
      const dock = within(getByTestId('docked-ink-settings'));
      await fireEvent.press(dock.getByLabelText('Blue ink'));
      await fireEvent(dock.getByLabelText('Pen thickness'), 'valueChange', 2);
      expect(dock.getByLabelText('Blue ink').props.accessibilityState.checked).toBe(true);
      expect(dock.getByLabelText('Pen thickness').props.accessibilityValue.now).toBe(2);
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
    await fireEvent.press(getByLabelText('Ink and pen settings'));
    await fireEvent.press(getByLabelText('Blue ink'));
    await fireEvent(getByLabelText('Pen thickness'), 'valueChange', 2);

    expect(getByLabelText('Blue ink').props.accessibilityState.checked).toBe(true);
    expect(getByLabelText('Pen thickness').props.accessibilityValue.now).toBe(2);
    expect(getAllByText('Bold')).toHaveLength(2);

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
    await fireEvent.press(getByLabelText('Choose Sanskrit character template'));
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

    await fireEvent.press(getByLabelText('Choose Sanskrit character template'));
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

  it('creates three distinct choices with exactly one correct answer', () => {
    const target = getNextFlashcardCharacter(undefined, () => 0);
    const options = getFlashcardOptions(target, () => 0);

    expect(options).toHaveLength(3);
    expect(new Set(options.map(({ letter }) => letter)).size).toBe(3);
    expect(options.filter(({ letter }) => letter === target.letter)).toHaveLength(1);
  });

  it('persists per-character attempts and validates saved statistics', async () => {
    const reviewedAt = new Date('2026-01-01T00:00:00.000Z');
    const afterSuccess = recordFlashcardAttempt({}, 'अ', true, reviewedAt);
    const afterFailure = recordFlashcardAttempt(
      afterSuccess,
      'अ',
      false,
      new Date('2026-01-02T00:00:00.000Z'),
    );
    await saveFlashcardStats(afterFailure);

    await expect(loadFlashcardStats()).resolves.toMatchObject({
      अ: {
        attempts: 2,
        successes: 1,
        reviewLevel: 0,
        dueAt: '2026-01-02T00:10:00.000Z',
        lastReviewedAt: '2026-01-02T00:00:00.000Z',
        consecutiveCorrect: 0,
      },
    });

    await AsyncStorage.setItem(
      'flashcard-character-stats',
      JSON.stringify({
        अ: { attempts: -1, successes: 0 },
        आ: { attempts: 1, successes: 2 },
        इ: { attempts: 3, successes: 2 },
      }),
    );
    await expect(loadFlashcardStats()).resolves.toEqual({
      इ: { attempts: 3, successes: 2 },
    });
  });

  it('increases correct-answer intervals and delays missed cards', () => {
    const firstReviewAt = new Date('2026-01-01T00:00:00.000Z');
    const firstSuccess = recordFlashcardAttempt({}, 'अ', true, firstReviewAt);
    expect(firstSuccess['अ']).toMatchObject({
      reviewLevel: 1,
      dueAt: '2026-01-02T00:00:00.000Z',
      consecutiveCorrect: 1,
    });

    const secondSuccess = recordFlashcardAttempt(
      firstSuccess,
      'अ',
      true,
      new Date('2026-01-02T00:00:00.000Z'),
    );
    expect(secondSuccess['अ']).toMatchObject({
      reviewLevel: 2,
      dueAt: '2026-01-05T00:00:00.000Z',
      consecutiveCorrect: 2,
    });

    const missed = recordFlashcardAttempt(
      secondSuccess,
      'अ',
      false,
      new Date('2026-01-05T00:00:00.000Z'),
    );
    expect(missed['अ']).toMatchObject({
      reviewLevel: 0,
      dueAt: new Date(
        new Date('2026-01-05T00:00:00.000Z').getTime() +
          INCORRECT_RETRY_DELAY_MS,
      ).toISOString(),
      consecutiveCorrect: 0,
    });
  });

  it('selects only due attempted characters, prioritizing the oldest due card', () => {
    const now = Date.parse('2026-01-10T00:00:00.000Z');
    const stats = {
      अ: { attempts: 1, successes: 0 },
      आ: {
        attempts: 3,
        successes: 2,
        reviewLevel: 2,
        dueAt: '2026-01-08T00:00:00.000Z',
      },
      इ: {
        attempts: 2,
        successes: 1,
        reviewLevel: 1,
        dueAt: '2026-01-12T00:00:00.000Z',
      },
      ई: {
        attempts: 2,
        successes: 1,
        reviewLevel: 0,
        dueAt: '2026-01-08T00:00:00.000Z',
      },
    };

    const review = getFlashcardReview(stats, now, 'अ');
    expect(review.count).toBe(3);
    expect(review.first?.letter).toBe('अ');
    expect(review.next?.letter).toBe('ई');
    expect(review.nextDueAt).toBe(Date.parse('2026-01-12T00:00:00.000Z'));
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

  it.each(['deadline', 'foreground'] as const)('refreshes due Flashcards on %s while a Mixed practice question is unanswered', async (trigger) => {
    const now = new Date('2026-01-10T12:00:00Z');
    jest.useFakeTimers({ now });
    let onAppStateChange: ((state: AppStateStatus) => void) | undefined;
    const subscribe = jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      onAppStateChange = listener as (state: AppStateStatus) => void;
      return { remove: () => { onAppStateChange = undefined; } };
    });
    try {
      const dueAt = new Date(now.getTime() + 60_000);
      await saveFlashcardStats({ श: { attempts: 1, successes: 0, dueAt: dueAt.toISOString() } });
      const app = await render(<App />);
      await fireEvent.press(app.getByLabelText('Flashcards mode'));
      const question = await app.findByLabelText(/^Flashcard character /);
      const review = () => app.getByLabelText('Review due cards');
      expect(review().props.accessibilityState.disabled).toBe(true);
      expect(app.getByText('Review due (0)')).toBeTruthy();

      await act(async () => {
        if (trigger === 'deadline') {
          await jest.advanceTimersByTimeAsync(60_000);
        } else {
          onAppStateChange?.('background');
          jest.setSystemTime(dueAt);
          onAppStateChange?.('active');
        }
      });

      expect(app.getByLabelText(question.props.accessibilityLabel)).toBeTruthy();
      expect(review().props.accessibilityState.disabled).toBe(false);
      expect(app.getByText('Review due (1)')).toBeTruthy();
      await fireEvent.press(review());
      expect(app.getByLabelText('Flashcard character श')).toBeTruthy();
      expect(review().props.accessibilityState.selected).toBe(true);
      await app.unmount();
    } finally {
      subscribe.mockRestore();
      jest.useRealTimers();
    }
  });

  it('honours Continue mixed practice if a card becomes due while feedback is visible', async () => {
    jest.useFakeTimers({ now: new Date('2026-01-10T12:00:00Z') });
    try {
      const nextDueTime = new Date('2026-01-10T12:01:00Z');
      await AsyncStorage.setItem('flashcard-character-stats', JSON.stringify({
        अ: { attempts: 1, successes: 0 },
        आ: { attempts: 1, successes: 0, dueAt: nextDueTime.toISOString() },
      }));
      const { getByLabelText, getByTestId } = await render(<App />);
      await fireEvent.press(getByLabelText('Flashcards mode'));
      await waitFor(() => {
        expect(getByLabelText('Review due cards').props.accessibilityState.disabled).toBe(false);
      });
      await fireEvent.press(getByLabelText('Review due cards'));
      expect(getByLabelText('Flashcard character अ')).toBeTruthy();
      await fireEvent.press(getByLabelText('Flashcard option a'));

      await act(async () => {
        await jest.advanceTimersByTimeAsync(nextDueTime.getTime() - Date.now());
      });
      expect(getByLabelText('Continue mixed practice')).toBeTruthy();
      await fireEvent.press(getByLabelText('Continue mixed practice'));

      expect(getByLabelText('Mixed practice').props.accessibilityState.selected).toBe(true);
      expect(getByTestId('flashcard-review-complete')).toBeTruthy();
      expect(getByLabelText('Review due cards').props.accessibilityState.disabled).toBe(false);
      await fireEvent.press(getByLabelText('Review due cards'));
      expect(getByLabelText('Flashcard character आ')).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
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
    expect(queryByLabelText('Ink and pen settings')).toBeNull();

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
      <DrawingSettings
        isLandscape
        placement="sheet"
        inkColor="#27312D"
        penWidth={4}
        appTheme="light"
        showStrokeOrder={false}
        preferencesError={null}
        appThemeError={null}
        onInkColorChange={jest.fn()}
        onPenWidthChange={jest.fn()}
        onAppThemeChange={jest.fn()}
      />,
    );
    await fireEvent.press(app.getByLabelText('Ink and pen settings'));

    const modal = app.getByTestId('ink-settings-modal');
    expect(modal.props.animationType).toBe('fade');
    expect(within(modal).getByLabelText('Pen thickness')).toBeTruthy();
  });

  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('persists the selected theme and falls back for invalid values', async () => {
    await expect(loadAppTheme()).resolves.toBe('light');
    await saveAppTheme('dark');
    await expect(loadAppTheme()).resolves.toBe('dark');

    await AsyncStorage.setItem('app-theme', 'invalid');
    await expect(loadAppTheme()).resolves.toBe('light');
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

    await fireEvent.press(getByLabelText('Ink and pen settings'));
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
    await fireEvent.press(getByLabelText('Choose Sanskrit character template'));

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

    it('chooses alphabet characters without immediately repeating the previous prompt', () => {
      const first = getNextQuizCharacter(undefined, () => 0);
      const next = getNextQuizCharacter(first.id, () => 0);

      expect(first).toMatchObject({ letter: 'अ', transliteration: 'a' });
      expect(next.letter).not.toBe(first.letter);
      expect(next.transliteration).toBeTruthy();
    });

    it('provides a fixed vector guide for every quiz character', () => {
      const templateCount = ALPHABET_CHARACTERS.length;
      for (let index = 0; index < templateCount; index += 1) {
        const character = getNextQuizCharacter(
          undefined,
          () => (index + 0.1) / templateCount,
        );
        const template = character.artwork.outline;

        expect(template.path.startsWith('M')).toBe(true);
        expect(template.aspectRatio).toBeGreaterThan(0);
      }
    });

    it('reveals the same Alphabet outline that practice shows', async () => {
      const { getByLabelText, getByTestId, queryByTestId } = await render(<App />);
      await fireEvent.press(getByLabelText('Choose Sanskrit character template'));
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
      expect(getByLabelText('Devanāgarī answer')).toBeTruthy();

      await swipe('left');
      const second = prompt();
      expect(second).not.toBe(first);
      expect(clearDrawing()).toBe(true);
      expect(queryByLabelText('Devanāgarī answer')).toBeNull();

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

    it('keeps open Quiz settings available across portrait, docked and wide layouts', async () => {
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
      await fireEvent.press(getByLabelText('Ink and pen settings'));
      expect(within(getByTestId('ink-settings-modal')).getByLabelText('Pen thickness')).toBeTruthy();
      await fireEvent.press(getByLabelText('Blue ink'));

      await setViewport(844, 390);
      expect(queryByTestId('ink-settings-modal')).toBeNull();
      const dock = within(getByTestId('docked-ink-settings'));
      expect(dock.getByLabelText('Blue ink').props.accessibilityState.checked).toBe(true);
      expect(getByTestId('vector-template-guide')).toBeTruthy();
      expect(getByTestId('svg-shape')).toBeTruthy();
      expect(getByRole('button', { name: 'Pen' })).toBeTruthy();
      expect(getByRole('button', { name: 'Eraser' })).toBeTruthy();
      expect(getByLabelText('Clear drawing')).toBeTruthy();

      await setViewport(1100, 760);
      expect(queryByTestId('docked-ink-settings')).toBeNull();
      const appearance = within(getByTestId('ink-settings-modal'));
      expect(appearance.getByLabelText('Light theme')).toBeTruthy();
      expect(appearance.queryByLabelText('Pen thickness')).toBeNull();

      await setViewport(390, 844);
      expect(within(getByTestId('ink-settings-modal')).getByLabelText('Pen thickness')).toBeTruthy();
      expect(getByLabelText('Blue ink').props.accessibilityState.checked).toBe(true);
      await fireEvent.press(getByLabelText('Done'));
      expect(queryByTestId('ink-settings-modal')).toBeNull();
      expect(getByTestId('vector-template-guide')).toBeTruthy();
    });

    it('closes docked ink settings when switching from Quiz to Flashcards', async () => {
      await setViewport(844, 390);
      const { getByLabelText, getByTestId, queryByTestId } = await render(<App />);
      await fireEvent.press(getByLabelText('Quiz mode'));
      await fireEvent.press(getByLabelText('Ink and pen settings'));
      expect(getByTestId('docked-ink-settings')).toBeTruthy();

      await fireEvent.press(getByLabelText('Flashcards mode'));
      expect(queryByTestId('ink-settings-modal')).toBeNull();

      await fireEvent.press(getByLabelText('Quiz mode'));
      expect(queryByTestId('docked-ink-settings')).toBeNull();
    });

    it.each([
      { width: 300, height: 500, expectedSettings: 'docked' },
      { width: 760, height: 1100, expectedSettings: 'inline' },
    ])('preserves a revealed attempt through rotation with $expectedSettings settings', async ({ width, height, expectedSettings }) => {
      await setViewport(width, height);
      const { getByLabelText, getByRole, getByTestId, getAllByTestId, queryByTestId } = await render(<App />);
      await fireEvent.press(getByLabelText('Quiz mode'));
      await fireEvent.press(getByLabelText('Ink and pen settings'));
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
      expect(getByLabelText('Devanāgarī answer')).toBeTruthy();
      expect(ink()).toMatchObject({ cx: originalInk.cx, cy: originalInk.cy, fill: originalInk.fill });
      const portraitGuideHeight = guideHeight();

      await fireEvent.press(getByRole('button', { name: 'Eraser' }));
      await setViewport(height, width);
      await resize(height, width);
      expect(getByRole('button', { name: 'Eraser' }).props.accessibilityState.selected).toBe(true);
      expect(StyleSheet.flatten(getByTestId('writing-prompt').props.style).minHeight).toBe(58);
      expect(getByLabelText(/^Quiz prompt:/).props.accessibilityLabel).toBe(prompt);
      expect(getByLabelText('Retry quiz question')).toBeTruthy();
      expect(ink().cx).toBeCloseTo(hiddenLandscapeInk.cx);
      expect(ink().cy).toBeCloseTo(hiddenLandscapeInk.cy);
      expect(ink().cx).toBeCloseTo(height / 2);
      expect((ink().cy - width / 2) / guideHeight()).toBeCloseTo(
        (originalInk.cy - height / 2) / portraitGuideHeight,
      );
      expect(ink().fill).toBe('#4577A8');

      if (expectedSettings === 'docked') {
        const settings = getByLabelText('Ink and pen settings');
        await fireEvent.press(settings);
        expect(queryByTestId('ink-settings-modal')).toBeNull();
        const dockedSettings = within(getByTestId('docked-ink-settings'));
        expect(dockedSettings.getByLabelText('Blue ink').props.accessibilityState.checked).toBe(true);
        expect(dockedSettings.getByLabelText('Pen thickness').props.accessibilityValue.now).toBe(2);
        expect(getByTestId('vector-template-guide')).toBeTruthy();
        await fireEvent.press(settings);
      } else {
        expect(getByLabelText('Appearance settings')).toBeTruthy();
        expect(getByLabelText('Blue ink').props.accessibilityState.checked).toBe(true);
        expect(getByLabelText('Pen thickness').props.accessibilityValue.now).toBe(2);
      }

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
    await fireEvent.press(getByLabelText('Choose Sanskrit character template'));
    expect(within(getByLabelText('Template source')).getAllByRole('radio')
      .map(({ props }) => props.accessibilityLabel))
      .toEqual(['Alphabet', 'Mātrā', 'Virāma', 'Saṃyuktākṣara', 'Words']);
    expect(getByText('Choose an alphabet character to trace')).toBeTruthy();
    await fireEvent.press(getByLabelText('Words'));

    expect(queryByText('Choose a template')).toBeNull();
    expect(getByText('अहिंसा')).toBeTruthy();
    await fireEvent(getByLabelText('Drawing canvas'), 'layout', {
      nativeEvent: { layout: { width: 800, height: 600, x: 0, y: 0 } },
    });
    expect(getByText('ahiṃsā')).toBeTruthy();

    await fireEvent.press(getByLabelText('Choose Sanskrit character template'));
    expect(getByText('Choose a Sanskrit word to trace')).toBeTruthy();
    expect(getByLabelText('ahiṃsā, अहिंसा').props.accessibilityState.checked).toBe(true);
  });

  it('keeps ink for the current template and clears it immediately for a different template', async () => {
    const { getByLabelText, getByText, queryByText } = await render(<App />);
    const choose = async (label: string) => {
      await fireEvent.press(getByLabelText('Choose Sanskrit character template'));
      await fireEvent.press(getByLabelText(label));
    };
    await choose('a, अ');
    const canvas = getByLabelText('Drawing canvas');
    await fireEvent(canvas, 'responderGrant', {
      nativeEvent: { locationX: 30, locationY: 40, touches: [] },
    });
    await fireEvent(canvas, 'responderRelease');

    await choose('a, अ');
    expect(getByText('अ')).toBeTruthy();
    expect(getByLabelText('Clear drawing').props.accessibilityState.disabled).toBe(false);

    await choose('ā, आ');
    expect(queryByText('Change template?')).toBeNull();
    expect(getByText('आ')).toBeTruthy();
    expect(getByLabelText('Clear drawing').props.accessibilityState.disabled).toBe(true);
  });

  it('keeps pen coordinates stable when a move has a different local origin', async () => {
    const { getByLabelText, getAllByTestId } = await render(<App />);
    const canvas = getByLabelText('Drawing canvas');
    await fireEvent(canvas, 'responderGrant', {
      nativeEvent: { locationX: 30, locationY: 40, pageX: 130, pageY: 240, touches: [] },
    });
    await fireEvent(canvas, 'responderMove', {
      nativeEvent: { locationX: 50, locationY: 300, pageX: 150, pageY: 240, touches: [] },
    });
    await fireEvent(canvas, 'responderRelease');

    expect(getAllByTestId('svg-root').flatMap((node) => node.props.d ?? [])).toEqual([
      expect.stringMatching(/L 50 40$/),
    ]);
  });

  it('breaks ink continuity when a pen gesture exits and re-enters the canvas', async () => {
    const { getByLabelText, getAllByTestId } = await render(<App />);
    const canvas = getByLabelText('Drawing canvas');
    await fireEvent(canvas, 'layout', { nativeEvent: { layout: { width: 120, height: 140 } } });
    const sample = (locationX: number, locationY: number) => ({
      nativeEvent: { locationX, locationY, touches: [] },
    });
    await fireEvent(canvas, 'responderGrant', sample(30, 30));
    await fireEvent(canvas, 'responderMove', sample(100, 30));
    await fireEvent(canvas, 'responderMove', sample(130, 30));
    await fireEvent(canvas, 'responderMove', sample(130, 100));
    await fireEvent(canvas, 'responderMove', sample(100, 100));
    await fireEvent(canvas, 'responderMove', sample(80, 100));
    await fireEvent(canvas, 'responderRelease');

    const paths = getAllByTestId('svg-root').flatMap((node) => node.props.d ?? []);
    expect(paths).toHaveLength(2);
    expect(paths[0]).toMatch(/L 120 30$/);
    expect(paths[1]).toMatch(/^M 100 100.*L 80 100$/);
  });

  it.each(['first finger lifts', 'second finger lifts', 'third finger joins', 'responder is cancelled'])(
    'cancels a Guided Tracing swipe when the %s and accepts a fresh touch',
    async (interruption) => {
      const { getByLabelText, getByText } = await render(<App />);
      await fireEvent.press(getByLabelText('Choose Sanskrit character template'));
      await fireEvent.press(getByLabelText('Alphabet'));

      const canvas = getByLabelText('Drawing canvas');
      const touch = (identifier: number, pageX: number) => ({ identifier, pageX, pageY: 50 });
      const contacts = [touch(0, 150), touch(1, 160)];
      const grant = () => fireEvent(canvas, 'responderGrant', {
        nativeEvent: { ...contacts[0], locationX: 150, locationY: 50, touches: contacts.slice(0, 1) },
      });
      const fingers = (event: string, touches: typeof contacts) =>
        fireEvent(canvas, event, { nativeEvent: { touches } });
      const clearDisabled = () => getByLabelText('Clear drawing').props.accessibilityState.disabled;

      await grant();
      await fingers('responderStart', contacts);
      switch (interruption) {
        case 'first finger lifts':
          await fingers('responderEnd', contacts.slice(1));
          break;
        case 'second finger lifts':
          await fingers('responderEnd', contacts.slice(0, 1));
          break;
        case 'third finger joins':
          await fingers('responderStart', [...contacts, touch(2, 170)]);
          await fingers('responderEnd', contacts);
          break;
        case 'responder is cancelled':
          await fingers('responderEnd', []);
          await fireEvent(canvas, 'responderTerminate');
          break;
      }
      // Even if two contacts are present again, the interrupted swipe cannot resume.
      await fingers('responderStart', contacts);
      await fingers('responderMove', [touch(0, 50), touch(1, 60)]);
      await fingers('responderEnd', []);
      await fireEvent(canvas, 'responderRelease');
      expect(getByText('a')).toBeTruthy();
      expect(clearDisabled()).toBe(true);

      await grant();
      await fingers('responderEnd', []);
      await fireEvent(canvas, 'responderRelease');
      expect(clearDisabled()).toBe(false);
    },
  );

  it.each([0, 1])('keeps the original drawing contact as the owner when finger %s lifts', async (lifted) => {
    const { getByLabelText } = await render(<App />);
    const canvas = getByLabelText('Drawing canvas');
    const contacts = [
      { identifier: 0, pageX: 30, pageY: 50 },
      { identifier: 1, pageX: 50, pageY: 50 },
    ];
    await fireEvent(canvas, 'responderGrant', {
      nativeEvent: { ...contacts[0], locationX: 30, locationY: 50, touches: contacts.slice(0, 1) },
    });
    await fireEvent(canvas, 'responderStart', { nativeEvent: { touches: contacts } });
    await fireEvent(canvas, 'responderEnd', { nativeEvent: { touches: [contacts[1 - lifted]] } });
    await fireEvent(canvas, 'responderEnd', { nativeEvent: { touches: [] } });
    await fireEvent(canvas, 'responderRelease');
    expect(getByLabelText('Clear drawing').props.accessibilityState.disabled).toBe(lifted === 0);
  });

  it('swipes through a lesson and clears ink without prompting', async () => {
    const { getByLabelText, getByText, queryByText } = await render(<App />);
    await fireEvent.press(getByLabelText('Choose Sanskrit character template'));
    await fireEvent.press(getByLabelText('Saṃyuktākṣara'));
    await fireEvent.press(getByLabelText('Choose Sanskrit character template'));
    await fireEvent.press(getByLabelText('Lesson 2, Conjuncts involving र (ra)'));

    expect(getByText('क्र')).toBeTruthy();
    await fireEvent(getByLabelText('Drawing canvas'), 'layout', {
      nativeEvent: { layout: { width: 800, height: 600, x: 0, y: 0 } },
    });
    expect(getByText('kra')).toBeTruthy();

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
    expect(getByText('gra')).toBeTruthy();
    expect(getByLabelText('Clear drawing').props.accessibilityState.disabled).toBe(true);

    await draw();
    await swipe(250);
    expect(queryByText('Change template?')).toBeNull();
    expect(getByText('kra')).toBeTruthy();
    expect(getByLabelText('Clear drawing').props.accessibilityState.disabled).toBe(true);
    await swipe(250);
    expect(getByText('rma')).toBeTruthy();
    await swipe(50);
    expect(getByText('kra')).toBeTruthy();
  });

  it('adapts picker navigation to a landscape layout', async () => {
    const { getByLabelText, getAllByTestId, getByTestId } = await render(<App />);

    await fireEvent.press(getByLabelText('Choose Sanskrit character template'));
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
