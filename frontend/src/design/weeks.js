/** One bar per week of a plan. A week where a skill starts stands taller. */
export const weekBars = ({ total = 0, current = null, starts = [], finished = false }) => {
  const starting = new Set(starts);
  return Array.from({ length: total }, (_, i) => {
    const week = i + 1;
    const state = finished || (current && week < current) ? 'done' : week === current ? 'now' : 'later';
    return { week, state, starts: starting.has(week) };
  });
};

const FIRST_STEP = 0.07;
const STEP_CURVE = 1.45;

/**
 * A plan drawn as a climb: one bar per week, a step higher at each new skill
 * and rising a little through it, so height reads as how much is known.
 */
export const climb = (stops, total) => {
  const indexAt = (week) => Math.max(0, stops.findIndex((_, i) => week >= stops[i].week && !(week >= stops[i + 1]?.week)));
  return Array.from({ length: total }, (_, i) => {
    const week = i + 1;
    const index = indexAt(week);
    const from = stops[index]?.week ?? 1;
    const until = stops[index + 1]?.week ?? total + 1;
    const within = (week - from + 1) / (until - from);
    const known = (index + within) / stops.length;
    return { week, skill: stops[index]?.skill, height: FIRST_STEP + (1 - FIRST_STEP) * known ** STEP_CURVE };
  });
};
