import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import RoadmapForm from './RoadmapForm';

const profile = { target_role: 'MERN Developer', experience_level: 'beginner', hours_per_week: 8 };
const show = (props) => render(<MemoryRouter><RoadmapForm profile={profile} {...props} /></MemoryRouter>);

describe('making a plan', () => {
  test('a first plan has nothing to replace', () => {
    show({ hasPlan: false });
    expect(screen.getByRole('button', { name: 'Make my plan' })).toBeEnabled();
    expect(screen.queryByText(/replaces/)).toBeNull();
  });

  test('a later one says what it replaces', () => {
    show({ hasPlan: true });
    expect(screen.getByText(/replaces your current plan/)).toBeInTheDocument();
  });
});
