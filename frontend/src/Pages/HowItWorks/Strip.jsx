import { layOut, skillsFor } from './skills';

/**
 * A plan as one bar per skill, as long as the hours it takes. The track is
 * the whole plan and the bars are what is left of it. For the eye only: the
 * words beside it always say the same thing.
 */
const Strip = ({ career, known = [], pointed = null, done = null, named = false, note = null }) => {
  const { at: end, parts } = layOut(skillsFor(career), known);
  return (
    <div className="how-strip" aria-hidden="true">
      {note && <span className="how-strip__note" style={{ '--w': 1 - end }}><em>{note}</em></span>}
      {parts.map((part, i) => (
        <i
          key={part.name}
          data-skipped={part.skipped || undefined}
          data-pointed={part.name === pointed || undefined}
          data-later={(done !== null && i >= done) || undefined}
          style={{ '--at': part.at, '--w': part.width }}
        >
          <b>{named && part.name}</b>
        </i>
      ))}
    </div>
  );
};

export default Strip;
