/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from '@jest/globals';

// Exercise the actual flow's report matcher, not a separately copied regex.
// This is a flow-contract unit test, not execution on a native device.
const line = readFileSync(join(__dirname, '../.maestro/native-layout/check-open.yml'), 'utf8')
  .split('\n').find((value) => value.includes('font scale ${FONT_SCALE}'));
const expression = line?.match(/assertVisible:\s*'([^']+)'/)?.[1];
if (!expression) throw new Error('Missing Maestro font-scale report assertion');

it.each([
  ['1', '1', true],
  ['1.353', '1.353', true],
  ['2.643', '2.643', true],
  ['1', '1.353', false],
  ['1.35', '1.353', false],
  ['2', '2.643', false],
] as const)('matches expected font scale %s against actual %s: %s (#155)', (expected, actual, matches) => {
  const report = `Native layout passed\nios · 390×844 · font scale ${actual} · practice\n43 measured targets\nStrokes: 0`;
  const matcher = new RegExp(`^(?:${expression.replace('${FONT_SCALE}', expected)})$`, 's');
  expect(matcher.test(report)).toBe(matches);
});
