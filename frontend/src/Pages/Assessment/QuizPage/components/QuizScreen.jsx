import { useEffect, useRef } from 'react';
import { Button, Modal } from '../../../../design';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

/**
 * One question at a time, for every timed test. It draws and reports; the
 * clock and the answers belong to whoever renders it, because the skill test
 * and the practice tests keep them differently.
 */
const QuizScreen = ({
  title, note, clock, message, question, options = [], index, total, selected = null,
  isAnswered, isMarked, answeredCount, mark, locked = false, nextDisabled = false, submitDisabled = false,
  onSelect, onPrevious, onNext, onGo, onSubmit, showSubmitModal, onConfirmSubmit, onCancelSubmit,
}) => {
  const isLast = index === total - 1;
  const optionRefs = useRef([]);

  /**
   * Arrow-key movement within the option group.
   *
   * A radio group is expected to move and select with the arrow keys, wrapping
   * at both ends; Tab is expected to leave the group entirely. Space also
   * selects, because a keyboard user who has arrowed onto an option without
   * committing to it will reach for it.
   */
  const onOptionKeyDown = (event, from) => {
    const count = options.length;
    if (count === 0) return;
    const move = (to) => {
      event.preventDefault();
      const target = (to + count) % count;
      optionRefs.current[target]?.focus();
      onSelect(target);
    };

    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowRight': move(from + 1); break;
      case 'ArrowUp':
      case 'ArrowLeft': move(from - 1); break;
      case 'Home': move(0); break;
      case 'End': move(count - 1); break;
      case ' ': event.preventDefault(); onSelect(from); break;
      default: break;
    }
  };

  // The letters beside the options are real shortcuts. Ignored while a dialog
  // is open, while typing, and with a modifier held, so Cmd+C still copies.
  useEffect(() => {
    const onKey = (event) => {
      if (locked || showSubmitModal || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target instanceof Element && event.target.closest('input, textarea, select')) return;
      const letter = LETTERS.indexOf(event.key.toUpperCase());
      if (letter < 0 || letter >= options.length) return;
      onSelect(letter);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [options.length, onSelect, showSubmitModal, locked]);

  return (
    <main className="quiz">
      <header className="quiz__bar">
        <span>{title}</span>
        {note && <span className="soft">{note}</span>}
        <span className="num" style={{ marginLeft: 'auto' }}>{clock}</span>
      </header>
      <div className="quiz__cols">
        <section>
          <div className="segments" aria-hidden="true">
            {Array.from({ length: total }, (_, i) => <i key={i} data-done={i <= index || undefined} />)}
          </div>

          {/* Moving between questions changes everything with no announcement.
              The clock is deliberately not in here: a region that spoke every
              second would make the quiz unusable. */}
          <p aria-live="polite" className="sr-only">
            Question {index + 1} of {total}. {answeredCount} answered.{isMarked?.(index) ? ' Marked for review.' : ''}
          </p>

          {message && <p className="soft" style={{ margin: '24px 0 0' }}>{message}</p>}

          <h1 id="quiz-question" key={index} className="quiz__question">{question}</h1>

          {/* A radio group, not four buttons: a screen reader reads "option 2
              of 4, selected", and the question is its label. */}
          <div role="radiogroup" aria-labelledby="quiz-question" className="answers">
            {options.map((option, i) => (
              <button
                key={i}
                ref={(el) => { optionRefs.current[i] = el; }}
                type="button"
                role="radio"
                aria-checked={selected === i}
                // One Tab stop for the whole group. Nothing chosen yet puts
                // the stop on the first option.
                tabIndex={selected === i || (selected === null && i === 0) ? 0 : -1}
                onKeyDown={(e) => onOptionKeyDown(e, i)}
                onClick={() => onSelect(i)}
                className="answer"
              >
                <kbd aria-hidden="true">{LETTERS[i]}</kbd>
                <span>{option}</span>
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, marginTop: 28 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              <Button variant="quiet" onClick={onPrevious} disabled={index === 0}>Previous</Button>
              {mark && <Button variant="quiet" onClick={mark}>{isMarked?.(index) ? 'Unmark' : 'Mark for review'}</Button>}
            </div>
            {isLast
              ? <Button onClick={onSubmit} disabled={submitDisabled}>Submit</Button>
              : <Button onClick={onNext} disabled={nextDisabled}>Next question</Button>}
          </div>
        </section>

        <aside className="panel quiz__side">
          <div className="panel__head"><h2>{`${answeredCount} of ${total} answered`}</h2></div>
          <div className="quiz__grid">
            {Array.from({ length: total }, (_, i) => {
              const answered = isAnswered(i);
              const marked = isMarked?.(i);
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => onGo(i)}
                  aria-current={i === index ? 'true' : undefined}
                  data-state={marked ? 'marked' : answered ? 'answered' : undefined}
                  aria-label={`Question ${i + 1}${answered ? ', answered' : ''}${marked ? ', marked for review' : ''}`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          <div style={{ padding: '14px 20px', borderTop: '1px solid var(--color-line)' }}>
            <Button variant="secondary" fullWidth onClick={onSubmit}>Submit now</Button>
          </div>
        </aside>
      </div>

      <Modal
        open={showSubmitModal}
        onClose={onCancelSubmit}
        title="Submit your answers?"
        actions={
          <>
            <Button autoFocus variant="secondary" onClick={onCancelSubmit}>Cancel</Button>
            <Button onClick={onConfirmSubmit}>Submit</Button>
          </>
        }
      >
        You have answered {answeredCount} of {total}. Answers cannot be changed after submitting.
      </Modal>
    </main>
  );
};

export default QuizScreen;
