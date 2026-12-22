import { test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Questions from './Questions';

test('answers open and close, and a closed one is out of reach', async () => {
  render(<MemoryRouter><Questions /></MemoryRouter>);
  const first = screen.getByRole('button', { name: 'Is it really free?' });
  const second = screen.getByRole('button', { name: 'Do I need any experience?' });
  const answer = document.getElementById(second.getAttribute('aria-controls'));
  expect(first).toHaveAttribute('aria-expanded', 'true');
  expect(second).toHaveAttribute('aria-expanded', 'false');
  expect(answer).toHaveAttribute('inert');

  await userEvent.click(second);
  expect(second).toHaveAttribute('aria-expanded', 'true');
  expect(answer).not.toHaveAttribute('inert');
  expect(answer).toHaveTextContent('Choose Beginner');

  await userEvent.click(second);
  expect(answer).toHaveAttribute('inert');
});
