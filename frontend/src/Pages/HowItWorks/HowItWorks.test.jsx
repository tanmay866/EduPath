import { test, expect, beforeEach, afterEach, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../Context/useAuth';
import { savePickedPlan } from '../Home/pickedPlan';
import { HOURS, planFor } from '../Home/plans';
import { TRACKS } from '../Home/tracks';
import HowItWorks from './HowItWorks';
import { layOut, skillsFor, weeksIn } from './skills';

const show = (isAuthenticated = false) => render(
  <MemoryRouter>
    <AuthContext.Provider value={{ isAuthenticated }}><HowItWorks /></AuthContext.Provider>
  </MemoryRouter>,
);
const weeks = () => within(screen.getByRole('heading', { level: 1 }).closest('section')).getByRole('status');

beforeEach(() => sessionStorage.clear());
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

test('ticking a skill takes its weeks off, and unticking puts them back', () => {
  show();
  expect(weeks()).toHaveTextContent('42weeks at 10 hours a week, down from 49');
  fireEvent.click(screen.getByRole('checkbox', { name: 'React Basics' }));
  expect(weeks()).toHaveTextContent('36weeks');
  ['React Basics', 'HTML & CSS Basics', 'JavaScript Basics'].forEach((name) => fireEvent.click(screen.getByRole('checkbox', { name })));
  expect(weeks()).toHaveTextContent('49weeks at 10 hours a week');
  expect(weeks()).not.toHaveTextContent('down from');
});

test('shows the whole plan first, then the example, unless the visitor has begun', () => {
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  const { unmount } = show();
  expect(weeks()).toHaveTextContent('49weeks');
  act(() => vi.advanceTimersByTime(1000));
  expect(weeks()).toHaveTextContent('42weeks');
  unmount();

  show();
  fireEvent.click(screen.getByRole('checkbox', { name: 'Express.js' }));
  act(() => vi.advanceTimersByTime(1000));
  expect(screen.getByRole('checkbox', { name: 'HTML & CSS Basics' })).not.toBeChecked();
});

test('opens on the job picked on the landing page', () => {
  savePickedPlan({ career: 'DevOps Engineer', hours: 5 });
  show();
  expect(screen.getByLabelText('The job')).toHaveValue('DevOps Engineer');
  expect(screen.getByRole('checkbox', { name: 'Kubernetes Basics' })).toBeInTheDocument();
});

test('steps through the skills and stops at the ends', () => {
  show();
  const next = screen.getByRole('button', { name: 'Next skill' });
  expect(screen.getByText('Skill 5 of 14 for a MERN Developer')).toBeInTheDocument();
  for (let i = 0; i < 20; i += 1) fireEvent.click(next);
  expect(screen.getByText('Skill 14 of 14 for a MERN Developer')).toBeInTheDocument();
});

test('offers a learner their plan and a visitor an account', () => {
  const { unmount } = show(true);
  expect(screen.getByRole('link', { name: 'Open my plan' })).toHaveAttribute('href', '/roadmap/plan');
  expect(screen.getByRole('link', { name: 'My saved plans' })).toBeInTheDocument();
  unmount();
  show();
  expect(screen.queryByRole('link', { name: 'My saved plans' })).toBeNull();
  expect(screen.getAllByRole('link', { name: 'Start free' })).toHaveLength(2);
});

test.each(TRACKS.map((track) => track.name))('%s has the same skills and weeks as the landing page', (career) => {
  const plan = planFor(career, HOURS[1]);
  expect(skillsFor(career).map((skill) => skill.name)).toEqual(plan.skills.map(([name]) => name));
  expect(weeksIn(skillsFor(career))).toBe(plan.weeks);
});

test('a skipped skill leaves no gap', () => {
  const list = [{ name: 'a', hours: 10 }, { name: 'b', hours: 30 }, { name: 'c', hours: 60 }];
  expect(layOut(list, ['b']).parts.map((part) => part.at)).toEqual([0, 0.1, 0.1]);
});

test('changing the job starts again and keeps the keyboard where it was', () => {
  show();
  const job = screen.getByLabelText('The job');
  job.focus();
  fireEvent.change(job, { target: { value: 'Mobile Developer' } });
  expect(job).toHaveFocus();
  expect(weeks()).toHaveTextContent('25weeks at 10 hours a week, down from 29');
  expect(screen.getByText('Your Mobile Developer plan is 25 weeks if you pass what you ticked.')).toBeInTheDocument();
});
