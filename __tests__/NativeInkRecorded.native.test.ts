import { expect, it } from '@jest/globals';
import defaultRun from '../docs/reviews/evidence/issue-154/ios-default-captures.json';
import enlargedRun from '../docs/reviews/evidence/issue-154/ios-enlarged-captures.json';
import negativeRun from '../docs/reviews/evidence/issue-154/ios-negative-captures.json';
import { checkNativeLayout, type LayoutCapture } from '../test-support/native-layout/assertions';
import { checkInkCheckpoint, checkInkEdit, checkInkPreservation } from '../test-support/native-layout/inkAssertions';

// Replay actual native observations; these tests do not execute the native runner.
it.each([['default', defaultRun], ['enlarged', enlargedRun]] as const)(
  'replays the %s native Quiz ink journey (#154)', (_name, reports) => {
    const captures = reports.map(({ capture }) => capture as unknown as LayoutCapture);
    expect(captures.map((capture) => capture.drawing!.marks.length)).toEqual([0, 2, 2, 2, 2, 1, 2, 0]);
    for (const capture of captures) expect(checkNativeLayout(capture)).toEqual([]);
    expect(checkInkCheckpoint(captures[1])).toEqual([]);
    expect(checkNativeLayout(captures[2], captures[1])).toEqual([]);
    for (const index of [2, 3, 4]) expect(checkInkPreservation(captures[1], captures[index])).toEqual([]);
    expect(checkInkEdit(captures[4], captures[5], 'erase')).toEqual([]);
    expect(checkInkEdit(captures[5], captures[6], 'continue')).toEqual([]);
    expect(checkInkEdit(captures[6], captures[7], 'clear')).toEqual([]);
  },
);

it('rejects the recorded native resize-clears-ink fault while ordinary layout passes (#154)', () => {
  const captures = negativeRun.map(({ capture }) => capture as unknown as LayoutCapture);
  for (const capture of captures) expect(checkNativeLayout(capture)).toEqual([]);
  expect(checkInkCheckpoint(captures[1])).toEqual([]);
  expect(checkNativeLayout(captures[2], captures[1])).toEqual([]);
  expect(checkInkPreservation(captures[1], captures[3])).toEqual([
    'drawing: stroke identities changed', 'drawing: missing stroke 0', 'drawing: missing stroke 1',
  ]);
});
