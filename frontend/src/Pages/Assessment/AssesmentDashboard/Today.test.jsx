import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import AssessmentDashboard from './AssessmentDashboard';
import { getRoadmap, updateTaskStatus } from '../../Services/roadmapService';
import { fetchQuizTopics, getQuizStats, getQuizHistory, getReviewQueue } from '../../Services/assessmentService';
import { getActivitySummary } from '../../Services/profileService';

vi.mock('../../Services/roadmapService');
vi.mock('../../Services/assessmentService');
vi.mock('../../Services/profileService');

const skill = (name, status = 'pending') => ({ skill: name, status, category: 'Backend' });

const plan = (overrides = {}) => ({
  target_role: 'MERN Developer',
  skills: [skill('HTML & CSS Basics', 'completed'), skill('Node.js Basics', 'completed'), skill('Express.js'), skill('Async JS'), skill('React Basics')],
  weekly_plans: [
    { week_number: 1, skills: ['HTML & CSS Basics'], tasks: ['Read'], completed_tasks: [0] },
    { week_number: 2, skills: ['Express.js'], tasks: ['Study the core concepts', 'Complete the exercises'], completed_tasks: [] },
  ],
  schedule: { state: 'behind', delta: -2, label: '2 weeks behind' },
  ...overrides,
});

const due = (topicName) => ({ topicId: topicName, topicName, latestScore: 41, bestScore: 41, daysSince: 21, reason: 'Weak score' });

const show = () => render(<MemoryRouter initialEntries={['/assessment']}><AssessmentDashboard /></MemoryRouter>);

beforeEach(() => {
  sessionStorage.setItem('token', 't');
  fetchQuizTopics.mockResolvedValue({ data: { data: [] } });
  getQuizStats.mockResolvedValue({ data: { data: { overall: {}, topicPerformance: [] } } });
  getQuizHistory.mockResolvedValue({ data: { data: { results: [] } } });
  getReviewQueue.mockResolvedValue({ data: { data: { due: [due('Node.js'), due('Git')] } } });
  getActivitySummary.mockResolvedValue(null);
  getRoadmap.mockResolvedValue({ data: plan() });
  updateTaskStatus.mockResolvedValue({});
});

describe('today', () => {
  test('leads with the current stop and the next open task', async () => {
    show();
    expect(await screen.findByRole('heading', { name: 'Study the core concepts' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument();
    expect(screen.getByText(/Week 2 of 2.*Express.js/)).toBeInTheDocument();
    expect(screen.getByText('2 weeks behind')).toBeInTheDocument();
  });

  test('ticking a task brings up the next one', async () => {
    show();
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Study the core concepts' }));
    expect(screen.getByRole('heading', { name: 'Complete the exercises' })).toBeInTheDocument();
    expect(updateTaskStatus).toHaveBeenCalledWith(2, 0, true);
  });

  test('a failed save puts the tick back and says so', async () => {
    updateTaskStatus.mockRejectedValue(new Error('Network Error'));
    show();
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Study the core concepts' }));
    expect(await screen.findByText(/did not save/)).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Study the core concepts' })).not.toBeChecked();
  });

  test('offers one retake, with the rest a click away', async () => {
    show();
    expect(await screen.findByText('Node.js')).toBeInTheDocument();
    expect(screen.queryByText('Git')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Show 1 more' }));
    expect(screen.getByText('Git')).toBeInTheDocument();
  });

  test('without a plan there is one clear first step', async () => {
    getRoadmap.mockRejectedValue({ success: false, status: 404 });
    show();
    expect(await screen.findByRole('link', { name: 'Take the skill test' })).toHaveAttribute('href', '/assessment-hub/skill');
  });

  test('after a first test the next step is the plan', async () => {
    getRoadmap.mockRejectedValue({ success: false, status: 404 });
    getQuizStats.mockResolvedValue({ data: { data: { overall: { totalQuizzes: 1, averageScore: 40 }, topicPerformance: [] } } });
    show();
    expect(await screen.findByRole('link', { name: 'Make my plan' })).toHaveAttribute('href', '/roadmap/plan');
    expect(screen.queryByText('Start with a skill test')).toBeNull();
    expect(screen.getByRole('link', { name: 'Take another test' })).toHaveAttribute('href', '/assessment-hub/skill');
  });

  test('a finished plan says so', async () => {
    getRoadmap.mockResolvedValue({ data: plan({ skills: [skill('Express.js', 'completed'), skill('HTML & CSS Basics', 'completed')] }) });
    show();
    expect(await screen.findByRole('heading', { level: 1, name: 'You have arrived' })).toBeInTheDocument();
  });

  test('weeks finished by ticking tasks do not claim every skill is done', async () => {
    const weeks = plan().weekly_plans.map((week) => ({ ...week, completed_tasks: week.tasks.map((_, i) => i) }));
    getRoadmap.mockResolvedValue({ data: plan({ weekly_plans: weeks }) });
    show();
    expect(await screen.findByText('Every week is done. 2 of 5 skills are marked done.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open the plan' })).toHaveAttribute('href', '/roadmap/plan');
  });

  test('keeps past results below for someone who has taken tests', async () => {
    getQuizStats.mockResolvedValue({ data: { data: { overall: { totalQuizzes: 3, averageScore: 66.4 }, topicPerformance: [] } } });
    getQuizHistory.mockResolvedValue({ data: { data: { results: [{ _id: 'a', percentage: 81.6 }] } } });
    show();
    expect(await screen.findByRole('heading', { name: 'Your results' })).toBeInTheDocument();
    expect(screen.getByText('82')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See every attempt' })).toHaveAttribute('href', '/assessment/result');
  });

  test('retakes stay reachable with no plan and with a finished one', async () => {
    getRoadmap.mockRejectedValue({ success: false, status: 404 });
    const { unmount } = show();
    expect(await screen.findByRole('button', { name: 'Retake' })).toBeInTheDocument();
    unmount();

    getRoadmap.mockResolvedValue({ data: plan({ skills: [skill('Express.js', 'completed'), skill('HTML & CSS Basics', 'completed')] }) });
    show();
    expect(await screen.findByRole('heading', { name: 'You have arrived' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retake' })).toBeInTheDocument();
  });

  test('a plan that failed to load is not mistaken for having none', async () => {
    getRoadmap.mockRejectedValue(new Error('Network Error'));
    show();
    expect(await screen.findByText(/could not load your plan/)).toBeInTheDocument();
    expect(screen.queryByText('Start with a skill test')).not.toBeInTheDocument();
  });

  test('a plan without weeks still shows its stop', async () => {
    getRoadmap.mockResolvedValue({ data: plan({ weekly_plans: [] }) });
    show();
    expect(await screen.findByText('Continue learning Express.js')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View full plan' })).toBeInTheDocument();
  });
});

test('Today shows active resources and updates task progress', async () => {
  const data = plan();
  data.skills[2].resources = [{ title: 'Express guide', url: 'https://expressjs.com/' }, { title: 'Broken', url: 'https://' }];
  getRoadmap.mockResolvedValue({ data });
  show();
  expect(await screen.findByText('2 of 5 skills completed')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Open study material' })).toHaveAttribute('href', 'https://expressjs.com/');
  expect(screen.queryByText('Broken')).not.toBeInTheDocument();
  expect(updateTaskStatus).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('checkbox', { name: 'Study the core concepts' }));
  expect(updateTaskStatus).toHaveBeenCalledWith(2, 0, true);
  expect(screen.getByText('1 of 2 done')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Complete the exercises' })).toBeInTheDocument();
});
