import { useEffect } from 'react';

export const LEVELS = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

/** The length of a timed test: one mark per question, one minute each. */
export const timedSummary = (count) => `${count} questions, ${count} minutes, 70% to pass`;

/** A new stage starts at its top, wherever the last one was scrolled to. */
export const useTopOfPage = () => {
  useEffect(() => { document.documentElement.scrollTop = 0; }, []);
};
