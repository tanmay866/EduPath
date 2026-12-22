import { test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../Context/useAuth';
import SampleTest from './SampleTest';

const show = () => render(
  <MemoryRouter>
    <AuthContext.Provider value={{ isAuthenticated: false }}><SampleTest /></AuthContext.Provider>
  </MemoryRouter>,
);
const pick = (name) => userEvent.click(screen.getByRole('button', { name: new RegExp(name) }));

test('gives nothing away before an answer is picked', () => {
  show();
  expect(screen.queryByText('Correct')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Next question' })).toBeNull();
});

test('a wrong pick is marked, with the right answer and the reason', async () => {
  show();
  await pick('returns a 404');
  expect(screen.getByRole('button', { name: /returns a 404/ })).toHaveTextContent('Your answer');
  expect(screen.getByRole('button', { name: /hangs until/ })).toHaveTextContent('Correct');
  expect(screen.getByRole('status')).toHaveTextContent(/Not quite.*Express waits/);
});

test('the first pick counts', async () => {
  show();
  await pick('returns a 404');
  await pick('hangs until');
  expect(screen.getByRole('status')).toHaveTextContent(/Not quite/);
});

test('ends with a score, a way in and another go', async () => {
  show();
  await pick('hangs until');
  expect(screen.getByRole('status')).toHaveTextContent(/That’s right/);
  await userEvent.click(screen.getByRole('button', { name: 'Next question' }));
  expect(screen.getByText(/LEFT JOIN customers/)).toHaveFocus();
  await pick('order columns empty');
  await userEvent.click(screen.getByRole('button', { name: 'Next question' }));
  await pick('stay on your computer');
  expect(screen.getByText('You got 2 of 3.')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Start free' })).toHaveAttribute('href', '/signup');
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(screen.getByText(/never calls next/)).toBeInTheDocument();
});
