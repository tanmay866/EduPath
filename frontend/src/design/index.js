/**
 * The EduPath design system — docs/superpowers/specs/2026-12-21-route-ui-design.md
 *
 * One import site for every token-bound component, so screens never reach for
 * a raw colour or type value of their own.
 */

export { Logo, Wordmark, MicroLabel, Badge, StatusBox, ProgressBar, Avatar } from './primitives';
export { Button } from './Button';
export { Card, CardHeader, CardFooterNote, StatStrip, InkPanel, RuledGrid, RuledCell, Loading, Empty } from './Card';
export {
  Field, FieldLabel, FieldGroup, Input, PasswordInput, PasswordRequirements,
  InlineMessage, Toggle, Stepper, SegmentedFilter,
  PhoneInput,
} from './form';
export { PHONE_COUNTRY_CODE, PHONE_DIGITS, normalizePhone, formatPhone, isStoredPhone } from './phone';
export { TableHead, TableRow, NumCell, ActionCell, OrdinalRow, ListItem, TableScroll } from './Table';
export { WeekStrip } from './WeekStrip';
export { CareerSymbol } from './CareerSymbol';
export { Reveal } from './Reveal';
export { Modal } from './Modal';
export { BarChart, ShareChart, LabelledBar } from './charts';
export { AuthShell, LearnerShell, AdminShell, EditorialShell, EditorialSection, SiteFooter } from './shells';

/* Typography helpers — the recurring roles so screens do not
   re-declare font stacks and tracking by hand. */
const heading = (fontSize, lineHeight = 1.15) => ({
  fontSize, fontWeight: 450, letterSpacing: '-0.05em', lineHeight, textWrap: 'balance',
});

export const type = {
  authHeading: heading(36),
  pageTitle: heading(36),
  marketingHeading: heading('clamp(32px, 4vw, 48px)', 1.05),
  masthead: heading('clamp(38px, 4.8vw, 64px)', 1.02),
  cardHeading: heading(22, 1.2),
  question: heading('clamp(25px, 2.8vw, 34px)', 1.2),
  panelHeading: heading(22, 1.2),
  body: { fontSize: 16, lineHeight: 1.5, color: 'var(--color-text-2)' },
  prose: { fontSize: 18, lineHeight: 1.6, color: 'var(--color-text-2)' },
  listTitle: { fontSize: 16, fontWeight: 600, color: 'var(--color-ink)' },
  metric: { fontSize: 30, fontWeight: 450, letterSpacing: '-0.05em', fontVariantNumeric: 'tabular-nums' },
  heroMetric: { fontSize: 56, fontWeight: 450, letterSpacing: '-0.06em', fontVariantNumeric: 'tabular-nums' },
};
