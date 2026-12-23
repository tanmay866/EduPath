import { useState } from 'react';
import { careerLineId } from '../../design/careerLine';
import { TRACKS, TRACK_PACE_HOURS } from './tracks';
import SampleTest from './SampleTest';
import Questions from './Questions';
import StartFree from './StartFree';
import './sections.css';
import Planner from './Planner';
import Stairs from './Stairs';
import { planFor } from './plans';
import { questionsFor } from './firstQuestions';
import { readPickedPlan, savePickedPlan } from './pickedPlan';
import { useSmoothScroll } from './useSmoothScroll';
import Walkthrough from './Walkthrough';
import CareerTable from './CareerTable';
import ats from './screens/ats.webp';
import atsPhone from './screens/ats-phone.webp';
import './landing.css';

const APPLY = [
  ['Resume builder', 'Fill it in once and download a clean copy.'],
  ['Resume check', 'Score it against a job, with the edits to make.'],
  ['Job Fit', 'Paste a job post and see which skills you still need.'],
  ['Portfolio', 'Publish your projects at their own address.'],
];

const OPENS_WITH = { career: TRACKS[0].name, hours: TRACK_PACE_HOURS };

/**
 * The landing page. A visitor picks a job and their hours, and the page shows
 * the plan EduPath would really make for them. Setup starts from the same
 * pick. Nothing here is a claim: there are no user counts or testimonials
 * because there are none to quote.
 */
const Home = () => {
  const [{ career, hours }, setPick] = useState(() => readPickedPlan() ?? OPENS_WITH);
  const scrollTo = useSmoothScroll();
  const pick = (change) => {
    const next = { career, hours, ...change };
    setPick(next);
    savePickedPlan(next);
  };
  const setCareer = (name) => pick({ career: name });
  const setHours = (perWeek) => pick({ hours: perWeek });
  const plan = planFor(career, hours);

  return (
    <div className="lp" data-line={careerLineId(career)}>
      <Planner career={career} onCareer={setCareer} hours={hours} onHours={setHours} />
      <Walkthrough />

      <section id="try" className="lp-band">
        <div className="lp-in try">
          <div>
            <h2>Try three questions</h2>
            <p className="lead">The first is from week 1 of your plan. No account needed.</p>
          </div>
          <div className="try__test"><SampleTest key={career} questions={questionsFor(career)} /></div>
        </div>
      </section>

      <CareerTable career={career} onCareer={setCareer} scrollTo={scrollTo} />

      <section id="apply" className="lp-in apply">
        <div className="apply__shot" data-slot="resume" data-kind="product">
          <picture>
            <source media="(max-width: 660px)" srcSet={atsPhone} width="708" height="1244" />
            <img src={ats} alt="A resume check scoring 72 percent, with two edits to make" width="1242" height="1408" loading="lazy" decoding="async" />
          </picture>
        </div>
        <div>
          <h2>Then send a resume that fits</h2>
          <dl>{APPLY.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}</dl>
        </div>
      </section>

      <Questions />

      <section className="lp-in close">
        <div>
          <h2>{`${plan.weeks} weeks. Start with ${plan.skills[0][0]}.`}</h2>
          <p className="lead">{`Your ${career} plan, at ${hours} hours a week. `}<a className="text-link" href="#planner">Change it</a></p>
          <StartFree />
        </div>
        <Stairs key={`${career}-${hours}`} plan={plan} bare />
      </section>
    </div>
  );
};

export default Home;
