import { test, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from './Pages/Context/useAuth';
import App from './App';

const visit = (path) => render(
  <MemoryRouter initialEntries={[path]}>
    <AuthContext.Provider value={{ isAuthenticated: false }}><App /></AuthContext.Provider>
  </MemoryRouter>,
);

beforeEach(() => {
  sessionStorage.clear();
  window.scrollTo = () => {};
  vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('server is down'); }));
});
afterEach(() => vi.unstubAllGlobals());

test.each(['/faqs', '/abuot', '/faq/extra', '/settings/nothing'])('%s shows the 404 page without asking the server', async (path) => {
  visit(path);
  expect(await screen.findByRole('heading', { level: 1, name: 'This step isn’t on the plan' }, { timeout: 4000 })).toBeInTheDocument();
  expect(fetch).not.toHaveBeenCalled();
});

test('a shared portfolio link still asks for its portfolio', async () => {
  visit('/u/somebody');
  expect(await screen.findByText(/Failed to load portfolio/, undefined, { timeout: 4000 })).toBeInTheDocument();
  expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/\/api\/portfolio\/u\/somebody$/));
});
