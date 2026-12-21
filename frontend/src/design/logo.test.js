import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, test, expect } from 'vitest';
import { MARK_DOT, MARK_PATH, MARK_VIEWBOX } from './logo';

const read = (file) => readFileSync(resolve(globalThis.process.cwd(), 'public', file), 'utf8');

describe('brand assets stay in step with the logo source', () => {
  test.each(['edupath.svg', 'brand/edupath-mark.svg', 'brand/edupath-mark-white.svg', 'brand/edupath-logo.svg', 'brand/edupath-logo-white.svg'])('%s draws the same mark', (file) => {
    const svg = read(file);
    expect(svg).toContain(`d="${MARK_PATH}"`);
    expect(svg).toContain(`cx="${MARK_DOT.cx}" cy="${MARK_DOT.cy}" r="${MARK_DOT.r}"`);
  });

  test('the mark keeps a square box so size callers do not shift', () => {
    const [, , width, height] = MARK_VIEWBOX.split(' ').map(Number);
    expect(width).toBe(height);
  });
});
