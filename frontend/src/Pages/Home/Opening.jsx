import React, { useEffect, useMemo, useState } from 'react';
import StartFree from './StartFree';
import { climb } from '../../design/weeks';

/** How far through the plan the climb runs before it hands over to the visitor. */
const REST_AT = 0.66;
const STEP_MS = 70;

const prefersStill = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;

/**
 * The first screen: a real plan as a climb, one bar per week. It plays up to
 * a point, then a visitor can move across it to see what each week teaches.
 * The control is a native range input, so touch and arrow keys work too.
 */
const Opening = ({ track, stops }) => {
  const bars = useMemo(() => climb(stops, track.weeks), [stops, track.weeks]);
  const rest = Math.max(1, Math.round(track.weeks * REST_AT));
  const [week, setWeek] = useState(() => (prefersStill() ? rest : 1));
  const [playing, setPlaying] = useState(() => !prefersStill());

  useEffect(() => {
    if (!playing || week >= rest) return undefined;
    const id = setTimeout(() => setWeek(week + 1), STEP_MS);
    return () => clearTimeout(id);
  }, [playing, week, rest]);

  const choose = (next) => {
    setPlaying(false);
    setWeek(Math.min(track.weeks, Math.max(1, next)));
  };
  // Same sum as the native slider, so a drag cannot flicker between the two.
  // Touch is handled here as well: iOS only drags a slider by its thumb.
  const onMove = (event) => {
    const introRunning = playing && week < rest;
    if (introRunning && event.pointerType === 'mouse') return;
    const box = event.currentTarget.getBoundingClientRect();
    choose(Math.round(((event.clientX - box.left) / box.width) * (track.weeks - 1)) + 1);
  };

  const now = bars[week - 1];
  const along = (week - 0.5) / track.weeks;

  return (
    <section className="opening">
      <div className="shell__in opening__text">
        <h1>Know what to<br />learn this week</h1>
        <p>EduPath turns the job you want into a plan with one clear step at a time.</p>
        <div className="hero__actions">
          <StartFree />
          <a className="cta-lite round" href="#careers">Choose a career</a>
        </div>
      </div>

      <div className="opening__climb" style={{ '--along': along, '--top': now.height }}>
        <input
          type="range" min="1" max={track.weeks} value={week}
          aria-label={`Week of the ${track.name} plan`}
          aria-valuetext={`Week ${week} of ${track.weeks}, ${now.skill}`}
          onChange={(event) => choose(Number(event.target.value))}
          onPointerDown={onMove}
          onPointerMove={onMove}
        />
        <div className="opening__bars" aria-hidden="true">
          {bars.map((bar) => (
            <i
              key={bar.week}
              data-state={bar.week < week ? 'done' : bar.week === week ? 'now' : 'later'}
              style={{ '--h': bar.height, '--i': bar.week, '--position': bar.week / track.weeks }}
            />
          ))}
        </div>
        <div className="opening__tag" aria-hidden="true">
          <b>{now.skill}</b>
          <span className="num">{`Week ${week} of ${track.weeks}`}</span>
        </div>
      </div>
    </section>
  );
};

export default Opening;
