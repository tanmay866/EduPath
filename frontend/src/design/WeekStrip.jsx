import React from 'react';
import { weekBars } from './weeks';

/** A plan drawn as its weeks: finished, this one, and the ones ahead. */
export const WeekStrip = ({ total = 0, current = null, starts = [], finished = false }) => {
  if (!total) return null;
  return (
    <figure className="weekstrip">
      <div role="img" aria-label={finished ? `All ${total} weeks finished` : `Week ${current ?? 1} of ${total}`}>
        {weekBars({ total, current, starts, finished }).map((bar) => (
          <i key={bar.week} data-state={bar.state} data-starts={bar.starts || undefined} style={{ '--i': bar.week }} />
        ))}
      </div>
      <figcaption aria-hidden="true"><span>Week 1</span><span>{`Week ${total}`}</span></figcaption>
    </figure>
  );
};

export default WeekStrip;
