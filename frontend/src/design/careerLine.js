/**
 * Each career has its own line, like a line on a transit map, and that line's
 * colour is the one accent the interface uses. The colours live in index.css
 * under `[data-line]`; this decides which one applies.
 *
 * Matched on a distinctive word rather than the exact name, because older
 * accounts hold spellings such as "MERN Stack Developer".
 */
const LINES = [
  ['mern', /\bmern\b/i],
  ['ai', /\bai\b|\bml\b|machine learning/i],
  ['data', /data scien/i],
  ['devops', /devops/i],
  ['mobile', /mobile/i],
  ['security', /security/i],
];

export const careerLineId = (role) => {
  const match = LINES.find(([, pattern]) => pattern.test(role || ''));
  return match ? match[0] : null;
};

/** Without a known career the attribute goes, and the accent falls back to ink. */
export const applyCareerLine = (role, root = document.documentElement) => {
  const id = careerLineId(role);
  if (id) root.setAttribute('data-line', id);
  else root.removeAttribute('data-line');
};
