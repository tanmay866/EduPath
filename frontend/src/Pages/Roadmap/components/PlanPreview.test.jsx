import { expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import RoadmapTimeline from './RoadmapTimeline';

test('the plan shows week ranges and uses the selected skill for each action', async () => {
  const step = { skill: 'Statistics', start_week: 6, end_week: 9, quiz_topic_id: 'stats' };
  const roadmapData = { skills: [step, { skill: 'Charts', start_week: 9 }], weeklyPlans: [] };
  const onTestSkill = vi.fn();
  const onMarkCompleted = vi.fn();
  render(
    <MemoryRouter>
      <RoadmapTimeline {...{ roadmapData, onTestSkill, onMarkCompleted }} />
    </MemoryRouter>
  );
  const button = name => screen.getByRole('button', { name });
  await userEvent.click(button(/Charts/));
  expect(button(/Charts/)).toHaveAttribute('aria-expanded', 'true');
  expect(onMarkCompleted).not.toHaveBeenCalled();
  await userEvent.click(button(/Weeks 6–9.*Statistics/));
  await userEvent.click(button('Take the test'));
  expect(onTestSkill).toHaveBeenCalledWith(step);
  await userEvent.click(button('Mark as done'));
  expect(onMarkCompleted).toHaveBeenCalledWith('Statistics');
  expect(button(/Statistics/)).toHaveAttribute('aria-expanded', 'true');
});
