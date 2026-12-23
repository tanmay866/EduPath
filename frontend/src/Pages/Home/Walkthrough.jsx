import { useEffect, useRef, useState } from 'react';
import quiz from './screens/quiz.webp';
import quizPhone from './screens/quiz-phone.webp';
import plan from './screens/plan.webp';
import planPhone from './screens/plan-phone.webp';
import today from './screens/today.webp';
import todayPhone from './screens/today-phone.webp';
import talk from './screens/talk.webp';
import talkPhone from './screens/talk-phone.webp';

const STEPS = [
  { title: 'Take one test', text: 'Ten questions on a topic you choose. Every answer comes back explained.', image: quiz, phone: quizPhone, alt: 'A skill test question about Express, with the first answer chosen' },
  { title: 'Get your plan', text: 'What you know gets shorter. The rest goes in the order you need it.', image: plan, phone: planPhone, alt: 'A plan open at Express.js, with a small project and a study link' },
  { title: 'Do today’s task', text: 'Open EduPath and the next step is waiting, with something to study from.', image: today, phone: todayPhone, alt: 'The Today page, showing one task to do next and the week’s list' },
  { title: 'Practise the interview', text: 'Answer out loud or by typing. See what worked and what to fix.', image: talk, phone: talkPhone, alt: 'Feedback on a mock interview answer, scored seven out of ten' },
];

/** One clear pixel, so a phone does not fetch pictures it never shows. */
const NOTHING = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

/** Where a screen is in the deck: waiting below, on top, or behind. */
const placeInDeck = (i, active) => {
  if (i === active) return 'now';
  if (i > active) return 'next';
  return i === active - 1 ? 'behind' : 'gone';
};

/** Four of EduPath's own screens, in the order a learner meets them. */
const Walkthrough = () => {
  const [active, setActive] = useState(0);
  const steps = useRef([]);

  useEffect(() => {
    if (!window.IntersectionObserver) return undefined;
    const observer = new IntersectionObserver((entries) => {
      const seen = entries.find((entry) => entry.isIntersecting);
      if (seen) setActive(steps.current.indexOf(seen.target));
    }, { rootMargin: '-48% 0px -48% 0px' });
    steps.current.forEach((step) => observer.observe(step));
    return () => observer.disconnect();
  }, []);

  return (
    <section id="how" className="lp-in walk">
      <div className="walk__steps">
        <h2>From one test to the interview</h2>
        <ol role="list">
          {STEPS.map((step, i) => (
            <li key={step.title} ref={(el) => { steps.current[i] = el; }} data-active={i === active || undefined}>
              <h3>{step.title}</h3>
              <p className="lead">{step.text}</p>
              <img src={step.phone} alt={step.alt} className="walk__inline" width="780" height="1000" loading="lazy" decoding="async" />
            </li>
          ))}
        </ol>
      </div>
      {/* A phone shows the pictures inside the steps instead. Only one set is
          ever displayed, so each is described and neither is read twice. */}
      <div className="walk__stage">
        <div data-slot="walkthrough" data-kind="product">
          {STEPS.map((step, i) => (
            <picture key={step.title}>
              <source media="(max-width: 900px)" srcSet={NOTHING} />
              <img src={step.image} alt={step.alt} width="1920" height="1440" decoding="async" data-deck={placeInDeck(i, active)} />
            </picture>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Walkthrough;
