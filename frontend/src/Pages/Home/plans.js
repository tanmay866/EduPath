import plans from './plans.json';

/**
 * What the planner really makes for a beginner starting from nothing.
 * Regenerate plans.json with the script in Home/tracks.js, once per pace.
 */
export const HOURS = [5, 10, 20];
export const planFor = (career, hours) => plans[career][hours];
