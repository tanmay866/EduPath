import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../Context/useAuth';
import StartFree from '../Home/StartFree';
import { TRACKS } from '../Home/tracks';
import { PACE, skillsFor, weeksIn, weeksLeft } from './skills';
import Strip from './Strip';

const weeksWord = (n) => `${n} ${n === 1 ? 'week' : 'weeks'}`;

/** A real plan that gets shorter as the visitor says what they know. */
const SkipWeeks = ({ career, onCareer, known, onToggle, touched }) => {
  const { isAuthenticated } = useAuth();
  const [pointed, setPointed] = useState(null);
  const skills = skillsFor(career);
  const whole = weeksIn(skills);
  const left = weeksLeft(career, known);

  return (
    <section className="lp-in how-hero">
      <div className="how-hero__text">
        <h1><span>Prove what you know.</span> <span>Skip those weeks.</span></h1>
        <p className="lead">Tick what you know. A short test on each makes it real.</p>
        <div className="how-hero__go">
          {isAuthenticated ? <Link className="cta round" to="/roadmap/plan">Open my plan</Link> : <StartFree />}
        </div>
      </div>

      <div className="how-plan">
        {/* Silent until the visitor does something: the example ticks itself. */}
        <p className="how-weeks" role="status" aria-live={touched ? 'polite' : 'off'}>
          <b>{left}</b>
          <span>{`weeks at ${PACE} hours a week${left === whole ? '' : `, down from ${whole}`}`}</span>
        </p>
        <Strip career={career} known={known} pointed={pointed} named note={left < whole ? `${weeksWord(whole - left)} skipped` : null} />
      </div>

      <div className="how-know">
        <div className="how-job">
          <label>
            <span>The job</span>
            <select value={career} onChange={(event) => onCareer(event.target.value)}>
              {TRACKS.map((track) => <option key={track.name}>{track.name}</option>)}
            </select>
          </label>
          <p>You choose your own hours when you sign up.</p>
        </div>
        <fieldset>
          <legend>What I already know</legend>
          <div>
            {skills.map(({ name }) => (
              <label key={name} onPointerEnter={() => setPointed(name)} onPointerLeave={() => setPointed(null)}>
                <input
                  type="checkbox" checked={known.includes(name)} onChange={() => onToggle(name)}
                  onFocus={() => setPointed(name)} onBlur={() => setPointed(null)}
                />
                <span>{name}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    </section>
  );
};

export default SkipWeeks;
