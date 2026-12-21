import { describe, test, expect } from 'vitest';
import { climb, weekBars } from './weeks';
import { TRACKS } from '../Pages/Home/tracks';
import routes from '../Pages/Home/routes.json';

describe('the week chart', () => {
  test('has one bar per week, marking what is done, now and still to come', () => {
    const bars = weekBars({ total: 5, current: 3, starts: [1, 3] });
    expect(bars.map((bar) => bar.state)).toEqual(['done', 'done', 'now', 'later', 'later']);
    expect(bars.map((bar) => bar.starts)).toEqual([true, false, true, false, false]);
  });

  test('a finished plan has no current week', () => {
    expect(weekBars({ total: 2, current: null, finished: true }).every((bar) => bar.state === 'done')).toBe(true);
  });

  test('copes with nothing to draw', () => {
    expect(weekBars({})).toEqual([]);
  });
});

describe('the landing routes', () => {
  test.each(TRACKS.map((track) => [track.name, track]))('%s agrees with the track list', (name, track) => {
    expect(routes[name]).toHaveLength(track.nodes);
    expect(routes[name].at(-1).week).toBeLessThanOrEqual(track.weeks);
  });
});

describe('climb', () => {
  const stops = [{ skill: 'HTML', week: 1 }, { skill: 'CSS', week: 1 }, { skill: 'React', week: 3 }];

  test('names the skill each week belongs to', () => {
    expect(climb(stops, 4).map((bar) => bar.skill)).toEqual(['CSS', 'CSS', 'React', 'React']);
  });

  test('never goes down, and ends at the top', () => {
    const heights = climb(stops, 4).map((bar) => bar.height);
    expect([...heights].sort((a, b) => a - b)).toEqual(heights);
    expect(heights.at(-1)).toBe(1);
  });

  test('has nothing to draw without weeks', () => {
    expect(climb([], 0)).toEqual([]);
  });
});
