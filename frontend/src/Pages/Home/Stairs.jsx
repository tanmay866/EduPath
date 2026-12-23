import { useCallback, useState } from 'react';

const LETTER = 7.7;
const WEEK = 62;
const PAD = 24;
const NARROW = 620;

/**
 * Where a skill's name goes: inside its bar, then after it, then before it,
 * whichever fits first. `short` is inside with no room for the week. On a
 * narrow screen it goes above, from the bar's start or the right edge.
 */
const placeLabel = (name, left, span, width) => {
  const text = name.length * LETTER + WEEK + PAD;
  if (width < NARROW) return left * width + text * 1.12 < width ? 'above' : 'above-end';
  if (span * width > text) return 'in';
  if ((left + span) * width + text < width) return 'after';
  return span * width > text - WEEK ? 'in short' : 'before';
};

/** The plan as a climb: a step per skill, as long as the weeks it takes. */
const Stairs = ({ plan, bare = false }) => {
  const [width, setWidth] = useState(1272);

  // Measured as it is attached, so labels are placed before the first paint.
  const measure = useCallback((list) => {
    setWidth(list.offsetWidth || 1272);
    if (!window.ResizeObserver) return () => {};
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  const last = Math.max(...plan.skills.map(([, , end]) => end)) - 1;
  return (
    <ol role="list" ref={measure} className={`stairs ${bare ? 'stairs--bare' : ''}`} aria-hidden={bare || undefined} style={{ '--n': plan.skills.length }} aria-label="Skills in this plan, in order">
      {plan.skills.map(([name, start, end], i) => {
        const left = (start - 1) / last;
        const span = Math.max((end - start) / last, 0.02);
        return (
          <li key={name} style={{ '--i': i, '--left': left, '--span': span }} data-label={placeLabel(name, left, span, width)}>
            <i aria-hidden="true" />
            {!bare && <span>{name}<small>{` week ${start}`}</small></span>}
          </li>
        );
      })}
    </ol>
  );
};

export default Stairs;
