import { describe, test, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

import { useQuizLogic } from './useQuizLogic';
import { submitQuiz } from '../../../Services/assessmentService';

vi.mock('../../../Services/assessmentService');
vi.mock('../../../../design/toast', () => ({ toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() } }));

const props = {
  assessment: { sessionId: 's1' }, questions: [{}], answers: [], currentQuestionIndex: 0,
  quizStarted: true, setShowSubmitModal: vi.fn(), navigate: vi.fn(),
};

beforeEach(() => { submitQuiz.mockReset(); vi.spyOn(console, 'error').mockImplementation(() => {}); });

describe('handing the quiz in', () => {
  test('time running out sends it once, however often the page draws again', async () => {
    submitQuiz.mockResolvedValue({ data: { data: { resultId: 'r1' } } });
    const { result, rerender } = renderHook(() => useQuizLogic(props));
    await act(async () => { result.current.handleTimeUp(); });
    rerender();
    await act(async () => { result.current.handleTimeUp(); });
    expect(submitQuiz).toHaveBeenCalledTimes(1);
  });

  test('can be sent again by hand after a failure', async () => {
    submitQuiz.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ data: { data: { resultId: 'r1' } } });
    const { result } = renderHook(() => useQuizLogic(props));
    await act(async () => { await result.current.handleTimeUp(); });
    await act(async () => { await result.current.handleConfirmSubmit(); });
    expect(submitQuiz).toHaveBeenCalledTimes(2);
    expect(props.navigate).toHaveBeenCalledWith('/assessment/result/r1');
  });
});
