import { test, expect, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../Context/useAuth';
import { TRACKS } from './tracks';
import { questionsFor } from './firstQuestions';
import { planFor } from './plans';
import Home from './Home';
import { readPickedPlan } from './pickedPlan';

beforeEach(() => sessionStorage.clear());

test('the job and the hours change the plan, the sample test and the close', async () => {
  window.matchMedia ??= () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
  render(
    <MemoryRouter>
      <AuthContext.Provider value={{ isAuthenticated: false }}><Home /></AuthContext.Provider>
    </MemoryRouter>,
  );
  const jobs = screen.getByRole('group', { name: 'The job' });
  const plan = () => screen.getByRole('list', { name: 'Skills in this plan, in order' });
  expect(within(plan()).getAllByRole('listitem')).toHaveLength(14);

  await userEvent.click(within(jobs).getByRole('radio', { name: 'DevOps Engineer' }));
  await userEvent.click(screen.getByRole('radio', { name: '20' }));
  const { weeks, skills } = planFor('DevOps Engineer', 20);
  expect(within(plan()).getAllByRole('listitem')).toHaveLength(skills.length);
  expect(screen.getByRole('heading', { name: `${weeks} weeks. Start with ${skills[0][0]}.` })).toBeInTheDocument();
  expect(screen.getByText(/lists the files in a folder/)).toBeInTheDocument();
});

test('every job has a plan at every pace and a first question', () => {
  TRACKS.forEach(({ name, weeks }) => {
    expect(planFor(name, 10).weeks).toBe(weeks);
    expect(planFor(name, 20).weeks).toBeLessThan(planFor(name, 5).weeks);
    questionsFor(name).forEach((q) => expect(q.options[q.right]).toBeTruthy());
  });
});

test('the staircase waits for the headline on arrival only', async () => {
  const { container } = render(
    <MemoryRouter>
      <AuthContext.Provider value={{ isAuthenticated: false }}><Home /></AuthContext.Provider>
    </MemoryRouter>,
  );
  const hero = container.querySelector('#planner');
  expect(screen.getByRole('heading', { level: 1, name: 'Pick a job. See your plan.' })).toBeInTheDocument();
  expect(hero).toHaveAttribute('data-arriving');

  await userEvent.click(screen.getByRole('radio', { name: '20' }));
  expect(hero).not.toHaveAttribute('data-arriving');
  await userEvent.click(screen.getByRole('radio', { name: '10' }));
  expect(hero).not.toHaveAttribute('data-arriving');
});

test('keeps what the visitor picked, and nothing they did not', async () => {
  const page = () => render(
    <MemoryRouter>
      <AuthContext.Provider value={{ isAuthenticated: false }}><Home /></AuthContext.Provider>
    </MemoryRouter>,
  );
  const { unmount } = page();
  expect(readPickedPlan()).toBeNull();

  await userEvent.click(screen.getByRole('radio', { name: 'DevOps Engineer' }));
  expect(readPickedPlan()).toEqual({ career: 'DevOps Engineer', hours: 10 });
  unmount();

  page();
  expect(screen.getByRole('radio', { name: 'DevOps Engineer' })).toBeChecked();
});

test.each([
  ['a job EduPath does not teach', '{"career":"Astronaut","hours":10}'],
  ['hours the page does not offer', '{"career":"MERN Developer","hours":900}'],
  ['something unreadable', '{nope'],
])('ignores %s', (_, stored) => {
  sessionStorage.setItem('edupath:picked-plan', stored);
  expect(readPickedPlan()).toBeNull();
});

test('choosing a job in the table takes the keyboard to its plan', async () => {
  Element.prototype.scrollIntoView ??= () => {};
  const { container } = render(
    <MemoryRouter>
      <AuthContext.Provider value={{ isAuthenticated: false }}><Home /></AuthContext.Provider>
    </MemoryRouter>,
  );
  await userEvent.click(within(screen.getByRole('table')).getByRole('button', { name: 'Mobile Developer' }));
  expect(container.querySelector('#planner')).toHaveFocus();
  expect(screen.getByRole('radio', { name: 'Mobile Developer' })).toBeChecked();
});
