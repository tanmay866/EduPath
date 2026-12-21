import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';

import Onboarding from './Onboarding';
import { getProfile, updateProfile } from '../Services/profileService';

vi.mock('../Services/profileService');
vi.mock('../../hooks/useCareerRoles', () => ({ useCareerRoles: () => ({ roles: ['MERN Developer'] }) }));
const auth = { user: { id: 'u1' }, isAuthenticated: true, refresh: vi.fn().mockResolvedValue() };
vi.mock('../Context/useAuth', () => ({ useAuth: () => auth }));

const show = (path = '/onboarding') => render(
  <MemoryRouter initialEntries={[path]}>
    <Routes>
      <Route path="/onboarding" element={<Onboarding />} />
      <Route path="/assessment" element={<p>today</p>} />
      <Route path="/job-fit" element={<p>job fit</p>} />
    </Routes>
  </MemoryRouter>,
);
const save = () => userEvent.click(screen.getByRole('button', { name: 'Save and continue' }));
const fill = async () => {
  await userEvent.selectOptions(await screen.findByLabelText('Target role'), 'MERN Developer');
  await userEvent.selectOptions(screen.getByLabelText('Experience level'), 'beginner');
  await userEvent.type(screen.getByLabelText('Hours per week'), '8');
};

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  getProfile.mockResolvedValue({ data: {} });
  updateProfile.mockReset().mockResolvedValue({ success: true });
});

describe('setting up a new account', () => {
  test('shows every missing answer beside its own box', async () => {
    show();
    await screen.findByLabelText('Target role');
    await save();
    expect(screen.getByLabelText('Target role')).toHaveAccessibleDescription(/Choose the role/);
    expect(screen.getByLabelText('Experience level')).toHaveAccessibleDescription(/Choose your level/);
    expect(screen.getByLabelText('Hours per week')).toHaveAccessibleDescription(/how many hours/);
    expect(screen.getByLabelText('Target role')).toHaveFocus();
    expect(updateProfile).not.toHaveBeenCalled();
  });

  test('a message goes away once its box is filled in', async () => {
    show();
    await screen.findByLabelText('Target role');
    await save();
    await userEvent.selectOptions(screen.getByLabelText('Target role'), 'MERN Developer');
    expect(screen.queryByText(/Choose the role/)).toBeNull();
    expect(screen.getByText(/Choose your level/)).toBeInTheDocument();
  });

  test('ends on Today', async () => {
    show();
    await fill();
    await save();
    expect(await screen.findByText('today')).toBeInTheDocument();
  });

  test('still returns to the page that asked for it', async () => {
    show('/onboarding?next=/job-fit');
    await fill();
    await save();
    expect(await screen.findByText('job fit')).toBeInTheDocument();
  });
});
