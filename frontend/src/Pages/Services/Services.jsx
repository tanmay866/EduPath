import React from 'react';
import { Link } from 'react-router-dom';
import StartLink from '../../component/StartLink';
import { CareerSymbol } from '../../design';
import { careerLineId } from '../../design/careerLine';
import { TRACKS, TRACK_PACE_HOURS, TRACK_PACE_LEVEL } from '../Home/tracks';

/** Enough to draw a card-sized symbol; six full ones would be wasted work. */
const CARD_PARTICLES = 950;

/** The six careers side by side, each with its symbol. */
const Services = () => (
  <div className="shell__in careers">
    <header>
      <h1 className="display">Six careers. One plan, cut to fit you.</h1>
      <p>
        {`Each is a sequence of skills where nothing comes before what it depends on. Weeks assume a ${TRACK_PACE_LEVEL} at ${TRACK_PACE_HOURS} hours a week. Anything you already know is not scheduled at all.`}
      </p>
    </header>

    <div className="careers__grid">
      {TRACKS.map((track) => (
        <article key={track.name} className="panel career" data-line={careerLineId(track.name)}>
          <CareerSymbol role={track.name} particles={CARD_PARTICLES} />
          <h2 className="section-title">{track.name}</h2>
          <p className="soft">{track.summary}</p>
          <p className="career__stack">{track.stack}</p>
          <p className="num career__facts"><span>{`${track.weeks} weeks`}</span><span>{`${track.nodes} skills`}</span></p>
        </article>
      ))}
    </div>

    <footer className="careers__end">
      <p>Not sure? Pick the closest. The test narrows the plan to what you are missing, and you can change career in your profile at any time.</p>
      <div>
        <StartLink className="cta">Take the test</StartLink>
        <Link className="cta-lite" to="/work">How it works</Link>
      </div>
    </footer>
  </div>
);

export default Services;
