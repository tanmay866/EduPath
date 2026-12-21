import { useCallback, useEffect } from 'react';
import QuizScreen from './QuizScreen';

/** The skill test: its countdown, and its way of keeping answers. */
const QuizLayout = ({
  resumed = false,
  assessment,
  currentQuestionIndex,
  currentQuestion,
  questions,
  selectedAnswer,
  timer,
  setTimer,
  answers,
  markedForReview,
  allAnswered,
  showSubmitModal,
  onSelectOption,
  onMarkForReview,
  onPrevious,
  onNext,
  onQuestionSelect,
  onTimeUp,
  onSubmitClick,
  onConfirmSubmit,
  onCancelSubmit,
}) => {
  // The countdown lived inside the old timer component; it moves here with the
  // rest of the chrome so the display and the tick stay in one place.
  useEffect(() => {
    if (timer <= 0) return undefined;
    const id = setTimeout(() => setTimer(timer - 1), 1000);
    return () => clearTimeout(id);
  }, [timer, setTimer]);

  useEffect(() => {
    if (timer === 0) onTimeUp?.();
  }, [timer, onTimeUp]);

  const select = useCallback(
    (option) => onSelectOption(currentQuestionIndex, option),
    [onSelectOption, currentQuestionIndex],
  );

  return (
    <QuizScreen
      title={assessment?.topicName || assessment?.topic?.name || 'Skill test'}
      note={assessment?.difficulty || 'beginner'}
      clock={timer > 0 ? `${Math.floor(timer / 60)}:${String(timer % 60).padStart(2, '0')}` : '--:--'}
      message={resumed ? 'Picked up where you left off. Your earlier answers are still here.' : null}
      question={currentQuestion?.question}
      options={(currentQuestion?.options || []).map((option) => option?.text ?? option)}
      index={currentQuestionIndex}
      total={questions?.length || 0}
      // selectedAnswer is the stored { questionIndex, selectedOptionIndex }
      // for this question (or undefined), not the option itself.
      selected={selectedAnswer?.selectedOptionIndex ?? null}
      // answers is keyed by questionIndex, not array position: it fills in
      // the order questions were first answered.
      isAnswered={(i) => Boolean(answers?.some((a) => a.questionIndex === i))}
      isMarked={(i) => Boolean(markedForReview?.includes?.(i))}
      answeredCount={Array.isArray(answers) ? answers.filter(Boolean).length : 0}
      mark={onMarkForReview}
      locked={timer === 0}
      nextDisabled={!selectedAnswer}
      submitDisabled={!selectedAnswer && !allAnswered}
      onSelect={select}
      onPrevious={onPrevious}
      onNext={onNext}
      onGo={onQuestionSelect}
      onSubmit={onSubmitClick}
      showSubmitModal={showSubmitModal}
      onConfirmSubmit={onConfirmSubmit}
      onCancelSubmit={onCancelSubmit}
    />
  );
};

export default QuizLayout;
