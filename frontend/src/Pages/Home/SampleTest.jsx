import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import StartFree from './StartFree';

const noteFor = (option, picked, right) => {
  if (picked === null) return null;
  if (option === right) return 'Correct';
  return option === picked ? 'Your answer' : null;
};

const stateFor = (option, picked, right) => {
  if (picked === null) return undefined;
  if (option === right) return 'right';
  return option === picked ? 'wrong' : 'other';
};

/** Questions of the kind the skill test asks, answerable on the page. */
const SampleTest = ({ questions }) => {
  const [index, setIndex] = useState(0);
  const [picks, setPicks] = useState([]);
  const heading = useRef(null);

  const question = questions[index];
  const picked = picks[index] ?? null;
  const last = index === questions.length - 1;
  const score = picks.filter((pick, i) => pick === questions[i].right).length;

  // The first pick counts, as it would for somebody finding their level.
  const pick = (option) => { if (picked === null) setPicks([...picks, option]); };
  // The button pressed goes away, so the keyboard moves to the new question.
  const show = (next, kept) => {
    flushSync(() => { setIndex(next); setPicks(kept); });
    heading.current?.focus({ preventScroll: true });
  };

  return (
    <div className="sample">
      <div className="segments" aria-hidden="true">
        {questions.map((q, i) => <i key={q.ask} data-done={i <= index || undefined} />)}
      </div>
      <p id="sample-question" ref={heading} tabIndex={-1} className="feature__question">
        <span className="sr-only">{`Question ${index + 1} of ${questions.length}. `}</span>{question.ask}
      </p>
      <ul key={index} className="answers" aria-labelledby="sample-question">
        {question.options.map((text, i) => {
          const note = noteFor(i, picked, question.right);
          return (
            <li key={text}>
              <button
                type="button"
                className="answer"
                data-state={stateFor(i, picked, question.right)}
                // Not `disabled`, which would drop the keyboard's place.
                aria-disabled={picked !== null || undefined}
                onClick={() => pick(i)}
              >
                <kbd aria-hidden="true">{'ABC'[i]}</kbd><span>{text}</span>{note && <em>{note}</em>}
              </button>
            </li>
          );
        })}
      </ul>

      <p role="status" className="sample__why">
        {picked !== null && <><b>{picked === question.right ? 'That’s right.' : 'Not quite.'}</b> {question.why}</>}
      </p>

      {picked !== null && (
        <div className="sample__next">
          {last ? (
            <>
              <b>{`You got ${score} of ${questions.length}.`}</b>
              <StartFree />
              <button type="button" className="cta-lite round" onClick={() => show(0, [])}>Try again</button>
            </>
          ) : (
            <button type="button" className="cta round" onClick={() => show(index + 1, picks)}>Next question</button>
          )}
        </div>
      )}
    </div>
  );
};

export default SampleTest;
