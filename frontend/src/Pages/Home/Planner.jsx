import { useId, useState } from 'react';
import StartFree from './StartFree';
import { TRACKS } from './tracks';
import Stairs from './Stairs';
import { HOURS, planFor } from './plans';

const Pick = ({ legend, options, value, onChange, className }) => {
  const name = useId();
  return (
    <fieldset className={`pick ${className}`}>
      <legend>{legend}</legend>
      <div>
        {options.map(([option, label]) => (
          <label key={option}>
            <input type="radio" name={name} checked={option === value} onChange={() => onChange(option)} />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
};

/** The first screen: a real plan, made by the visitor before they sign up. */
const Planner = ({ career, onCareer, hours, onHours }) => {
  const plan = planFor(career, hours);
  // The staircase waits for the headline once, on arrival. After the first
  // choice it redraws at once.
  const choice = `${career}-${hours}`;
  const [arrivedWith] = useState(choice);
  const [arriving, setArriving] = useState(true);
  if (arriving && choice !== arrivedWith) setArriving(false);

  return (
    <section id="planner" tabIndex={-1} aria-label="Your plan" className="lp-hero" data-arriving={arriving || undefined}>
      <div className="lp-hero__in">
        <div className="lp-hero__text">
          <h1><span><span>Pick a job.</span></span>{' '}<span><span>See your plan.</span></span></h1>
          <p className="lead">Every skill, in order, in the hours you have.</p>
          <div className="lp-hero__go"><StartFree /><span>Free. No card needed.</span></div>
        </div>

        <Stairs key={choice} plan={plan} />

        <div className="lp-hero__pick">
          <p role="status"><b>{plan.weeks}</b> weeks from scratch</p>
          <label className="pick-job">
            <span>The job</span>
            <select value={career} onChange={(event) => onCareer(event.target.value)}>
              {TRACKS.map((track) => <option key={track.name}>{track.name}</option>)}
            </select>
          </label>
          <Pick
            className="pick--jobs" legend="The job" value={career} onChange={onCareer}
            options={TRACKS.map((track) => [track.name, track.name])}
          />
          <Pick
            className="pick--hours" legend="Hours a week" value={hours} onChange={onHours}
            options={HOURS.map((n) => [n, String(n)])}
          />
        </div>
      </div>
    </section>
  );
};

export default Planner;
