import { careerLineId } from '../../design/careerLine';
import { TRACKS } from '../Home/tracks';
import { layOut, skillsFor, weeksIn, weeksLeft } from './skills';
import Strip from './Strip';

const DONE = 4;
const WEEKS_BEHIND = 3;

/** What happens to a plan when life does, each drawn on the plan itself. */
const Changes = ({ career }) => {
  const skills = skillsFor(career);
  const whole = weeksIn(skills);
  const passed = skills[2].name;
  const here = layOut(skills, []).parts[DONE].at;
  const other = TRACKS[(TRACKS.findIndex((track) => track.name === career) + 1) % TRACKS.length].name;

  return (
    <section className="lp-in how-change">
      <h2>Plans change. Yours can too.</h2>
      <ul>
        <li>
          <div><h3>You learned something elsewhere</h3><p>Pass its test, then update your plan. Skills you pass leave it.</p></div>
          <div className="how-change__draw">
            <p>{`Before, ${whole} weeks`}</p><Strip career={career} />
            <p>{`After passing ${passed}, ${weeksLeft(career, [passed])} weeks`}</p><Strip career={career} known={[passed]} />
          </div>
        </li>
        <li>
          <div><h3>You fell behind</h3><p>EduPath shows by how much. Finished work stays finished, and you carry on from the same skill.</p></div>
          <div className="how-change__draw how-change__draw--late" style={{ '--here': here, '--due': here + WEEKS_BEHIND / whole }}>
            <Strip career={career} done={DONE} />
            <p><span>You are here</span><span>{`Planned for today, ${WEEKS_BEHIND} weeks on`}</span></p>
          </div>
        </li>
        <li>
          <div><h3>You want a different job</h3><p>Make a new plan. The old one stays in your saved plans.</p></div>
          <div className="how-change__draw">
            <p>{`Saved, ${career}`}</p><Strip career={career} done={0} />
            <div data-line={careerLineId(other)}><p>{`New, ${other}, ${weeksIn(skillsFor(other))} weeks`}</p><Strip career={other} /></div>
          </div>
        </li>
      </ul>
    </section>
  );
};

export default Changes;
