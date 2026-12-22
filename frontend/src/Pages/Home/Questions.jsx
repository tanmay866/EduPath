import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { TRACKS, TRACK_PACE_HOURS } from './tracks';

const WEEKS = TRACKS.map((track) => track.weeks);

/** What people want settled before they sign up. The FAQ page has the rest. */
const QUESTIONS = [
  ['Is it really free?', 'Yes, all of it: the tests, your plan, the mock interview, the resume tools and the portfolio. There is no card to enter.'],
  ['Do I need any experience?', 'No. Choose Beginner and your plan starts from the basics. If you already know some of it, a skill test shortens those parts.'],
  ['How long does a plan take?', `From scratch, ${Math.min(...WEEKS)} to ${Math.max(...WEEKS)} weeks at ${TRACK_PACE_HOURS} hours a week, depending on the career. More hours a week, or skills you already have, make it shorter.`],
  ['What if I miss a week?', 'Nothing is lost. EduPath shows how far behind you are, your skills keep their order, and finished work stays finished. You carry on from where you stopped.'],
  ['Will it get me a job?', 'No one can promise that. It shows you what the job needs, helps you learn it in order, and gets your resume, portfolio and interview answers ready.'],
];

/**
 * A button rather than <details>: Safari cannot animate that one's height.
 * The answer stays on the page so there is something to slide, and `inert`
 * keeps it away from the keyboard and screen readers while closed.
 */
const Question = ({ question, answer, startOpen }) => {
  const [open, setOpen] = useState(startOpen);
  const id = useId();
  return (
    <div className="question">
      <h3>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>{question}</button>
      </h3>
      <div id={id} className="question__answer" inert={!open}><div><p>{answer}</p></div></div>
    </div>
  );
};

const Questions = () => (
  <section id="questions" className="shell__in questions">
    <div>
      <h2 className="headline">Before you start</h2>
      <Link className="text-link" to="/faq">See all questions</Link>
    </div>
    <div>
      {QUESTIONS.map(([question, answer], i) => (
        <Question key={question} question={question} answer={answer} startOpen={i === 0} />
      ))}
    </div>
  </section>
);

export default Questions;
