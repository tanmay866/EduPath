import { useState } from 'react';
import { oneOf } from '../Home/tracks';
import { PACE, skillsFor } from './skills';

const about = (hours) => {
  const weeks = Math.max(1, Math.round(hours / PACE));
  return `${Math.round(hours)} hours. About ${weeks} ${weeks === 1 ? 'week' : 'weeks'} at ${PACE} hours a week.`;
};

/** One entry of the plan at a time, with what it needs and what it makes. */
const OneSkill = ({ career }) => {
  const skills = skillsFor(career);
  const [index, setIndex] = useState(Math.floor(skills.length / 3));
  const last = skills.length - 1;
  const skill = skills[index];
  const move = (by) => setIndex(Math.min(last, Math.max(0, index + by)));

  return (
    <section className="lp-band">
      <div className="lp-in how-skill">
        <div>
          <h2>Every skill ends in something you built</h2>
          <p className="lead">None comes before the skills it needs.</p>
        </div>
        <div className="how-skill__card">
          {/* Only the name is announced; the rest is there to be read. */}
          <p className="how-skill__name" role="status"><span>{skill.name}</span></p>
          <div className="how-skill__bar">
            <p>{`Skill ${index + 1} of ${skills.length} for ${oneOf(career)}`}</p>
            <div>
              <button type="button" className="cta-lite round" aria-disabled={index === 0 || undefined} onClick={() => move(-1)}>Previous</button>
              <button type="button" className="cta-lite round" aria-disabled={index === last || undefined} onClick={() => move(1)}>Next skill</button>
            </div>
          </div>
          <dl>
            <div><dt>Project</dt><dd>{skill.build}</dd></div>
            <div><dt>Needs first</dt><dd>{skill.needs.length ? skill.needs.join(' and ') : 'Nothing. You can start here.'}</dd></div>
            <div><dt>Takes</dt><dd>{about(skill.hours)}</dd></div>
          </dl>
        </div>
      </div>
    </section>
  );
};

export default OneSkill;
