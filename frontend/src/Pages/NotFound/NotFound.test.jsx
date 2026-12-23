import { test, expect, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthContext } from '../Context/useAuth';
import PublicPortfolio from '../PublicPortfolio';
import NotFound from './NotFound';

const visit = (path, isAuthenticated = false) => render(
  <MemoryRouter initialEntries={[path]}>
    <AuthContext.Provider value={{ isAuthenticated }}>
      <Routes>
        <Route path="/p/:portfolioId" element={<PublicPortfolio />} />
        <Route path="/u/:username" element={<PublicPortfolio />} />
        <Route path="/:username" element={<PublicPortfolio />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AuthContext.Provider>
  </MemoryRouter>,
);
const answer = (status, body = { success: false }) => vi.stubGlobal('fetch', vi.fn(async () => ({ status, json: async () => body })));

afterEach(() => vi.unstubAllGlobals());

test('names the address that failed and offers a visitor the home page', () => {
  visit('/no/such/page');
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('This step isn’t on the plan');
  expect(screen.getByText('/no/such/page')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Go to the home page' })).toHaveAttribute('href', '/');
});

test('offers a learner their own page', () => {
  visit('/no/such/page', true);
  expect(screen.getByRole('link', { name: 'Go to Today' })).toHaveAttribute('href', '/assessment');
});

test.each([
  ['/abuot', 'This step isn’t on the plan'],
  ['/u/nobody', 'This portfolio isn’t here'],
  ['/p/123', 'This portfolio isn’t here'],
])('%s says what is missing', async (path, title) => {
  answer(404);
  visit(path);
  expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
});

test('a server fault is not reported as a missing page', async () => {
  answer(500, { success: false, message: 'Something went wrong' });
  visit('/u/somebody');
  expect(await screen.findByText('Something went wrong')).toBeInTheDocument();
  expect(screen.queryByText('This portfolio isn’t here')).toBeNull();
});
