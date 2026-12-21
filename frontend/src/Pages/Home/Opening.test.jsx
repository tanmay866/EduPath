import { describe, test, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import Opening from './Opening';

vi.mock('../Context/useAuth', () => ({ useAuth: () => ({ isAuthenticated: false }) }));

const track = { name: 'MERN Developer', weeks: 6 };
const stops = [{ skill: 'HTML', week: 1 }, { skill: 'React', week: 3 }, { skill: 'MongoDB', week: 5 }];

const across = (slider, clientX, pointerType) => {
  slider.getBoundingClientRect = () => ({ left: 0, width: 100 });
  const event = new MouseEvent('pointermove', { bubbles: true, clientX });
  Object.defineProperty(event, 'pointerType', { value: pointerType });
  fireEvent(slider, event);
};

afterEach(() => { vi.unstubAllGlobals(); });

describe('the opening', () => {
  test('a mouse passing over does not cut the intro short', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    render(<MemoryRouter><Opening track={track} stops={stops} /></MemoryRouter>);
    const slider = screen.getByRole('slider');
    across(slider, 100, 'mouse');
    expect(slider).toHaveValue('1');
  });

  test.each(['mouse', 'touch'])('moving across by %s picks the week under it', (pointerType) => {
    render(<MemoryRouter><Opening track={track} stops={stops} /></MemoryRouter>);
    const slider = screen.getByRole('slider');
    across(slider, 100, pointerType);
    expect(slider).toHaveValue('6');
    across(slider, 0, pointerType);
    expect(slider).toHaveValue('1');
  });

  test('dragging to a week says what is learned then', () => {
    render(<MemoryRouter><Opening track={track} stops={stops} /></MemoryRouter>);
    const slider = screen.getByRole('slider', { name: 'Week of the MERN Developer plan' });
    fireEvent.change(slider, { target: { value: '5' } });
    expect(slider).toHaveAttribute('aria-valuetext', 'Week 5 of 6, MongoDB');
    expect(screen.getByText('MongoDB')).toBeInTheDocument();
  });
});
