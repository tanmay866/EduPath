import { describe, test, expect, vi } from 'vitest';
import { SYMBOLS, assignTargets } from './symbols';
import { careerLineId } from './careerLine';
import { TRACKS } from '../Pages/Home/tracks';

describe('career symbols', () => {
  test('every career has one', () => {
    TRACKS.forEach((track) => expect(SYMBOLS[careerLineId(track.name)]).toBeTypeOf('function'));
  });

  test('draws in a browser that has no roundRect', () => {
    const names = ['beginPath', 'closePath', 'moveTo', 'lineTo', 'arc', 'rect', 'fill', 'stroke', 'fillRect', 'fillText',
      'ellipse', 'quadraticCurveTo', 'bezierCurveTo', 'save', 'restore', 'translate', 'rotate', 'scale'];
    const ctx = Object.fromEntries(names.map((name) => [name, vi.fn()]));
    Object.values(SYMBOLS).forEach((draw) => expect(() => draw(ctx)).not.toThrow());
  });

  test('every particle gets a place, reusing places when there are too few', () => {
    const targets = assignTargets([[0, 0], [1, 1]], 5, () => 0.5);
    expect(targets).toHaveLength(5);
    expect(targets.every(([x]) => x === 0 || x === 1)).toBe(true);
  });

  test('nothing to draw places nothing', () => {
    expect(assignTargets([], 5)).toEqual([]);
  });
});
