import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';

import ResultPage from './ResultPage';
import { getQuizResult } from '../../Services/assessmentService';
import { getRoadmap } from '../../Services/roadmapService';

vi.mock('../../Services/assessmentService');
vi.mock('../../Services/roadmapService');

const result = (extra = {}) => ({
  data: { data: { topic: { name: 'React Hooks' }, percentage: 60, correctAnswers: 6, totalQuestions: 10, completedAt: '2026-12-21', detailedAnswers: [], ...extra } },
});

const show = () => render(
  <MemoryRouter initialEntries={['/assessment/result/r1']}>
    <Routes>
      <Route path="/assessment/result/:resultId" element={<ResultPage />} />
      <Route path="/roadmap/plan" element={<p>the plan page</p>} />
    </Routes>
  </MemoryRouter>,
);

beforeEach(() => {
  sessionStorage.setItem('token', 't');
  getRoadmap.mockResolvedValue({ data: { skills: [{ skill: 'React Hooks' }] } });
});

describe('study advice on a result', () => {
  test('is listed under what to do next', async () => {
    getQuizResult.mockResolvedValue(result({ studyAdvice: ['Build a form with useReducer.', 'Read the effects guide.'] }));
    show();
    expect(await screen.findByRole('heading', { name: 'What to do next' })).toBeInTheDocument();
    expect(screen.getByText('Build a form with useReducer.')).toBeInTheDocument();
    expect(screen.getByText('Based on the 4 questions you missed.')).toBeInTheDocument();
  });

  test('older results without advice show no empty section', async () => {
    getQuizResult.mockResolvedValue(result());
    show();
    expect(await screen.findByText('Below the pass mark')).toBeInTheDocument();
    expect(screen.queryByText('What to do next')).toBeNull();
  });
});

describe('where a result leads', () => {
  const impact = { summary: 'This quiz measures React Hooks.', notes: ['It stays on your plan for now.'] };

  test('someone with no plan is sent to make one', async () => {
    getRoadmap.mockRejectedValue({ status: 404 });
    getQuizResult.mockResolvedValue(result({ impact }));
    show();
    await userEvent.click(await screen.findByRole('button', { name: 'Make my plan' }));
    expect(screen.getByText('the plan page')).toBeInTheDocument();
  });

  test('nothing claims to be on a plan that does not exist', async () => {
    getRoadmap.mockRejectedValue({ status: 404 });
    getQuizResult.mockResolvedValue(result({ impact }));
    show();
    await screen.findByRole('button', { name: 'Make my plan' });
    expect(screen.queryByText('It stays on your plan for now.')).toBeNull();
    expect(screen.getByText(/plan will be built around this result/)).toBeInTheDocument();
  });

  test('someone with a plan goes back to it', async () => {
    getQuizResult.mockResolvedValue(result({ impact }));
    show();
    expect(await screen.findByRole('button', { name: 'See my plan' })).toBeInTheDocument();
    expect(screen.getByText('It stays on your plan for now.')).toBeInTheDocument();
  });

  test('a plan that could not be read is not called missing', async () => {
    getRoadmap.mockRejectedValue(new Error('offline'));
    getQuizResult.mockResolvedValue(result({ impact }));
    show();
    expect(await screen.findByRole('button', { name: 'See my plan' })).toBeInTheDocument();
  });
});
