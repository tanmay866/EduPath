import React from 'react';

/**
 * One filled button per screen, in ink; everything else
 * is quieter. Hover changes colour only. Loading swaps the
 * label to a present participle and takes the disabled fill with `cursor: wait`.
 */

const BASE = {
  fontFamily: 'var(--font-sans)',
  borderRadius: 8,
  cursor: 'pointer',
  lineHeight: 1.2,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  transition: 'background-color 120ms ease, border-color 120ms ease',
  textAlign: 'center',
};

const VARIANTS = {
  primary: { background: 'var(--color-ink)', color: '#fff', border: '1px solid transparent', padding: '9px 16px', fontSize: 16, fontWeight: 500, hover: { background: 'var(--color-ink-soft)' } },
  attention: { background: 'var(--color-ink)', color: '#fff', border: '1px solid transparent', padding: '9px 16px', fontSize: 16, fontWeight: 500, hover: { background: 'var(--color-ink-soft)' } },
  secondary: {
    background: '#fff',
    color: 'var(--color-ink)',
    border: '1px solid var(--color-line-btn)',
    padding: '9px 16px',
    fontSize: 16,
    fontWeight: 500,
    // The whole shorthand, not just borderColor: React warns when a style
    // object swaps between the two across renders, and the base sets `border`.
    hover: { background: 'var(--color-surface-active)' },
  },
  destructive: {
    background: 'transparent',
    color: 'var(--color-clay)',
    border: '1px solid var(--color-clay)',
    padding: '9px 16px',
    fontSize: 16,
    fontWeight: 500,
    hover: { background: 'var(--color-surface-active)' },
  },
  quiet: {
    background: 'none',
    color: 'var(--color-ink)',
    border: 'none',
    textDecoration: 'underline',
    textDecorationColor: 'var(--color-line-btn)',
    textUnderlineOffset: 5,
    padding: '4px 0',
    fontSize: 16,
    fontWeight: 500,
    hover: { textDecorationColor: 'currentColor' },
  },
  quietClay: {
    background: 'none',
    color: 'var(--color-clay)',
    border: 'none',
    padding: '4px 0',
    fontSize: 16,
    fontWeight: 500,
    hover: { textDecoration: 'underline' },
  },
};

/** Disabled and loading share one fill; only the cursor and label differ.
    The quiet variants have no fill to replace — painting one behind a text
    link reads as a grey highlight — so they only lose their colour. */
const INERT = {
  background: 'var(--color-bar-empty)',
  color: 'var(--color-text-3)',
  border: '1px solid transparent',
};

const INERT_QUIET = { color: 'var(--color-text-4)' };

export const Button = ({
  variant = 'primary',
  fullWidth = false,
  loading = false,
  loadingLabel,
  disabled = false,
  children,
  style,
  type = 'button',
  ...rest
}) => {
  const [hovered, setHovered] = React.useState(false);
  const spec = VARIANTS[variant] || VARIANTS.primary;
  const { hover, ...rest_spec } = spec;
  const inert = disabled || loading;

  const composed = {
    ...BASE,
    ...rest_spec,
    // Full-width primaries use 12px vertical padding rather than 13px.
    ...(fullWidth ? { width: '100%', padding: spec.padding.replace('9px', '11px') } : null),
    ...(inert ? (variant === 'quiet' || variant === 'quietClay' ? INERT_QUIET : INERT) : null),
    ...(inert ? { cursor: loading ? 'wait' : 'not-allowed' } : null),
    ...(!inert && hovered ? hover : null),
    ...style,
  };

  return (
    <button
      type={type}
      disabled={inert}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={composed}
      {...rest}
    >
      {loading ? loadingLabel || 'Working…' : children}
    </button>
  );
};

export default Button;
