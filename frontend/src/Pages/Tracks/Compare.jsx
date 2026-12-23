import { careerLineId } from '../../design/careerLine';
import { TRACKS } from '../Home/tracks';
import { skillsFor, weeksIn } from '../HowItWorks/skills';

const LONGEST = Math.max(...TRACKS.map((track) => track.weeks));

const FACTS = [
  ['Study time', (skills) => `${Math.round(skills.reduce((sum, skill) => sum + skill.hours, 0))} hours`],
  ['Skills', (skills) => skills.length],
  ['Starts with', (skills) => skills[0].name],
  ['Longest skill', (skills) => skills.reduce((longest, skill) => (skill.hours > longest.hours ? skill : longest)).name],
  ['Last project', (skills) => skills.at(-1).build],
];

const listOf = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]);

/**
 * Any two jobs side by side. The bars share one scale. The roles are spelled
 * out because a phone lays the rows out as grids, which can strip them.
 */
const Compare = ({ pair, onPair, picked, onChoose }) => {
  // Choosing the job on the other side swaps the two, so a job is never
  // compared with itself.
  const change = (side, name) => onPair(pair[1 - side] === name ? [pair[1], pair[0]] : pair.map((old, i) => (i === side ? name : old)));
  const [left, right] = pair.map(skillsFor);
  // Said only when there is one. The names differ between plans for skills
  // that overlap, so finding none here does not mean there are none.
  const shared = left.map((skill) => skill.name).filter((name) => right.some((skill) => skill.name === name));

  return (
    <section className="lp-in jobs-compare">
      <h2>Torn between two?</h2>
      <table role="table">
        <caption className="sr-only">Two jobs compared</caption>
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col"><span className="sr-only">Fact</span></th>
            {pair.map((name, side) => (
              <th key={side} role="columnheader" scope="col">
                <select aria-label={side ? 'Second job' : 'First job'} value={name} onChange={(event) => change(side, event.target.value)}>
                  {TRACKS.map((track) => <option key={track.name}>{track.name}</option>)}
                </select>
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          <tr role="row" className="jobs-compare__weeks">
            <th role="rowheader" scope="row">Weeks</th>
            {pair.map((name, side) => {
              const weeks = weeksIn(skillsFor(name));
              return (
                <td key={side} role="cell" data-line={careerLineId(name)}>
                  <span aria-hidden="true">{name}</span><b>{weeks}</b><i aria-hidden="true" style={{ '--w': weeks / LONGEST }} />
                </td>
              );
            })}
          </tr>
          {FACTS.map(([label, read]) => (
            <tr key={label} role="row"><th role="rowheader" scope="row">{label}</th><td role="cell">{read(left)}</td><td role="cell">{read(right)}</td></tr>
          ))}
          {onChoose && (
            <tr role="row">
              <th role="rowheader" scope="row">Your pick</th>
              {pair.map((name, side) => (
                <td key={side} role="cell">
                  <button type="button" className={`${name === picked ? 'cta' : 'cta-lite'} round`} aria-pressed={name === picked} onClick={() => onChoose(name)}>
                    {name === picked ? 'Chosen' : 'Choose this job'}<span className="sr-only">{`, ${name}`}</span>
                  </button>
                </td>
              ))}
            </tr>
          )}
        </tbody>
      </table>
      <p className="lead" role="status">{shared.length > 0 && `Both include ${listOf(shared)}.`}</p>
    </section>
  );
};

export default Compare;
