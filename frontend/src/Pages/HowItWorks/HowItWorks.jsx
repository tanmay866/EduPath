import { Link } from 'react-router-dom';
import StartLink from '../../component/StartLink';
import { careerLineId } from '../../design/careerLine';
import { useAuth } from '../Context/useAuth';
import { readPickedPlan } from '../Home/pickedPlan';
import StartFree from '../Home/StartFree';
import { TRACKS } from '../Home/tracks';
import '../Home/landing.css';
import SkipWeeks from './SkipWeeks';
import OneSkill from './OneSkill';
import Changes from './Changes';
import Strip from './Strip';
import { useKnown } from './useKnown';
import { weeksLeft } from './skills';
import quiz from './screens/quiz.webp';
import resume from './screens/resume.webp';
import './how.css';

const OTHER_TESTS = [
  ['Aptitude', 'Logical reasoning and number problems.'],
  ['CS fundamentals', 'Programming and DevOps questions.'],
  ['Mock interview', 'Five questions, out loud or typed, each one scored.'],
];

const STEPS = [
  ['Say where you are', 'The job you want, your level and your hours a week.'],
  ['Take a skill test', 'One skill at a time, for as many as you like.'],
  ['Get your plan', 'Every skill you still need, in order, with its weeks.'],
  ['Do the current skill', 'Always one at a time, with tasks for this week.'],
];

const APPLY = [
  ['Resume builder', '/resume-builder', 'Fill it in once and download it as PDF or DOCX.'],
  ['Resume check', '/ats-analyzer', 'Score it against a real job post, with the edits to make.'],
  ['Portfolio', '/portfolio-generator', 'Eleven designs, published at an address you can share.'],
];

/** How EduPath works, from the first test to the application. */
const HowItWorks = () => {
  const { isAuthenticated } = useAuth();
  const { career, known, touched, toggle, chooseCareer } = useKnown(readPickedPlan()?.career ?? TRACKS[0].name);

  return (
    <div className="lp how" data-line={careerLineId(career)}>
      <SkipWeeks career={career} onCareer={chooseCareer} known={known} onToggle={toggle} touched={touched} />

      <section className="lp-in how-steps">
        <h2>How it goes</h2>
        <ol role="list">{STEPS.map(([name, text]) => <li key={name}><h3>{name}</h3><p>{text}</p></li>)}</ol>
      </section>

      <OneSkill key={career} career={career} />

      <section className="lp-in how-tests">
        <h2>Four tests. One shapes your plan.</h2>
        <div className="how-tests__main">
          <h3>Skill test</h3>
          <p className="lead">Score 70% or more and that skill leaves your plan when you update it. Below 70% it stays. The higher your score, the fewer hours it gets.</p>
          <StartLink className="cta round">Take a skill test</StartLink>
          <img src={quiz} alt="A React Basics test question with the second answer chosen" width="1260" height="738" loading="lazy" decoding="async" />
        </div>
        <div className="how-tests__rest">
          <p className="lead">The other three show you where you stand. They never change the plan.</p>
          <dl>{OTHER_TESTS.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}</dl>
        </div>
      </section>

      <Changes career={career} />

      <section className="lp-in how-apply">
        <div>
          <h2>Then apply for the job</h2>
          <ul>
            {APPLY.map(([name, to, text]) => <li key={name}><Link className="text-link" to={to}>{name}</Link><p>{text}</p></li>)}
          </ul>
        </div>
        <div className="how-apply__shot" data-slot="resume" data-kind="product">
          <img src={resume} alt="A one-page resume made in EduPath, with education, a project and skills" width="908" height="978" loading="lazy" decoding="async" />
        </div>
      </section>

      <section className="lp-in how-end">
        <h2>Start with one test</h2>
        <p className="lead">{`Your ${career} plan is ${weeksLeft(career, known)} weeks if you pass what you ticked.`}</p>
        <Strip career={career} known={known} />
        <div className="how-end__go">
          {isAuthenticated ? <StartLink className="cta round">Take a skill test</StartLink> : <StartFree />}
          {!isAuthenticated && <span>Free. No card needed.</span>}
          <Link className="text-link" to="/services">Compare the six jobs</Link>
          {isAuthenticated && <Link className="text-link" to="/roadmap/plan" state={{ openHistory: true }}>My saved plans</Link>}
          <Link className="text-link" to="/faq">Read the questions</Link>
        </div>
      </section>
    </div>
  );
};

export default HowItWorks;
