/** One bar per week of a plan. A week where a skill starts stands taller. */
export const weekBars = ({ total = 0, current = null, starts = [], finished = false }) => {
  const starting = new Set(starts);
  return Array.from({ length: total }, (_, i) => {
    const week = i + 1;
    const state = finished || (current && week < current) ? 'done' : week === current ? 'now' : 'later';
    return { week, state, starts: starting.has(week) };
  });
};
