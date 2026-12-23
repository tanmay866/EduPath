import { useState } from 'react';
import { Link } from 'react-router-dom';
import StartLink from '../../component/StartLink';
import { CareerSymbol } from '../../design';
import { careerLineId } from '../../design/careerLine';
import { useAuth } from '../Context/useAuth';
import { readPickedPlan, savePickedPlan } from '../Home/pickedPlan';
import StartFree from '../Home/StartFree';
import { TRACKS, TRACK_PACE_HOURS, oneOf } from '../Home/tracks';
import { skillsFor } from '../HowItWorks/skills';
import '../Home/landing.css';
import Compare from './Compare';
import './tracks.css';

const ABOUT = {
  'MERN Developer': 'Build whole websites in JavaScript, from the page people see to the database behind it.',
  'AI/ML Engineer': 'Train models that learn from data, then build with them, up to a chatbot.',
  'Data Science Engineer': 'Question real data, then show people what the answer means.',
  'DevOps Engineer': 'Keep software running, and get new versions out safely.',
  'Mobile Developer': 'Make apps for iPhone and Android, and get them to testers.',
  'Cybersecurity Engineer': 'Find out how systems get broken into, then defend them.',
};

/** Enough for a small symbol; a full one here would be wasted work. */
const SMALL_SYMBOL = 950;

/** The six jobs: what each is, everything you make on the way, and any two
    of them side by side. */
const Tracks = () => {
  const { isAuthenticated, user } = useAuth();
  // A learner has a career already, so for them this page is only for looking.
  const own = TRACKS.find((track) => track.name === user?.target_role)?.name;
  const [picked, setPicked] = useState(() => own ?? readPickedPlan()?.career ?? null);
  const [career, setCareer] = useState(picked ?? TRACKS[0].name);
  const next = TRACKS[(TRACKS.findIndex((track) => track.name === career) + 1) % TRACKS.length].name;
  const [pair, setPair] = useState([career, next]);
  const skills = skillsFor(career);

  // Setup starts from this, as it does from a job picked on the landing page.
  const choose = (name) => {
    setCareer(name);
    if (!pair.includes(name)) setPair([name, pair[1]]);
    if (isAuthenticated) return;
    setPicked(name);
    savePickedPlan({ career: name, hours: readPickedPlan()?.hours ?? TRACK_PACE_HOURS });
  };
  const start = isAuthenticated ? <StartLink className="cta round">Take a skill test</StartLink> : <StartFree />;

  return (
    <div className="lp jobs" data-line={careerLineId(career)}>
      <section className="lp-in jobs-hero">
        <h1>Which job sounds like you?</h1>
        <ul role="list" className="jobs-list" aria-label="Jobs">
          {TRACKS.map((track) => (
            <li key={track.name}>
              <button type="button" aria-pressed={track.name === career} onClick={() => choose(track.name)}>
                <span>{track.name}<em>{track.stack}</em></span><small>{`${track.weeks} weeks`}</small>
              </button>
              {track.name === career && <p className="jobs-list__about">{ABOUT[career]}</p>}
            </li>
          ))}
        </ul>
        <p className="jobs-note">{`Weeks are for a beginner at ${TRACK_PACE_HOURS} hours a week. Skills you prove in a test come off your plan.`}</p>
        <div className="jobs-side">
          <div className="jobs-symbol"><CareerSymbol role={career} /></div>
          <div className="jobs-about">
            <p className="lead" role="status">{ABOUT[career]}</p>
            <div>
              {start}
              <a className="text-link" href="#build">What you’d build</a>
            </div>
          </div>
        </div>
      </section>

      <section id="build" className="lp-band">
        <div className="lp-in jobs-build">
          <div>
            <h2>{`${skills.length} projects and exercises`}</h2>
            <p className="lead">{`One for each skill ${oneOf(career)} needs, in the order you’d learn them. Hours cover the whole skill.`}</p>
            <CareerSymbol role={career} particles={SMALL_SYMBOL} />
          </div>
          <ol role="list">
            {skills.map((skill) => (
              <li key={skill.name}><h3>{skill.build}</h3><p>{skill.name}</p><p>{`${Math.round(skill.hours)} hours`}</p></li>
            ))}
          </ol>
        </div>
      </section>

      <Compare pair={pair} onPair={setPair} picked={picked} onChoose={isAuthenticated ? null : choose} />

      <section className="lp-in jobs-end">
        <h2>{isAuthenticated ? 'Changed your mind?' : 'Pick the closest. You can change it later.'}</h2>
        {isAuthenticated && <p className="lead">Change your job on <Link className="text-link" to="/profile">your profile</Link>, then make a new plan.</p>}
        {!isAuthenticated && picked && <p className="lead">{`Right now, that’s ${picked}.`}</p>}
        <div>
          {start}
          <Link className="text-link" to="/work">How it works</Link>
        </div>
      </section>
    </div>
  );
};

export default Tracks;
