import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import StartFree from './StartFree';

/** Three questions of the kind the skill test asks, answerable on the page. */
const QUESTIONS = [
  {
    ask: 'An Express middleware never calls next() and sends no response. What happens?',
    options: ['Express skips to the next middleware', 'The request hangs until it times out', 'The server returns a 404'],
    right: 1,
    why: 'Express waits for the middleware to either call next() or send a response. Until one happens, the browser keeps waiting.',
  },
  {
    ask: 'You LEFT JOIN customers to orders. What happens to a customer with no orders?',
    options: ['The customer is left out', 'The query fails', 'The customer appears, with the order columns empty'],
    right: 2,
    why: 'A LEFT JOIN keeps every row from the first table. Where nothing matches, the other table’s columns are filled with NULL.',
  },
  {
    ask: 'A Docker container saved files inside itself, with no volume. You delete the container. Where are the files?',
    options: ['They are deleted with it', 'They stay on your computer', 'They move into the image'],
    right: 0,
    why: 'Files written inside a container belong to that container. A volume keeps them somewhere that outlives it.',
  },
];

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

const SampleTest = () => {
  const [index, setIndex] = useState(0);
  const [picks, setPicks] = useState([]);
  const heading = useRef(null);

  const question = QUESTIONS[index];
  const picked = picks[index] ?? null;
  const last = index === QUESTIONS.length - 1;
  const score = picks.filter((pick, i) => pick === QUESTIONS[i].right).length;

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
        {QUESTIONS.map((q, i) => <i key={q.ask} data-done={i <= index || undefined} />)}
      </div>
      <p id="sample-question" ref={heading} tabIndex={-1} className="feature__question">
        <span className="sr-only">{`Question ${index + 1} of ${QUESTIONS.length}. `}</span>{question.ask}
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
              <b>{`You got ${score} of ${QUESTIONS.length}.`}</b>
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
