import { test, expect } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../Context/useAuth';
import Navbar from '../../component/Navbar/Navbar';
import Home from './Home';
import { TRACKS } from './tracks';

test('Start free follows sign-in and sign-out across the homepage and header', () => {
  const page = (isAuthenticated) => (
    <MemoryRouter>
      <AuthContext.Provider value={{ isAuthenticated }}>
        <Navbar />
        <Home />
      </AuthContext.Provider>
    </MemoryRouter>
  );
  const { rerender } = render(page(true));
  expect(screen.queryByText('Start free')).toBeNull();
  rerender(page(false));
  const links = screen.getAllByText('Start free');
  expect(links).toHaveLength(3);
  links.forEach(link => expect(link).toHaveAttribute('href', '/signup'));
  rerender(page(true));
  expect(screen.queryByText('Start free')).toBeNull();
});

test('signed-in navbar updates the photo and falls back to initials', () => {
  const user = { firstName: 'Asha', lastName: 'Verma', email: 'learner@example.test' };
  const update = url => act(() => {
    sessionStorage.setItem('profilePicture', url);
    window.dispatchEvent(new Event('sessionStorageUpdated'));
  });
  update('/first.png');
  render(
    <MemoryRouter>
      <AuthContext.Provider value={{ isAuthenticated: true, user }}>
        <Navbar />
      </AuthContext.Provider>
    </MemoryRouter>
  );
  const link = screen.getByRole('button', { name: 'Account menu' });
  expect(link.querySelector('img')).toHaveAttribute('src', '/first.png');
  fireEvent.click(link);
  const menu = screen.getByRole('navigation', { name: 'Account options' });
  expect(menu).toHaveTextContent('Asha Verma');
  expect(menu).toHaveTextContent(user.email);
  expect(menu.querySelector('img')).toHaveAttribute('src', '/first.png');
  fireEvent.click(link);
  fireEvent.error(link.querySelector('img'));
  expect(link).toHaveTextContent('AV');
  update('/second.png');
  expect(link.querySelector('img')).toHaveAttribute('src', '/second.png');
  update('');
  expect(link).toHaveTextContent('AV');
  sessionStorage.removeItem('profilePicture');
});

test('account menu links, dismissal and sign-out confirmation', () => {
  render(
    <MemoryRouter>
      <AuthContext.Provider value={{ isAuthenticated: true }}>
        <Navbar />
      </AuthContext.Provider>
    </MemoryRouter>
  );
  const trigger = screen.getByRole('button', { name: 'Account menu' });
  fireEvent.click(trigger);
  expect(screen.getByRole('link', { name: 'Profile' })).toHaveAttribute('href', '/profile');
  expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings');
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(trigger).toHaveFocus();
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(trigger);
  fireEvent.pointerDown(document.body);
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(trigger);
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Stay signed in' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(trigger).toHaveFocus();
});

test('answers the common questions, with the plan lengths the careers really have', () => {
  render(
    <MemoryRouter>
      <AuthContext.Provider value={{ isAuthenticated: false }}><Home /></AuthContext.Provider>
    </MemoryRouter>
  );
  const weeks = TRACKS.map((track) => track.weeks);
  expect(screen.getByText('Is it really free?')).toBeInTheDocument();
  expect(screen.getByText(new RegExp(`${Math.min(...weeks)} to ${Math.max(...weeks)} weeks`))).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'See all questions' })).toHaveAttribute('href', '/faq');
});
