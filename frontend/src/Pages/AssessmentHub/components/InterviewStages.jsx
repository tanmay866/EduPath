import React from 'react';
import { Link } from 'react-router-dom';
import { LearnerShell, Button, Toggle, InlineMessage, Loading, Modal, Field } from '../../../design';
import { TestSetup } from './TestSetup';
import { useTopOfPage } from './setup';
import './tests.css';

/** Scores out of ten, so they have their own bands. */
const toneOf = (score) => {
  if (score >= 8) return 'var(--color-green)';
  return score >= 5 ? 'var(--color-ink)' : 'var(--color-clay)';
};

const Bars = ({ count }) => (
  <div className="wave" aria-hidden="true">
    {Array.from({ length: count }, (_, i) => (
      <i key={i} style={{ '--h': (0.25 + Math.abs(Math.sin(i * 1.3)) * 0.75).toFixed(2), animationDelay: `-${i * 110}ms` }} />
    ))}
  </div>
);

const Points = ({ groups }) => {
  const shown = groups.filter(({ items }) => items?.length > 0);
  if (!shown.length) return null;
  return (
    <div className={`points ${shown.length === 1 ? 'points--one' : ''}`}>
      {shown.map(({ title, items, tone }) => (
        <div key={title} style={{ '--tone': tone }}>
          <h3>{title}</h3>
          <ul>{items.map((item, i) => <li key={i}><span>{item}</span></li>)}</ul>
        </div>
      ))}
    </div>
  );
};

/* ── Setting up ── */
const ABOUT = [
  ['Speak or type', 'Speaking needs a microphone and Chrome, Edge or Safari. Typing works everywhere.'],
  ['Scored one answer at a time', 'You see what worked and what to fix before the next question.'],
  ['No clock', 'Take the time you need to think.'],
];

export const InterviewSetup = ({
  role, roles, onRole, total, aloud, onAloud, voiceName, onVoiceHint, onStart,
}) => (
  <TestSetup
    art="interview"
    title="Mock interview"
    intro="Questions for the job you want, asked one at a time. Answer them out loud, the way you will on the day."
    about={ABOUT}
    resultsPath="/assessment-hub/mock-interview/results"
    summary={`${total} questions, no time limit`}
    marks={total}
    startLabel="Start the interview"
    disabled={!role}
    onStart={onStart}
  >
    {/* From the profile, so the usual path is to press start. Changing it
        here does not change the profile. */}
    <Field label="Role" help="From your profile. Changing it here is only for this interview.">
      <select value={role} onChange={(e) => onRole(e.target.value)}>
        {!role && <option value="">Choose a role…</option>}
        {roles.map((name) => <option key={name} value={name}>{name}</option>)}
      </select>
    </Field>

    <div className="setup__row">
      <div>
        <b>Read questions aloud</b>
        <p>{aloud ? 'Questions and feedback are spoken as well as shown.' : 'Questions and feedback are only shown.'}</p>
        {/* Names the voice, because knowing it belongs to the browser is what
            makes the setting worth opening. */}
        {aloud && voiceName && (
          <p>
            {`You will hear ${voiceName}, a voice from your browser. `}
            <button type="button" className="link-button" onClick={() => onVoiceHint(true)}>Change it in Settings</button>
            {' or '}
            <button type="button" className="link-button" onClick={() => onVoiceHint(false)}>keep it</button>
          </p>
        )}
      </div>
      <Toggle checked={aloud} onChange={onAloud} label="Read questions aloud" />
    </div>
  </TestSetup>
);

/* ── One question ── */
/** The button just pressed goes away, so focus moves to what replaced it. */
const takeFocus = (element) => element?.focus();

const Feedback = ({ feedback, last, onNext }) => (
  <section ref={takeFocus} tabIndex={-1} className="panel" aria-label="Feedback" style={{ marginTop: 28 }}>
    <div className="verdict">
      <div className="verdict__score" style={{ color: toneOf(feedback.score) }}>{feedback.score}<small>/10</small></div>
      <p>{feedback.feedback}</p>
    </div>
    <Points groups={[
      { title: 'What worked', items: feedback.strengths, tone: 'var(--color-green)' },
      { title: 'What to fix', items: feedback.improvements, tone: 'var(--color-clay)' },
    ]} />
    <div className="setup__start" style={{ justifyContent: 'flex-end' }}>
      <Button onClick={onNext}>{last ? 'Finish and see the summary' : 'Next question'}</Button>
    </div>
  </section>
);

const wordsIn = (text) => text.trim().split(/\s+/).filter(Boolean).length;

const AnswerBox = ({ answer, onAnswer, answerError, scoring, onSubmit, recording, canRecord, micError, onRecord }) => (
  <div className="talk">
    <div className="talk__label">
      <label htmlFor="interview-answer">Your answer</label>
      <span className="soft">{recording ? 'Listening' : `${wordsIn(answer)} words`}</span>
      <span className="sr-only" role="status">{recording ? 'Listening' : ''}</span>
    </div>
    <textarea id="interview-answer" value={answer} onChange={onAnswer} placeholder="Speak, or type your answer here" />

    {(micError || !canRecord) && (
      <InlineMessage tone="error" style={{ marginTop: 14, borderRadius: 8 }}>
        {micError || 'This browser cannot record speech. Chrome, Edge and Safari can, and typing works everywhere.'}
      </InlineMessage>
    )}
    {answerError && <InlineMessage tone="error" style={{ marginTop: 14, borderRadius: 8 }}>{answerError}</InlineMessage>}

    <div className="talk__bar">
      <Button variant="secondary" onClick={onRecord} disabled={!canRecord || scoring}>
        {recording ? 'Stop recording' : 'Record answer'}
      </Button>
      {recording && <Bars count={18} />}
      <Button onClick={onSubmit} loading={scoring} loadingLabel="Scoring…" disabled={!answer.trim()}>Submit answer</Button>
    </div>
  </div>
);

export const InterviewQuestion = ({
  role, number, total, question, loading, error, onRetry, feedback, scores = [], onNext,
  speaking, onStopSpeaking, leaving, onLeaving, onLeave, ...answering
}) => {
  useTopOfPage();
  const ready = !loading && !error;

  return (
    <main className="quiz">
      <header className="quiz__bar">
        <span>Mock interview</span>
        <span className="soft">{role}</span>
        <span style={{ marginLeft: 'auto' }}><Button variant="quiet" onClick={() => onLeaving(true)}>Leave</Button></span>
      </header>

      <div className="quiz__cols">
        <section>
          <div className="segments" aria-hidden="true">
            {Array.from({ length: total }, (_, i) => <i key={i} data-done={i < number || undefined} />)}
          </div>
          <p className="sr-only" aria-live="polite">{`Question ${number} of ${total}`}</p>

          {loading && <Loading label="Writing the question" style={{ padding: '90px 20px' }} />}
          {error && (
            <div style={{ marginTop: 44 }}>
              <InlineMessage tone="error" style={{ borderRadius: 8, marginBottom: 16 }}>{error}</InlineMessage>
              <Button onClick={onRetry}>Try again</Button>
            </div>
          )}

          {ready && speaking && (
            <div className="talk__reading">
              <Bars count={9} />
              <span>Reading aloud</span>
              <Button variant="quiet" onClick={onStopSpeaking}>Stop</Button>
            </div>
          )}
          {ready && <h1 key={number} ref={takeFocus} tabIndex={-1} className="quiz__question" style={speaking ? { marginTop: 18 } : undefined}>{question}</h1>}
          {ready && !feedback && <AnswerBox {...answering} />}
          {ready && feedback && <Feedback feedback={feedback} last={number >= total} onNext={onNext} />}
        </section>

        <aside className="panel quiz__side">
          <div className="panel__head"><h2>{`Question ${number} of ${total}`}</h2></div>
          <ol className="scores">
            {Array.from({ length: total }, (_, i) => {
              const scored = scores[i] !== undefined;
              return (
                <li key={i} aria-current={i + 1 === number ? 'step' : undefined}>
                  <span className="dot" data-state={scored ? 'done' : i + 1 === number ? 'now' : 'later'} />
                  {`Question ${i + 1}`}
                  {scored && <span className="num">{`${scores[i]}/10`}</span>}
                </li>
              );
            })}
          </ol>
        </aside>
      </div>

      <Modal
        open={leaving}
        onClose={() => onLeaving(false)}
        title="Leave the interview?"
        actions={
          <>
            <Button autoFocus variant="secondary" onClick={() => onLeaving(false)}>Keep going</Button>
            <Button onClick={onLeave}>Leave interview</Button>
          </>
        }
      >
        Your answers so far will not be saved. Finish all {total} questions to keep the result.
      </Modal>
    </main>
  );
};

/* ── The summary, live or saved ── */
const dateOf = (value) => new Date(value).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

export const InterviewSummary = ({ data, onAgain, onResults }) => {
  useTopOfPage();
  const recommendation = String(data.recommendation || '').replace(/_/g, ' ');

  return (
    <LearnerShell heading={(
      <div className="shell__head">
        <div>
          <Link className="setup-back" to="/assessment-hub">All tests</Link>
          <h1 className="shell__title">Interview result</h1>
          <p>{[data.role, data.createdAt && dateOf(data.createdAt)].filter(Boolean).join(', ')}</p>
        </div>
      </div>
    )}>
      <section className="panel">
        <div className="verdict">
          <div className="verdict__score" style={{ color: toneOf(data.overallScore) }}>{data.overallScore}<small>/10</small></div>
          <div>
            {recommendation && <h2 className="section-title" style={{ textTransform: 'capitalize' }}>{recommendation}</h2>}
            <p>{data.summary}</p>
          </div>
          <div className="verdict__actions">
            <Button onClick={onAgain}>Interview again</Button>
            <Button variant="secondary" onClick={onResults}>See all results</Button>
          </div>
        </div>
        <Points groups={[
          { title: 'Strengths', items: data.topStrengths, tone: 'var(--color-green)' },
          { title: 'Work on', items: data.areasToImprove, tone: 'var(--color-clay)' },
        ]} />
        {data.advice && (
          <div className="points points--one"><div><h3>Before the next one</h3><p>{data.advice}</p></div></div>
        )}
      </section>

      {data.results?.length > 0 && (
        <section className="panel checked">
          <div className="panel__head"><h2>Question by question</h2></div>
          <ol>
            {data.results.map((r, i) => (
              <li key={i}>
                <div>{r.question}</div>
                <span className="num" style={{ color: toneOf(r.evaluation?.score ?? 0) }}>{`${r.evaluation?.score ?? '—'}/10`}</span>
                {r.evaluation?.feedback && <p>{r.evaluation.feedback}</p>}
              </li>
            ))}
          </ol>
        </section>
      )}
    </LearnerShell>
  );
};
