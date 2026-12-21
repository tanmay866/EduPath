import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import WeeklyPlan from './WeeklyPlan';
import { updateTaskStatus } from '../../Services/roadmapService';

vi.mock('../../Services/roadmapService');

const weeks = Array.from({ length: 8 }, (_, i) => ({ week_number: i + 1, skills: [`Skill ${i + 1}`], tasks: ['Only task'], completed_tasks: [] }));

describe('week by week', () => {
  test('a week finished just now stays put, so a wrong tick can be undone', async () => {
    updateTaskStatus.mockResolvedValue({});
    render(<WeeklyPlan weeks={weeks} skills={[]} />);
    await userEvent.click(screen.getByRole('button', { name: /Skill 1/ }));
    await userEvent.click(screen.getByRole('checkbox'));
    expect(screen.getByRole('checkbox')).toBeChecked();
    await userEvent.click(screen.getByRole('checkbox'));
    expect(screen.getByRole('checkbox')).not.toBeChecked();
  });

  test('shows every week and folds back again', async () => {
    render(<WeeklyPlan weeks={weeks} skills={[]} />);
    expect(screen.queryByText('Skill 8')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Show all 8 weeks' }));
    expect(screen.getByText('Skill 8')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Show fewer weeks' }));
    expect(screen.queryByText('Skill 8')).not.toBeInTheDocument();
  });
});
