import { test, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import ProfilePage from './ProfilePage';
import { getProfile, updateProfile } from '../Services/profileService';

vi.mock('../Services/profileService');
vi.mock('../../hooks/useCareerRoles', () => ({ useCareerRoles: () => ({ roles: ['MERN Developer', 'DevOps Engineer'] }) }));

test('saving a new career tells the rest of the app straight away', async () => {
  const profile = { firstName: 'Asha', lastName: 'Verma', email: 'learner@example.test', skills: 'React', target_role: 'MERN Developer', profile_complete: true };
  getProfile.mockResolvedValue({ success: true, data: profile });
  updateProfile.mockImplementation(async (payload) => ({ success: true, data: { ...profile, ...payload } }));
  sessionStorage.setItem('token', 't');
  render(<MemoryRouter><ProfilePage /></MemoryRouter>);
  await screen.findByDisplayValue('Asha');

  const heard = [];
  const listen = () => heard.push(sessionStorage.getItem('targetRole'));
  window.addEventListener('sessionStorageUpdated', listen);
  await userEvent.selectOptions(screen.getByDisplayValue('MERN Developer'), 'DevOps Engineer');
  await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

  await waitFor(() => expect(heard).toEqual(['DevOps Engineer']));
  window.removeEventListener('sessionStorageUpdated', listen);
});
