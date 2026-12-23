import skills from './skills.json';

/**
 * Every skill in each career's plan, in order, with the hours the planner
 * gives a beginner. ai_service/tests checks this against the planner.
 */
export const skillsFor = (career) => skills[career];

export const PACE = 10;
const hoursIn = (list) => list.reduce((sum, skill) => sum + skill.hours, 0);

/** Weeks at ten hours each, counted the way the planner counts them. */
export const weeksIn = (list) => Math.ceil(hoursIn(list) / PACE);

/**
 * Where each skill sits on a strip as long as the whole plan. A skill already
 * known takes no room, so everything after it moves up.
 */
export const layOut = (list, known) => {
  const total = hoursIn(list);
  return list.reduce(({ at, parts }, skill) => {
    const skipped = known.includes(skill.name);
    const width = skill.hours / total;
    return { at: skipped ? at : at + width, parts: [...parts, { name: skill.name, at, width, skipped }] };
  }, { at: 0, parts: [] });
};

export const weeksLeft = (career, known) => weeksIn(skillsFor(career).filter((skill) => !known.includes(skill.name)));
