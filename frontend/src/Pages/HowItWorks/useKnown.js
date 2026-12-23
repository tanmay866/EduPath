import { useEffect, useState } from 'react';
import { skillsFor } from './skills';

/** Two skills tick themselves on arrival, so what ticking does is seen. */
const TICKED_AT_FIRST = 2;
const TICKED_AFTER_MS = 900;

const exampleFor = (career) => skillsFor(career).slice(0, TICKED_AT_FIRST).map((skill) => skill.name);
const prefersStill = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;

const openOn = (career) => (prefersStill()
  ? { career, known: exampleFor(career), waiting: false, touched: false }
  : { career, known: [], waiting: true, touched: false });

/** The job being looked at and the skills the visitor says they have. */
export const useKnown = (firstCareer) => {
  const [state, setState] = useState(() => openOn(firstCareer));
  const { career, known, waiting, touched } = state;

  useEffect(() => {
    if (!waiting) return undefined;
    const id = setTimeout(() => setState((now) => ({ ...now, known: exampleFor(career), waiting: false })), TICKED_AFTER_MS);
    return () => clearTimeout(id);
  }, [waiting, career]);

  const toggle = (name) => setState({
    career,
    known: known.includes(name) ? known.filter((n) => n !== name) : [...known, name],
    waiting: false,
    touched: true,
  });

  return { career, known, touched, toggle, chooseCareer: (next) => setState(openOn(next)) };
};
