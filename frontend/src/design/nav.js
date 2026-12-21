/** Top-level learner tabs. Only grouped pages need a second row. */
export const learnerNav = [
  { label: 'Today', to: '/assessment', exact: true, match: ['/assessment'] },
  { label: 'Plan', to: '/roadmap/plan', match: ['/roadmap'] },
  { label: 'Tests', to: '/assessment-hub', match: ['/assessment-hub', '/assessment/'] },
  {
    label: 'Resume',
    to: '/resume-builder',
    match: ['/resume', '/ats-analyzer', '/portfolio-generator'],
    children: [
      { to: '/resume-builder', label: 'Resume' },
      { to: '/ats-analyzer', label: 'ATS check' },
      { to: '/portfolio-generator', label: 'Portfolio' },
    ],
  },
  { label: 'Job Fit', to: '/job-fit', exact: true, match: ['/job-fit'] },
];

const learnerSections = [
  ...learnerNav,
  {
    label: 'Account',
    to: '/profile',
    match: ['/profile', '/settings'],
    children: [
      { to: '/profile', label: 'Profile' },
      { to: '/settings', label: 'Settings' },
    ],
  },
];

/** The nav item a path belongs to, or null outside the learner app. */
export const activeSection = (pathname) =>
  learnerSections.find(({ exact, match }) => (
    exact ? match.includes(pathname) : match.some((prefix) => pathname.startsWith(prefix))
  )) || null;

export const adminNav = [
  // Exact match only — every other admin path sits under /admin.
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/quiz-attempts', label: 'Attempts' },
  { to: '/admin/roadmaps', label: 'Roadmaps' },
  { to: '/admin/analytics', label: 'AI analytics' },
  { to: '/admin/feedback', label: 'Feedback' },
  { to: '/admin/settings', label: 'Settings' },
];

/** Initials for the header avatar, from whatever the session holds. */
export const sessionInitials = () => {
  const first = sessionStorage.getItem('firstName') || '';
  const last = sessionStorage.getItem('lastName') || '';
  const fallback = sessionStorage.getItem('email') || '';
  const initials = `${first.charAt(0)}${last.charAt(0)}`.trim();
  return initials || fallback.charAt(0).toUpperCase() || '—';
};

/** Login ID for the sidebar footer, falling back to the address. */
export const sessionLoginId = () =>
  sessionStorage.getItem('loginId') || sessionStorage.getItem('email') || 'Signed in';

export const sessionName = () => {
  const first = sessionStorage.getItem('firstName') || '';
  const last = sessionStorage.getItem('lastName') || '';
  return `${first} ${last}`.trim() || sessionStorage.getItem('email') || 'Your account';
};
