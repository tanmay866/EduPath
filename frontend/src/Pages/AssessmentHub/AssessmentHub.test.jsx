import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import AssessmentHub from './AssessmentHub';
import { getQuizHistory } from '../Services/assessmentService';
import { getPracticeHistory } from '../Services/practiceResultService';
import { getInterviewHistory } from '../Services/interviewResultService';

vi.mock('../Services/assessmentService');
vi.mock('../Services/practiceResultService');
vi.mock('../Services/interviewResultService');
vi.mock('../Services/profileService');

const navigate = vi.fn();
vi.mock('react-router-dom', async () => ({ ...(await vi.importActual('react-router-dom')), useNavigate: () => navigate }));

beforeEach(() => {
  sessionStorage.setItem('token', 't');
  getPracticeHistory.mockResolvedValue({ data: { data: { results: [] } } });
  getInterviewHistory.mockResolvedValue({ data: { data: { results: [] } } });
});

describe('the tests hub', () => {
  test('explains itself only when asked', async () => {
    getQuizHistory.mockResolvedValue({ data: { data: { pagination: { total: 0 } } } });
    render(<MemoryRouter initialEntries={['/assessment-hub']}><AssessmentHub /></MemoryRouter>);
    expect(screen.queryByRole('dialog')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'How this works' }));
    expect(screen.getByRole('dialog')).not.toHaveTextContent(/sidebar|roadmap/i);
  });

  test('continues with the first test not taken yet', async () => {
    getQuizHistory.mockResolvedValue({ data: { data: { pagination: { total: 2 } } } });
    render(<MemoryRouter initialEntries={['/assessment-hub']}><AssessmentHub /></MemoryRouter>);
    await userEvent.click(await screen.findByRole('button', { name: 'Continue with Aptitude Test' }));
    expect(navigate).toHaveBeenCalledWith('/assessment-hub/aptitude');
  });
});
