import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import AIMockInterview from './AIMockInterview';
import { saveInterviewResult } from '../Services/interviewResultService';

vi.mock('../Services/interviewResultService');
vi.mock('../../hooks/useCareerRoles', () => ({ useCareerRoles: () => ({ roles: ['MERN Developer', 'Data Analyst'] }) }));
vi.mock('../../utils/voiceService', () => ({
  speakInterviewQuestion: vi.fn().mockResolvedValue(), speakFeedback: vi.fn().mockResolvedValue(),
  stopSpeaking: vi.fn(), getBestVoice: () => null, voicesReady: () => Promise.resolve([]),
}));

const ok = (data) => ({ json: async () => ({ success: true, data }) });
const show = () => render(<MemoryRouter><AIMockInterview /></MemoryRouter>);
const start = async () => {
  show();
  await userEvent.click(screen.getByRole('button', { name: 'Start the interview' }));
};

beforeEach(() => {
  sessionStorage.setItem('token', 't');
  sessionStorage.setItem('targetRole', 'MERN Developer');
  saveInterviewResult.mockResolvedValue({});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.stubGlobal('fetch', vi.fn());
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('the mock interview', () => {
  test('offers another go when a question does not arrive', async () => {
    fetch.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(ok({ question: 'What is a closure?' }));
    await start();
    expect(await screen.findByText(/question could not be loaded/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'What is a closure?' })).toBeInTheDocument();
  });

  test('keeps the answer when scoring fails', async () => {
    fetch.mockResolvedValueOnce(ok({ question: 'What is a closure?' })).mockRejectedValueOnce(new Error('offline'));
    await start();
    await screen.findByRole('heading', { name: 'What is a closure?' });
    await userEvent.type(screen.getByRole('textbox', { name: 'Your answer' }), 'A function with its scope');
    await userEvent.click(screen.getByRole('button', { name: 'Submit answer' }));
    expect(await screen.findByText(/could not be scored/i)).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Your answer' })).toHaveValue('A function with its scope');
  });

  test('shows the score, then the next question', async () => {
    fetch.mockResolvedValueOnce(ok({ question: 'What is a closure?' }))
      .mockResolvedValueOnce(ok({ score: 7, feedback: 'Clear.', strengths: ['Right idea'], improvements: ['Give an example'] }))
      .mockResolvedValueOnce(ok({ question: 'What is a promise?' }));
    await start();
    await screen.findByRole('heading', { name: 'What is a closure?' });
    await userEvent.type(screen.getByRole('textbox', { name: 'Your answer' }), 'A function');
    await userEvent.click(screen.getByRole('button', { name: 'Submit answer' }));
    expect(await screen.findByText('Give an example')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Next question' }));
    expect(await screen.findByRole('heading', { name: 'What is a promise?' })).toBeInTheDocument();
    expect(JSON.parse(fetch.mock.calls[2][1].body).questionNumber).toBe(2);
  });

  test('a score that arrives after leaving does not land in the next interview', async () => {
    let score;
    fetch.mockResolvedValueOnce(ok({ question: 'What is a closure?' }))
      .mockReturnValueOnce(new Promise((resolve) => { score = () => resolve(ok({ score: 9, feedback: 'Late.' })); }))
      .mockResolvedValueOnce(ok({ question: 'What is a promise?' }));
    await start();
    await screen.findByRole('heading', { name: 'What is a closure?' });
    await userEvent.type(screen.getByRole('textbox', { name: 'Your answer' }), 'A function');
    await userEvent.click(screen.getByRole('button', { name: 'Submit answer' }));
    await userEvent.click(screen.getByRole('button', { name: 'Leave' }));
    await userEvent.click(screen.getByRole('button', { name: 'Leave interview' }));
    await userEvent.click(screen.getByRole('button', { name: 'Start the interview' }));
    await screen.findByRole('heading', { name: 'What is a promise?' });
    await act(async () => score());
    expect(screen.queryByText('Late.')).toBeNull();
    expect(screen.queryByText('9/10')).toBeNull();
  });

  test('asks before throwing the interview away', async () => {
    fetch.mockResolvedValueOnce(ok({ question: 'What is a closure?' }));
    await start();
    await screen.findByRole('heading', { name: 'What is a closure?' });
    await userEvent.click(screen.getByRole('button', { name: 'Leave' }));
    expect(screen.getByRole('dialog')).toHaveTextContent(/not be saved/i);
    await userEvent.click(screen.getByRole('button', { name: 'Keep going' }));
    expect(screen.getByRole('heading', { name: 'What is a closure?' })).toBeInTheDocument();
  });
});
