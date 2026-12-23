import { test, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../Pages/Context/useAuth';
import ResumeBuilder from './ResumeBuilder';

beforeEach(() => {
  sessionStorage.setItem('token', 't');
  Element.prototype.scrollIntoView ??= () => {};
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, json: async () => ({}) })));
});
const show = () => render(
  <MemoryRouter>
    <AuthContext.Provider value={{ isAuthenticated: true }}><ResumeBuilder /></AuthContext.Provider>
  </MemoryRouter>,
);

test('only one button says it generates the resume', () => {
  show();
  expect(screen.getAllByRole('button', { name: /generate/i })).toHaveLength(1);
});

test('the preview shortcut goes to the preview', async () => {
  const { container } = show();
  await userEvent.click(screen.getByRole('button', { name: 'Preview' }));
  expect(container.querySelector('#resume-document')).toHaveFocus();
});

test('adding is not coloured like a warning', () => {
  show();
  expect(screen.getByRole('button', { name: 'Add education' })).toHaveStyle({ color: 'var(--color-ink)' });
});
