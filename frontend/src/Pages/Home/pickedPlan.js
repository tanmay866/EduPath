import { TRACKS } from './tracks';
import { HOURS } from './plans';

/**
 * The job and hours a visitor picked on the landing page, kept so setup can
 * start from them instead of asking again. sessionStorage, not localStorage:
 * it belongs to this visit, and should not greet the next person who uses the
 * computer. Only a real pick is kept, never the plan the page opens with.
 */
const KEY = 'edupath:picked-plan';

export const savePickedPlan = ({ career, hours }) => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ career, hours }));
  } catch {
    // Private browsing. Setup then asks, as it always did.
  }
};

/** The pick, or null when there is none or it is not one the page offers. */
export const readPickedPlan = () => {
  try {
    const { career, hours } = JSON.parse(sessionStorage.getItem(KEY)) ?? {};
    const offered = TRACKS.some((track) => track.name === career) && HOURS.includes(hours);
    return offered ? { career, hours } : null;
  } catch {
    return null;
  }
};

export const clearPickedPlan = () => {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // See above.
  }
};
