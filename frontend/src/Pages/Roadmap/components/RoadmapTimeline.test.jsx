import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import RoadmapTimeline from './RoadmapTimeline';

const roadmap = {
  duration: 9,
  skills: [
    { skill: 'Node.js Basics', status: 'completed', start_week: 1, mini_project: { title: 'Build a server' } },
    { skill: 'Express.js', status: 'pending', start_week: 5, quiz_topic_id: 'q1', quiz_topic_name: 'Express', mini_project: { title: 'Build an API' } },
    { skill: 'Async JS', status: 'pending', start_week: 7, mini_project: { title: 'Fetch things' } },
  ],
  weeklyPlans: [],
};

const show = (props = {}) => render(
  <MemoryRouter><RoadmapTimeline roadmapData={roadmap} onMarkCompleted={vi.fn()} {...props} /></MemoryRouter>,
);

describe('the plan', () => {
  test('opens on the current stop', () => {
    show();
    expect(screen.getByRole('button', { name: /Express\.js/ })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Build an API')).toBeInTheDocument();
  });

  test('a stop opens from the keyboard', async () => {
    show();
    const stop = screen.getByRole('button', { name: /Async JS/ });
    stop.focus();
    await userEvent.keyboard('{Enter}');
    expect(stop).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Fetch things')).toBeInTheDocument();
  });

  test('only web addresses become links', () => {
    const resources = [{ title: 'Guide', url: 'https://example.com/guide' }, { title: 'Bad', url: 'data:text/html,hello' }, { title: 'No address' }];
    const skills = [{ skill: 'Express.js', status: 'pending', start_week: 1, resources }];
    show({ roadmapData: { ...roadmap, skills } });
    expect(screen.getByRole('link', { name: 'Guide' })).toHaveAttribute('href', 'https://example.com/guide');
    expect(screen.getByText('Bad')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Bad' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'No address' })).toBeNull();
  });

  test('marks the open stop done', async () => {
    const onMarkCompleted = vi.fn();
    show({ onMarkCompleted });
    await userEvent.click(screen.getByRole('button', { name: 'Mark as done' }));
    expect(onMarkCompleted).toHaveBeenCalledWith('Express.js');
  });

  test('a finished stop cannot be marked again', async () => {
    show();
    await userEvent.click(screen.getByRole('button', { name: /Node\.js Basics/ }));
    expect(screen.queryByRole('button', { name: 'Mark as done' })).not.toBeInTheDocument();
  });

  test('offers the test for a stop that has one', async () => {
    const onTestSkill = vi.fn();
    show({ onTestSkill });
    await userEvent.click(screen.getByRole('button', { name: 'Take the test' }));
    expect(onTestSkill).toHaveBeenCalledWith(roadmap.skills[1]);
  });
});
