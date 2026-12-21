import { describe, test, expect } from 'vitest';
import { careerLineId, applyCareerLine } from './careerLine';
import { TRACKS } from '../Pages/Home/tracks';

describe('the career line', () => {
  test('gives every track its own line', () => {
    const ids = TRACKS.map((track) => careerLineId(track.name));
    expect(ids).not.toContain(null);
    expect(new Set(ids).size).toBe(TRACKS.length);
  });

  test('recognises a role written a different way', () => {
    expect(careerLineId('MERN Stack Developer')).toBe('mern');
    expect(careerLineId('data science engineer')).toBe('data');
  });

  test.each([null, undefined, '', 'Astronaut'])('has no line for %s', (role) => {
    expect(careerLineId(role)).toBeNull();
  });

  test('sets the line on the page and clears it again', () => {
    const root = document.createElement('div');
    applyCareerLine('DevOps Engineer', root);
    expect(root.dataset.line).toBe('devops');
    applyCareerLine('', root);
    expect(root.dataset.line).toBeUndefined();
  });
});
