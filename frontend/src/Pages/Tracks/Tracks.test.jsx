import { test, expect, beforeEach } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../Context/useAuth';
import { readPickedPlan, savePickedPlan } from '../Home/pickedPlan';
import { TRACKS } from '../Home/tracks';
import Tracks from './Tracks';

const show = (isAuthenticated = false, user = null) => render(
  <MemoryRouter>
    <AuthContext.Provider value={{ isAuthenticated, user }}><Tracks /></AuthContext.Provider>
  </MemoryRouter>,
);
const row = (name) => within(screen.getByRole('row', { name: new RegExp(`^${name}`) })).getAllByRole('cell').map((cell) => cell.textContent);

beforeEach(() => sessionStorage.clear());

test('choosing a job shows its projects and carries it to setup', () => {
  show();
  expect(readPickedPlan()).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: /^AI\/ML Engineer/ }));
  expect(screen.getByRole('heading', { name: '9 projects and exercises' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Build a RAG-based Q&A chatbot' })).toBeInTheDocument();
  expect(readPickedPlan()).toEqual({ career: 'AI/ML Engineer', hours: 10 });
});

test('keeps hours the visitor chose before', () => {
  savePickedPlan({ career: 'MERN Developer', hours: 20 });
  show();
  fireEvent.click(screen.getByRole('button', { name: /^Mobile Developer/ }));
  expect(readPickedPlan()).toEqual({ career: 'Mobile Developer', hours: 20 });
});

test('every job has a description and its real weeks', () => {
  show();
  TRACKS.forEach((track) => {
    const button = screen.getByRole('button', { name: new RegExp(`^${track.name}`) });
    expect(button).toHaveTextContent(`${track.weeks} weeks`);
    fireEvent.click(button);
    expect(button.closest('section').querySelector('[role="status"]')).not.toBeEmptyDOMElement();
  });
});

test('compares two jobs and names what they share', () => {
  show();
  fireEvent.change(screen.getByLabelText('First job'), { target: { value: 'AI/ML Engineer' } });
  fireEvent.change(screen.getByLabelText('Second job'), { target: { value: 'Data Science Engineer' } });
  expect(row('Weeks')).toEqual([expect.stringMatching(/42$/), expect.stringMatching(/30$/)]);
  expect(row('Starts with')).toEqual(['Python Basics', 'Python for Data Science']);
  expect(screen.getByText('Both include NumPy & Pandas, Statistics & Probability and Data Visualization.')).toBeInTheDocument();
});

test('never compares a job with itself', () => {
  show();
  const second = screen.getByLabelText('Second job').value;
  fireEvent.change(screen.getByLabelText('First job'), { target: { value: second } });
  expect(screen.getByLabelText('Second job')).toHaveValue('MERN Developer');
  expect(screen.queryByText(/Both include/)).toBeNull();
});

test('a job chosen in the comparison becomes the pick, and the pair stays put', () => {
  show();
  fireEvent.change(screen.getByLabelText('Second job'), { target: { value: 'DevOps Engineer' } });
  fireEvent.click(screen.getByRole('button', { name: 'Choose this job, DevOps Engineer' }));
  expect(readPickedPlan()?.career).toBe('DevOps Engineer');
  expect(screen.getByLabelText('First job')).toHaveValue('MERN Developer');
  expect(screen.getByRole('button', { name: /^DevOps Engineer/ })).toHaveAttribute('aria-pressed', 'true');
});

test('looking without choosing keeps nothing, and claims nothing', () => {
  show();
  expect(screen.queryByText(/Right now, that’s/)).toBeNull();
  expect(screen.queryByRole('button', { name: /^Chosen/ })).toBeNull();
  fireEvent.click(screen.getAllByRole('link', { name: 'Start free' })[0]);
  expect(readPickedPlan()).toBeNull();
});

test('opens on a job picked earlier', () => {
  savePickedPlan({ career: 'AI/ML Engineer', hours: 5 });
  show();
  expect(screen.getByText(/One for each skill an AI\/ML Engineer needs/)).toBeInTheDocument();
  expect(screen.getByText('Right now, that’s AI/ML Engineer.')).toBeInTheDocument();
});

test('a learner sees their own job, and looking around changes nothing', () => {
  show(true, { target_role: 'Cybersecurity Engineer' });
  expect(screen.getByRole('button', { name: /^Cybersecurity Engineer/ })).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(screen.getByRole('button', { name: /^DevOps Engineer/ }));
  expect(readPickedPlan()).toBeNull();
  expect(screen.queryByRole('button', { name: /Choose this job/ })).toBeNull();
  expect(screen.getByRole('link', { name: 'your profile' })).toHaveAttribute('href', '/profile');
});
