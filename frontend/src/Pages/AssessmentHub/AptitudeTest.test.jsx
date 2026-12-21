import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import AptitudeTest from './AptitudeTest';
import { savePracticeResult } from '../Services/practiceResultService';

vi.mock('../Services/practiceResultService');

const show = () => render(<MemoryRouter initialEntries={['/assessment-hub/aptitude']}><AptitudeTest /></MemoryRouter>);

beforeEach(() => {
  sessionStorage.setItem('token', 't');
  savePracticeResult.mockResolvedValue({});
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok: true, json: async () => ({ question: 'What comes next?', options: ['Two', 'Four'], answer: 'Four' }),
  }));
});
afterEach(() => vi.unstubAllGlobals());

describe('the aptitude test', () => {
  test('goes from setup to a scored result', async () => {
    show();
    // The bank has one level, so there is no choice of difficulty to offer.
    expect(screen.queryByText(/difficulty/i)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Start the test' }));

    expect(await screen.findByRole('heading', { name: 'What comes next?' })).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(5);
    await userEvent.click(screen.getByRole('radio', { name: 'Four' }));
    expect(screen.getByRole('button', { name: 'Question 1, answered' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Submit now' }));
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));

    expect(await screen.findByText(/You answered 1 of 5 correctly/)).toBeInTheDocument();
    expect(savePracticeResult).toHaveBeenCalledTimes(1);
    expect(savePracticeResult.mock.calls[0][0]).toMatchObject({ type: 'aptitude', correct: 1, unanswered: 4, percentage: 20 });
    expect(savePracticeResult.mock.calls[0][0].difficulty).toBeUndefined();
  });

  test('asks for as many questions as were chosen', async () => {
    show();
    await userEvent.click(screen.getByRole('radio', { name: '10' }));
    await userEvent.click(screen.getByRole('button', { name: 'Start the test' }));
    await screen.findByRole('heading', { name: 'What comes next?' });
    expect(fetch).toHaveBeenCalledTimes(10);
  });

  test('says so on the setup page when the questions do not load', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    fetch.mockResolvedValue({ ok: false });
    show();
    await userEvent.click(screen.getByRole('button', { name: 'Start the test' }));
    expect(await screen.findByText(/could not load/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start the test' })).toBeEnabled();
  });
});
