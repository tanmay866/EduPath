import { beforeEach, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import JobFit from './JobFit';
import { analyseJobPosting } from '../Services/roadmapService';
import { getActivitySummary, updateProfile } from '../Services/profileService';

vi.mock('../Services/roadmapService');
vi.mock('../Services/profileService');

function Quiz() {
  return <p>{useLocation().state.topicId}</p>;
}

beforeEach(() => {
  getActivitySummary.mockResolvedValue(null);
  sessionStorage.setItem('targetRole', 'AI/ML Engineer');
});

async function check(data) {
  analyseJobPosting.mockResolvedValue({ data });
  render(<MemoryRouter initialEntries={['/job-fit']}><Routes>
    <Route path="/job-fit" element={<JobFit />} />
    <Route path="/assessment/quiz" element={<Quiz />} />
  </Routes></MemoryRouter>);
  const submit = screen.getByRole('button', { name: 'Check my job fit' });
  expect(submit).toBeDisabled();
  await userEvent.click(screen.getByText('Try an example'));
  await userEvent.click(submit);
}

test('uses recognized skills for coverage and sends the selected topic to the quiz', async () => {
  await check({
    matched_role: 'Data Science Engineer', confidence: 0.9,
    already_have: ['Python'], missing: ['SQL', 'Statistics'],
    missing_topics: [{ topicId: 'a', topicName: 'SQL' }, { topicId: 'b', topicName: 'Statistics' }],
  });
  expect(await screen.findByText('33%')).toBeInTheDocument();
  await userEvent.selectOptions(screen.getByRole('combobox'), 'b');
  await userEvent.click(screen.getByText('Take quiz'));
  expect(screen.getByText('b')).toBeInTheDocument();
  expect(updateProfile).not.toHaveBeenCalled();
});

test('editing a posting removes an outdated no-match result', async () => {
  await check({ matched_role: null });
  expect(await screen.findByText('No matching skills found')).toBeInTheDocument();
  await userEvent.clear(screen.getByRole('textbox'));
  expect(screen.queryByText('No matching skills found')).toBeNull();
});
