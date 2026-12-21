import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import './motion.css';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import StartFree from './StartFree';
import { CareerSymbol, Reveal, WeekStrip, LabelledBar } from '../../design';
import { careerLineId } from '../../design/careerLine';
import { TRACKS, TRACK_PACE_HOURS, TRACK_PACE_LEVEL } from './tracks';
import routes from './routes.json';
import Opening from './Opening';

/**
 * The landing page. Its pictures are EduPath's own screens, and choosing a
 * career changes all of them, so a visitor explores a real route before
 * making an account. Everything here is an example and none of it is a claim:
 * there are no user counts or testimonials because there are none to quote.
 */

/** How far along the example learner is. */
const EXAMPLE_STOP = 4;
const NEARBY_STOPS = 2;
const WAVE_BARS = 46;

const Careers = ({ track, onChoose }) => (
  <section id="careers" className="shell__in hero">
    <div>
      <h2 className="display">Your career,<br />week by week</h2>
      <p>EduPath plans the route to the job you want, and skips what you already know.</p>
      <div className="hero__actions">
        <StartFree />
        <a className="cta-lite round" href="#route">See the route</a>
      </div>
    </div>
    <div className="hero__symbol"><CareerSymbol role={track.name} /></div>
    <div className="hero__careers" role="group" aria-label="Choose a career">
      {TRACKS.map((item) => (
        <button key={item.name} type="button" aria-pressed={item === track} data-line={careerLineId(item.name)} onClick={() => onChoose(item)}>
          {item.name}<span className="num">{`${item.weeks} wk`}</span>
        </button>
      ))}
    </div>
  </section>
);

const Feature = ({ id, title, lead, children, flip = false, visual }) => (
  <section id={id} className={`shell__in feature ${flip ? 'feature--flip' : ''}`}>
    <h2 className="headline">{title}</h2>
    <Reveal className="feature__shot">{visual}</Reveal>
    <p className="feature__text"><b>{lead}</b> {children}</p>
  </section>
);

const RoutePreview = ({ track, stops, week }) => (
  <>
    <div className="panel__head"><h3>{track.name}</h3><span className="num soft">{`${track.weeks} weeks`}</span></div>
    <div className="panel--pad"><WeekStrip key={track.name} total={track.weeks} current={week} starts={stops.map((s) => s.week)} /></div>
    <ul className="rows">
      {stops.slice(EXAMPLE_STOP - NEARBY_STOPS, EXAMPLE_STOP + NEARBY_STOPS + 1).map((stop, i) => (
        <li key={stop.skill}>
          <span className="dot" data-state={i < NEARBY_STOPS ? 'done' : i === NEARBY_STOPS ? 'now' : 'later'} />
          {stop.skill}<span className="num soft">{`Week ${stop.week}`}</span>
        </li>
      ))}
    </ul>
  </>
);

const ANSWERS = ['Express skips to the next middleware', 'The request hangs until it times out', 'The server returns a 404'];

const TestPreview = () => (
  <div style={{ padding: 28 }}>
    <div className="segments">{Array.from({ length: 10 }, (_, i) => <i key={i} data-done={i < 3 || undefined} />)}</div>
    <p className="feature__question">An Express middleware never calls next() and sends no response. What happens?</p>
    <ul className="answers">
      {ANSWERS.map((answer, i) => (
        <li key={answer} className="answer" data-state={i === 1 ? 'right' : undefined}>
          <kbd>{'ABC'[i]}</kbd>{answer}{i === 1 && <em>Correct</em>}
        </li>
      ))}
    </ul>
  </div>
);

const VoicePreview = () => (
  <>
    <div className="panel__head"><h3>Tell me about a bug that took you days to find.</h3><span className="num soft">2 of 5</span></div>
    <div className="wave" aria-hidden="true">
      {Array.from({ length: WAVE_BARS }, (_, i) => (
        <i
          key={i}
          style={{
            '--h': (0.12 + Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.37)) * 0.88).toFixed(2),
            animationDelay: `-${(i * 97) % 1000}ms`,
            animationDuration: `${700 + ((i * 53) % 600)}ms`,
          }}
        />
      ))}
    </div>
  </>
);

const Tile = ({ title, text, children, wide = false }) => (
  <Reveal className={`panel tile ${wide ? 'tile--wide' : ''}`}>
    <div className="tile__visual">{children}</div>
    <h2 className="section-title">{title}</h2>
    <p className="soft">{text}</p>
  </Reveal>
);

const Home = () => {
  const [track, setTrack] = useState(TRACKS[0]);
  const page = React.useRef(null);

  React.useEffect(() => {
    if (!window.matchMedia || !window.ResizeObserver) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let scroll;
    const sync = () => {
      scroll?.destroy();
      scroll = reduced.matches ? null : new Lenis({
        autoRaf: true,
        anchors: true,
        stopInertiaOnNavigate: true,
        lerp: 0.1,
        syncTouch: false,
      });
    };
    sync();
    reduced.addEventListener('change', sync);
    return () => {
      reduced.removeEventListener('change', sync);
      scroll?.destroy();
    };
  }, []);

  React.useEffect(() => {
    const root = page.current;
    if (!window.matchMedia || !window.IntersectionObserver) return;
    root.classList.add('motion-enabled');
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
    const blocks = root.querySelectorAll('.hero > *, .headline, .feature__text, .landing__end > *');
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('arrived');
        observer.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -6% 0px' });
    blocks.forEach(el => observer.observe(el));
    let frame;
    function paint() {
      frame = null;
      const hero = root.querySelector('.opening');
      const box = hero.getBoundingClientRect();
      const progress = motion.matches ? Math.min(1, Math.max(0, -box.top / box.height)) : 0;
      if (progress !== 1 || hero.style.getPropertyValue('--scroll') !== '1')
        hero.style.setProperty('--scroll', progress);
    }
    function queue() { frame ??= requestAnimationFrame(paint); }
    paint();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    motion.addEventListener('change', queue);
    return () => {
      root.classList.remove('motion-enabled');
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      motion.removeEventListener('change', queue);
    };
  }, [track]);
  const stops = routes[track.name];
  const week = stops[EXAMPLE_STOP].week + 1;

  return (
    <div ref={page} className="landing" data-line={careerLineId(track.name)}>
      <Opening key={track.name} track={track} stops={stops} />
      <Careers track={track} onChoose={setTrack} />

      <Feature id="route" title="See the whole route before you start" lead="Every skill gets its weeks." visual={<RoutePreview track={track} stops={stops} week={week} />}>
        {`Nothing is scheduled before the thing it depends on. Timed for a ${TRACK_PACE_LEVEL} at ${TRACK_PACE_HOURS} hours a week.`}
      </Feature>
      <Feature flip title="Prove what you know, skip the rest" lead="One test finds your real level." visual={<TestPreview />}>
        Skills you score well on are shortened or dropped from your route.
      </Feature>
      <Feature title="Practise the interview out loud" lead="Answer by voice or by typing." visual={<VoicePreview />}>
        Each answer is scored, with what worked and what to fix.
      </Feature>

      <section className="shell__in tiles" aria-label="More in EduPath">
        <Tile wide title="Resume check" text="See how well your resume matches a job before you send it.">
          <div className="scorecard">
            <b>82</b>
            <div>{[['Keywords', 74], ['Formatting', 94], ['Impact', 62]].map(([label, value]) => <LabelledBar key={label} label={label} value={value} display="" />)}</div>
          </div>
        </Tile>
        <Tile title="Portfolio" text="Publish your work at its own address.">
          <span className="address">edupath/<em>asha</em></span>
        </Tile>
        <Tile title="This week" text="Always one next step, never a reading list.">
          <ul className="fan">
            {['Study the core concepts', 'Complete the exercises', 'Take the weekly quiz'].map((task, i) => (
              <li key={task} style={{ '--i': i }}><span className="dot" data-state={i ? 'later' : 'done'} />{task}</li>
            ))}
          </ul>
        </Tile>
        <Tile wide title="Replan when you slip" text="Miss a week and the plan can be rebuilt around it. Finished work stays finished.">
          <WeekStrip key={track.name} total={track.weeks} current={week} starts={stops.map((s) => s.week)} />
        </Tile>
      </section>

      <section className="shell__in start landing__end">
        <div>
          <h2 className="display">Start with<br />one test.</h2>
          <p>Free, and you can change career later. <Link className="text-link" to="/services">Compare the six careers</Link></p>
          <StartFree />
        </div>
        <CareerSymbol role={track.name} />
      </section>
    </div>
  );
};

export default Home;
