import { expect, it } from '@jest/globals';
import { createTracerGestures } from '../tracerGestures';

const bounds = { width: 300, height: 200 };
const touch = (identifier: number, pageX: number, pageY = 50) => ({ identifier, pageX, pageY });

function sample(locationX: number, locationY: number, pageX = locationX, pageY = locationY) {
  return { ...touch(0, pageX, pageY), locationX, locationY, touches: [] };
}

it('keeps pen coordinates stable when a move has a different local origin', () => {
  const gestures = createTracerGestures();
  gestures.grant(sample(30, 40, 130, 240), bounds);
  expect(gestures.move(sample(50, 300, 150, 240), bounds)).toEqual({
    type: 'mark', startsStroke: true, from: { x: 30, y: 40 }, to: { x: 50, y: 40 },
  });
});

it('ends the stroke at the canvas edge and starts a fresh stroke on re-entry', () => {
  const gestures = createTracerGestures();
  const canvas = { width: 120, height: 140 };
  gestures.grant(sample(30, 30), canvas);
  expect(gestures.move(sample(100, 30), canvas)).toMatchObject({ startsStroke: true });
  expect(gestures.move(sample(130, 30), canvas)).toMatchObject({
    startsStroke: false, to: { x: 120, y: 30 },
  });
  expect(gestures.move(sample(130, 100), canvas)).toBeUndefined();
  expect(gestures.move(sample(100, 100), canvas)).toEqual({
    type: 'mark', startsStroke: true, from: { x: 100, y: 100 }, to: { x: 100, y: 100 },
  });
  expect(gestures.move(sample(80, 100), canvas)).toMatchObject({
    startsStroke: false, to: { x: 80, y: 100 },
  });
  expect(gestures.release()).toBeUndefined();
});

it.each(['first finger lifts', 'second finger lifts', 'third finger joins', 'responder is cancelled'])(
  'cancels a Guided Tracing swipe when the %s and accepts a fresh touch',
  (interruption) => {
    const gestures = createTracerGestures();
    const contacts = [touch(0, 150), touch(1, 160)];
    const grant = () => gestures.grant(sample(150, 50), bounds);
    grant();
    gestures.start(contacts, true);

    switch (interruption) {
      case 'first finger lifts':
        gestures.end(contacts.slice(1));
        break;
      case 'second finger lifts':
        gestures.end(contacts.slice(0, 1));
        break;
      case 'third finger joins':
        gestures.start([...contacts, touch(2, 170)], true);
        gestures.end(contacts);
        break;
      case 'responder is cancelled':
        gestures.end([]);
        gestures.cancel();
        break;
    }
    gestures.start(contacts, true);
    expect(gestures.move({ ...sample(50, 50), touches: [touch(0, 50), touch(1, 60)] }, bounds))
      .toBeUndefined();
    gestures.end([]);
    expect(gestures.release()).toBeUndefined();

    grant();
    gestures.end([]);
    expect(gestures.release()).toEqual({
      type: 'mark', startsStroke: true, from: { x: 150, y: 50 }, to: { x: 150, y: 50 },
    });
  },
);

it.each([0, 1])('keeps the original drawing contact as the owner when finger %s lifts', (lifted) => {
  const gestures = createTracerGestures();
  const contacts = [touch(0, 30), touch(1, 50)];
  gestures.grant(sample(30, 50), bounds);
  gestures.start(contacts, false);
  gestures.end([contacts[1 - lifted]]);
  gestures.end([]);
  expect(gestures.release()).toEqual(lifted === 0 ? undefined : {
    type: 'mark', startsStroke: true, from: { x: 30, y: 50 }, to: { x: 30, y: 50 },
  });
});
