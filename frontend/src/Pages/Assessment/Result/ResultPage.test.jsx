import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';

import ResultPage from './ResultPage';
import { getQuizResult } from '../../Services/assessmentService';

vi.mock('../../Services/assessmentService');
vi.mock('../../Services/roadmapService');

const result = (extra = {}) => ({
  data: { data: { topic: { name: 'React Hooks' }, percentage: 60, correctAnswers: 6, totalQuestions: 10, completedAt: '2026-12-21', detailedAnswers: [], ...extra } },
});

const show = () => render(
  <MemoryRouter initialEntries={['/assessment/result/r1']}>
    <Routes><Route path="/assessment/result/:resultId" element={<ResultPage />} /></Routes>
  </MemoryRouter>,
);

beforeEach(() => { sessionStorage.setItem('token', 't'); });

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
