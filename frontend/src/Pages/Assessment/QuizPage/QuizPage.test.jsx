import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import QuizPage from './QuizPage';
import { fetchQuizTopics, startQuiz, getQuizSession } from '../../Services/assessmentService';

vi.mock('../../Services/assessmentService');
const quiz = { setAssessment: vi.fn(), setTimer: vi.fn() };
vi.mock('../../Context/useQuiz', () => ({ useQuiz: () => quiz }));

const show = (state) => render(<MemoryRouter initialEntries={[{ pathname: '/assessment/quiz', state }]}><QuizPage /></MemoryRouter>);

beforeEach(() => {
  localStorage.clear();
  sessionStorage.setItem('token', 't');
  fetchQuizTopics.mockResolvedValue({ data: { data: [{ _id: 'a', name: 'React' }, { _id: 'b', name: 'Git' }] } });
  getQuizSession.mockResolvedValue({});
  startQuiz.mockReset().mockRejectedValue({ response: { data: { message: 'No questions right now.' } } });
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('setting up a skill test', () => {
  test('starts in one step with what was chosen, and reports a failure here', async () => {
    show();
    await userEvent.selectOptions(await screen.findByLabelText('Topic'), 'b');
    await userEvent.click(screen.getByRole('radio', { name: 'Advanced' }));
    await userEvent.click(screen.getByRole('radio', { name: '5' }));
    await userEvent.click(screen.getByRole('button', { name: 'Start the test' }));
    expect(startQuiz).toHaveBeenCalledWith({ topicId: 'b', difficulty: 'advanced', experienceLevel: 'beginner', questionCount: 5 });
    expect(await screen.findByText('No questions right now.')).toBeInTheDocument();
  });

  test('cannot start without a topic', async () => {
    show();
    await screen.findByLabelText('Topic');
    expect(screen.getByRole('button', { name: 'Start the test' })).toBeDisabled();
  });

  test('a retake arrives with its topic and level already chosen', async () => {
    show({ topicId: 'a', difficulty: 'intermediate' });
    expect(await screen.findByLabelText('Topic')).toHaveValue('a');
    expect(screen.getByRole('radio', { name: 'Intermediate' })).toBeChecked();
  });
});
