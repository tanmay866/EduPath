import { describe, test, expect } from 'vitest';
import { learnerNav, activeSection } from './nav';

describe('learner navigation', () => {
  test('shows Job Fit after Resume', () => {
    expect(learnerNav.map((item) => item.label)).toEqual(['Today', 'Plan', 'Tests', 'Resume', 'Job Fit']);
  });

  test('Plan and Job Fit are independent pages without a submenu', () => {
    for (const path of ['/roadmap/plan', '/job-fit']) {
      expect(activeSection(path)).toMatchObject({ to: path });
      expect(activeSection(path).children).toBeUndefined();
    }
  });

  test.each([
    ['/assessment', 'Today'],
    ['/assessment/result', 'Tests'],
    ['/assessment/result/abc', 'Tests'],
    ['/assessment-hub/aptitude/results', 'Tests'],
    ['/roadmap/plan', 'Plan'],
    ['/job-fit', 'Job Fit'],
    ['/resume', 'Resume'],
    ['/resume-builder', 'Resume'],
    ['/ats-analyzer', 'Resume'],
    ['/portfolio-generator', 'Resume'],
    ['/profile', 'Account'],
    ['/settings', 'Account'],
  ])('%s belongs to %s', (path, label) => {
    expect(activeSection(path)?.label).toBe(label);
  });

  test('a path outside the app belongs nowhere', () => {
    expect(activeSection('/about')).toBeNull();
  });
});
