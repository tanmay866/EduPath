import React from 'react';
import { LETTERS, LETTER_SCALE, LOCKUP, MARK_DOT, MARK_PATH, MARK_VIEWBOX } from './logo';

/** Small shared marks: the logo, labels, badges, markers and progress. */

const Mark = () => (
  <>
    <circle {...MARK_DOT} />
    <path d={MARK_PATH} />
  </>
);

const brandStyle = { flexShrink: 0, fill: 'var(--color-ink)' };

/** The book mark on its own. Pass `title` when nothing beside it names the product. */
export const Logo = ({ size = 28, title }) => (
  <svg
    width={size}
    height={size}
    viewBox={MARK_VIEWBOX}
    {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}
    style={brandStyle}
  >
    <Mark />
  </svg>
);

/** Mark and outlined name together; `size` is the height in px. */
export const Wordmark = ({ size = 24 }) => (
  <svg
    width={(size * LOCKUP.width) / LOCKUP.height}
    height={size}
    viewBox={`0 0 ${LOCKUP.width} ${LOCKUP.height}`}
    role="img"
    aria-label="EduPath"
    style={{ ...brandStyle, display: 'block' }}
  >
    <g transform={LOCKUP.markTransform}>
      <Mark />
    </g>
    {LETTERS.map(({ x, y, d }) => (
      <path key={x} transform={`translate(${x} ${y}) scale(${LETTER_SCALE} -${LETTER_SCALE})`} d={d} />
    ))}
  </svg>
);

const MIN_LABEL_SIZE = 14;

export const MicroLabel = ({ children, size = MIN_LABEL_SIZE, color = 'var(--color-text-3)', as: Tag = 'span', style, ...rest }) => (
  <Tag style={{ fontSize: Math.max(size, MIN_LABEL_SIZE), color, ...style }} {...rest}>
    {children}
  </Tag>
);

/** A word that carries a state. The word says it; the colour only helps. */
const BADGE_TONES = {
  green: 'var(--color-green)',
  clay: 'var(--color-clay)',
  amber: 'var(--color-amber)',
  muted: 'var(--color-text-3)',
};

export const Badge = ({ children, tone = 'muted' }) => (
  <span style={{ fontSize: 14, fontWeight: 500, color: BADGE_TONES[tone] || BADGE_TONES.muted, whiteSpace: 'nowrap' }}>
    {children}
  </span>
);

/** A stop on the line: filled when done, open otherwise. */
const STATUS_COLOURS = {
  done: ['var(--color-ink)', 'var(--color-ink)'],
  current: ['var(--line)', 'var(--line)'],
  correct: ['var(--color-green)', 'var(--color-green)'],
  wrong: ['var(--color-clay)', '#fff'],
  future: ['var(--color-line-btn)', '#fff'],
};

export const StatusBox = ({ status = 'future', size = 10 }) => {
  const [edge, fill] = STATUS_COLOURS[status] || STATUS_COLOURS.future;
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, flexShrink: 0, display: 'block', borderRadius: '50%', border: `1.5px solid ${edge}`, background: fill }}
    />
  );
};

/* ── Progress bar ─────────────────────────────────────────────────────────
   Track 5px inline or 6px feature. Colour carries meaning, so it is named
   rather than derived. No radius, no load animation. */
const BAR_TONES = {
  navy: 'var(--color-navy)',
  green: 'var(--color-green)',
  amber: 'var(--color-amber)',
  clay: 'var(--color-clay)',
  ink: 'var(--color-ink)',
};

export const ProgressBar = ({ value = 0, height = 5, tone = 'navy' }) => {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div style={{ height, background: 'var(--color-bar-empty)', width: '100%', borderRadius: 99, overflow: 'hidden' }}>
      <div style={{ height, width: `${pct}%`, background: BAR_TONES[tone] || BAR_TONES.navy }} />
    </div>
  );
};

/** Initials on the learner's line colour. */
export const Avatar = ({ initials = '', size = 32, fontSize }) => (
  <span
    style={{
      width: size,
      height: size,
      borderRadius: '50%',
      background: 'var(--line)',
      color: '#fff',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontWeight: 600,
      fontSize: fontSize || Math.round(size * 0.4),
      flexShrink: 0,
    }}
  >
    {String(initials).toUpperCase().slice(0, 2)}
  </span>
);

export default { Logo, Wordmark, MicroLabel, Badge, StatusBox, ProgressBar, Avatar };
