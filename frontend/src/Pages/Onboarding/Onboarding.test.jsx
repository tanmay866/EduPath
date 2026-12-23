import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';

import Onboarding from './Onboarding';
import { getProfile, updateProfile } from '../Services/profileService';
import { readPickedPlan, savePickedPlan } from '../Home/pickedPlan';
import { saveDraft } from './draft';

vi.mock('../Services/profileService');
vi.mock('../../hooks/useCareerRoles', () => ({ useCareerRoles: () => ({ roles: ['MERN Developer', 'DevOps Engineer'] }) }));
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

describe('coming from a plan picked on the landing page', () => {
  beforeEach(() => savePickedPlan({ career: 'DevOps Engineer', hours: 20 }));

  test('starts from the job and hours already picked, and says so', async () => {
    show();
    expect(await screen.findByLabelText('Target role')).toHaveValue('DevOps Engineer');
    expect(screen.getByLabelText('Hours per week')).toHaveValue(20);
    expect(screen.getByLabelText('Experience level')).toHaveValue('');
    expect(screen.getByText(/job and hours you picked/)).toBeInTheDocument();
  });

  test('is forgotten once saved', async () => {
    show();
    await userEvent.selectOptions(await screen.findByLabelText('Experience level'), 'beginner');
    await save();
    expect(await screen.findByText('today')).toBeInTheDocument();
    expect(updateProfile).toHaveBeenCalledWith(expect.objectContaining({ target_role: 'DevOps Engineer', hours_per_week: 20 }));
    expect(readPickedPlan()).toBeNull();
  });

  test('never replaces what the account already has', async () => {
    getProfile.mockResolvedValue({ data: { target_role: 'MERN Developer', hours_per_week: 8 } });
    show();
    expect(await screen.findByLabelText('Target role')).toHaveValue('MERN Developer');
    expect(screen.getByLabelText('Hours per week')).toHaveValue(8);
    expect(screen.queryByText(/job and hours you picked/)).toBeNull();
  });

  test('gives way to answers typed earlier', async () => {
    saveDraft('u1', { target_role: 'MERN Developer', hours_per_week: '6' });
    show();
    expect(await screen.findByLabelText('Target role')).toHaveValue('MERN Developer');
    expect(screen.getByLabelText('Hours per week')).toHaveValue(6);
  });

  test('a newer pick wins over one that was only looked at', async () => {
    const { unmount } = show();
    expect(await screen.findByLabelText('Target role')).toHaveValue('DevOps Engineer');
    unmount();
    savePickedPlan({ career: 'MERN Developer', hours: 5 });
    show();
    expect(await screen.findByLabelText('Target role')).toHaveValue('MERN Developer');
    expect(screen.getByLabelText('Hours per week')).toHaveValue(5);
  });

  test('answers typed here are still kept for next time', async () => {
    const { unmount } = show();
    await userEvent.selectOptions(await screen.findByLabelText('Experience level'), 'advanced');
    unmount();
    show();
    expect(await screen.findByLabelText('Experience level')).toHaveValue('advanced');
    expect(screen.getByText(/kept what you had already filled in/)).toBeInTheDocument();
  });
});
