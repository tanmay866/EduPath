import { careerLineId } from '../../design/careerLine';
import { TRACKS } from './tracks';
import { HOURS, planFor } from './plans';

/** Every career at every pace. Choosing one redraws the plan at the top. */
const CareerTable = ({ career, onCareer }) => {
  const showPlan = (name) => {
    onCareer(name);
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const planner = document.getElementById('planner');
    // The keyboard goes with the page, or the next Tab would jump back here.
    planner?.focus({ preventScroll: true });
    planner?.scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
  };

  return (
    <section id="careers" className="lp-in careers-table">
      <h2>Six jobs, timed to your week</h2>
      <table>
        <caption>Weeks to finish each plan from scratch. Choose a job to see its skills.</caption>
        <thead>
          <tr>
            <th scope="col">Job</th>
            <th scope="col">What you learn</th>
            {HOURS.map((hours) => <th key={hours} scope="col">{`${hours} hours a week`}</th>)}
          </tr>
        </thead>
        <tbody>
          {TRACKS.map((track) => (
            <tr key={track.name} data-line={careerLineId(track.name)} data-active={track.name === career || undefined}>
              <th scope="row">
                <button type="button" aria-pressed={track.name === career} onClick={() => showPlan(track.name)}>{track.name}</button>
              </th>
              <td className="careers-table__stack">{track.stack}</td>
              {HOURS.map((hours) => (
                <td key={hours} data-hours={`${hours} h a week`}>{planFor(track.name, hours).weeks}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
};

export default CareerTable;
