import { describe, test, expect } from 'vitest';
import { weekBars } from './weeks';
import { TRACKS, TRACK_PACE_HOURS } from '../Pages/Home/tracks';
import { HOURS, planFor } from '../Pages/Home/plans';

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

describe('the landing plans', () => {
  test.each(TRACKS.map((track) => [track.name, track]))('%s agrees with the track list', (name, track) => {
    HOURS.forEach((hours) => {
      const { weeks, skills } = planFor(name, hours);
      expect(skills).toHaveLength(track.nodes);
      expect(skills.at(-1)[1]).toBeLessThanOrEqual(weeks);
    });
    expect(planFor(name, TRACK_PACE_HOURS).weeks).toBe(track.weeks);
  });
});
