import { describe, test, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import QuizLayout from './QuizLayout';

const question = { _id: 'q1', question: 'Which one?', options: [{ text: 'First' }, { text: 'Second' }] };

const show = (props = {}) => {
  const onSelectOption = vi.fn();
  render(
    <QuizLayout
      currentQuestionIndex={0} currentQuestion={question} questions={[question]} answers={[]} markedForReview={[]}
      timer={60} setTimer={vi.fn()} onTimeUp={vi.fn()} onSelectOption={onSelectOption} {...props}
    />,
  );
  return onSelectOption;
};

describe('letter shortcuts', () => {
  test('pick the matching answer', async () => {
    const onSelectOption = show();
    await userEvent.keyboard('b');
    expect(onSelectOption).toHaveBeenCalledWith(0, 1);
  });

  test('do nothing once the time is up', async () => {
    const onSelectOption = show({ timer: 0 });
    await userEvent.keyboard('b');
    expect(onSelectOption).not.toHaveBeenCalled();
  });

  test('do nothing while the submit dialog is open', async () => {
    const onSelectOption = show({ showSubmitModal: true });
    await userEvent.keyboard('b');
    expect(onSelectOption).not.toHaveBeenCalled();
  });
});
