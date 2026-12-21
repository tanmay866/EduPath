import React from 'react';
import { Link } from 'react-router-dom';
import { LearnerShell, Card, Button, Loading } from '../../../design';
import QuizScreen from '../../Assessment/QuizPage/components/QuizScreen';
import { useTopOfPage } from './setup';
import './tests.css';

/**
 * Taking and finishing the aptitude and CS-fundamentals tests. Both run the
 * same stages, and a saved attempt opens in the same result.
 */
export const Page = ({ title = 'Result', children }) => (
  <LearnerShell title={title}>{children}</LearnerShell>
);

/** `answers` holds an option index per question, or null. */
export const QuizStage = ({ label, question, answers = [], onQuestionSelect, ...rest }) => {
  useTopOfPage();
  return (
    <QuizScreen
      title={label}
      question={question?.question}
      options={question?.options || []}
      isAnswered={(i) => answers[i] !== null && answers[i] !== undefined}
      onGo={onQuestionSelect}
      {...rest}
    />
  );
};

const verdictOf = (percentage) => {
  if (percentage >= 80) return 'Strong pass';
  return percentage >= 70 ? 'Passed' : 'Below the pass mark';
};

const describe = ({ correct, total, wrong, unanswered, percentage }) => [
  `You answered ${correct} of ${total} correctly`,
  wrong ? `, missed ${wrong}` : '',
  unanswered ? `, and left ${unanswered} unanswered` : '',
  percentage >= 70 ? '.' : '. You need 70% to pass.',
].join('');

export const ResultStage = ({ label, result, review = [], onRetry, onDone, formatTime }) => {
  useTopOfPage();
  const passed = result.percentage >= 70;

  return (
    <LearnerShell heading={(
      <div className="shell__head">
        <div>
          <Link className="setup-back" to="/assessment-hub">All tests</Link>
          <h1 className="shell__title">{`${label} result`}</h1>
        </div>
        <span className="soft">{`Time taken ${formatTime ? formatTime(result.timeTaken) : `${result.timeTaken}s`}`}</span>
      </div>
    )}>
      <section className="panel verdict">
        <div className="verdict__score" style={{ color: passed ? 'var(--color-green)' : 'var(--color-ink)' }}>
          {result.percentage}<small>%</small>
        </div>
        <div>
          <h2 className="section-title">{verdictOf(result.percentage)}</h2>
          <p>{describe(result)}</p>
        </div>
        {review.length > 0 && (
          <div className="segments verdict__marks" aria-hidden="true">
            {review.map((item, i) => <i key={i} data-right={item.isCorrect || undefined} />)}
          </div>
        )}
        <div className="verdict__actions">
          <Button onClick={onRetry}>Take it again</Button>
          <Button variant="secondary" onClick={onDone}>See all results</Button>
        </div>
      </section>

      {review.length > 0 && (
        <section className="panel checked">
          <div className="panel__head"><h2>Your answers</h2></div>
          <ol>
            {review.map((item, i) => (
              <li key={i}>
                <div>{item.question}</div>
                <span style={{ color: item.isCorrect ? 'var(--color-green)' : 'var(--color-clay)' }}>{item.isCorrect ? 'Correct' : 'Missed'}</span>
                {!item.isCorrect && item.answer && <p>{`Correct answer: ${item.answer}`}</p>}
              </li>
            ))}
          </ol>
        </section>
      )}
    </LearnerShell>
  );
};

export const LoadingStage = ({ label = 'Loading' }) => (
  <Page><Card><Loading label={label} /></Card></Page>
);
