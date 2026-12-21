import React, { useId } from 'react';
import { Link } from 'react-router-dom';
import { LearnerShell, Button, InlineMessage } from '../../../design';
import TestArt from './TestArt';
import './tests.css';

/** One option from a few, all visible. Native radios, so arrow keys work. */
export const Choice = ({ label, hint, options, value, onChange, wide = false }) => {
  const id = useId();
  return (
    <fieldset className={`choice ${wide ? 'choice--wide' : ''}`} style={{ '--n': options.length }} aria-describedby={hint ? `${id}-hint` : undefined}>
      <legend>{label}</legend>
      <div>
        {options.map((option) => (
          <label key={option.value}>
            <input type="radio" name={id} checked={option.value === value} onChange={() => onChange(option.value)} />
            {option.label}
          </label>
        ))}
      </div>
      {hint && <p id={`${id}-hint`} className="setup__hint" style={{ marginTop: 8 }}>{hint}</p>}
    </fieldset>
  );
};

const COUNTS = [5, 10, 15, 20].map((n) => ({ value: n, label: String(n) }));

export const QuestionCount = (props) => <Choice label="Number of questions" options={COUNTS} {...props} />;

/**
 * Setting a test up, on one page: the choices and the start button beside
 * what to expect. It replaced a briefing, a form and a rules page with a
 * checkbox, which were three screens before the first question.
 */
export const TestSetup = ({
  art, title, intro, about, resultsPath, children, summary, marks, error,
  startLabel = 'Start the test', loadingLabel, loading, disabled, onStart,
}) => (
  <LearnerShell heading={(
    <div className="shell__head setup-head">
      <div>
        <Link className="setup-back" to="/assessment-hub">All tests</Link>
        <h1 className="shell__title">{title}</h1>
        <p>{intro}</p>
      </div>
      <Link className="text-link" to={resultsPath}>Past results</Link>
    </div>
  )}>
    <div className="setup">
      <section className="panel" aria-label="Set up">
        <div className="setup__fields">{children}</div>
        <div className="setup__start">
          <div>
            <p aria-live="polite">{summary}</p>
            <div className="segments" aria-hidden="true">
              {Array.from({ length: marks }, (_, i) => <i key={i} style={{ '--i': i }} />)}
            </div>
          </div>
          <Button onClick={onStart} loading={loading} loadingLabel={loadingLabel} disabled={disabled}>{startLabel}</Button>
          {error && <InlineMessage tone="error" style={{ flex: '1 1 100%', borderRadius: 8 }}>{error}</InlineMessage>}
        </div>
      </section>

      <section className="panel test-card setup__about" aria-label="What to expect">
        <div className="test-card__art" aria-hidden="true"><TestArt kind={art} /></div>
        <ul>{about.map(([lead, detail]) => <li key={lead}><b>{lead}</b><span>{detail}</span></li>)}</ul>
      </section>
    </div>
  </LearnerShell>
);

export default TestSetup;
