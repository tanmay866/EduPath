import React from 'react';
import { MicroLabel } from './primitives';

/**
 * Spec §5 — Card, Stat strip, Ink panel, Ruled grid, Loading, Empty.
 */


export const Card = ({ children, style, ...rest }) => (
  <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-line)', borderRadius: 12, overflow: 'clip', ...style }} {...rest}>
    {children}
  </div>
);

export const CardHeader = ({ label, right, style }) => (
  <div
    style={{
      padding: '15px 20px',
      borderBottom: '1px solid var(--color-line)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      // Several headers carry a segmented filter on the right, which is wider
      // than a phone leaves beside a label. It drops to its own line.
      flexWrap: 'wrap',
      ...style,
    }}
  >
    {typeof label === 'string' ? <h2 style={{ fontSize: 16, fontWeight: 600, letterSpacing: '-0.015em', lineHeight: 1.3, margin: 0 }}>{label}</h2> : label}
    {right}
  </div>
);

/** The 13.5px text-4 line some cards close with — a count or a rule. */
export const CardFooterNote = ({ children, style }) => (
  <div
    style={{
      padding: '14px 20px',
      borderTop: '1px solid var(--color-line)',
      fontSize: 14,
      color: 'var(--color-text-3)',
      ...style,
    }}
  >
    {children}
  </div>
);


export const StatStrip = ({ items = [], cellPadding = '18px 22px', style }) => (
  <div
    className="grid-sm-2"
    style={{
      background: 'var(--color-surface)',
      border: '1px solid var(--color-line)',
      borderRadius: 12,
      display: 'grid',
      gridTemplateColumns: `repeat(${items.length || 1}, 1fr)`,
      ...style,
    }}
  >
    {items.map((item) => (
      <div
        key={item.label}
        style={{
          padding: cellPadding,
        }}
      >
        <MicroLabel size={10.5} color="var(--color-text-3)" style={{ display: 'block', marginBottom: 10 }}>
          {item.label}
        </MicroLabel>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 7 }}>
          <span style={{ fontWeight: 450, fontVariantNumeric: 'tabular-nums', fontSize: 34, letterSpacing: '-0.05em', color: 'var(--color-ink)' }}>
            {item.value}
          </span>
          {item.suffix && (
            <span style={{ fontSize: 16, color: 'var(--color-text-3)' }}>{item.suffix}</span>
          )}
          {item.delta && (
            <span
              style={{
                fontSize: 15,
                color: String(item.delta).trim().startsWith('-') ? 'var(--color-clay)' : 'var(--color-green)',
              }}
            >
              {item.delta}
            </span>
          )}
        </div>
      </div>
    ))}
  </div>
);


export const InkPanel = ({ label, title, children, titleSize = 26, style }) => (
  <div style={{ background: 'var(--color-surface-active)', padding: 22, borderRadius: 12, ...style }}>
    {label && (
      <MicroLabel size={10.5} color="var(--color-text-3)" style={{ display: 'block', marginBottom: 12 }}>
        {label}
      </MicroLabel>
    )}
    {title && (
      <div
        style={{
          fontSize: titleSize,
          fontWeight: 500,
          letterSpacing: '-0.015em',
          color: 'var(--color-ink)',
          lineHeight: 1.2,
          marginBottom: children ? 10 : 0,
        }}
      >
        {title}
      </div>
    )}
    {children && <div style={{ fontSize: 16, lineHeight: 1.55, color: 'var(--color-text-2)' }}>{children}</div>}
  </div>
);


export const RuledGrid = ({ columns = 2, children, style }) => (
  <div
    className="grid-sm-2"
    style={{
      display: 'grid',
      gridTemplateColumns: `repeat(${columns}, 1fr)`,
      gap: '40px 64px',
      ...style,
    }}
  >
    {children}
  </div>
);

export const RuledCell = ({ children, style }) => (
  <div style={{ ...style }}>{children}</div>
);


export const Loading = ({ label = 'Loading', style }) => (
  <div style={{ padding: '40px 20px', textAlign: 'center', ...style }}>
    <MicroLabel size={11} color="var(--color-text-4)">
      {label}
    </MicroLabel>
  </div>
);

export const Empty = ({ children, action, style }) => (
  <div style={{ padding: '40px 20px', textAlign: 'center', ...style }}>
    <p style={{ fontSize: 17, color: 'var(--color-text-2)', margin: 0, marginBottom: action ? 20 : 0 }}>{children}</p>
    {action}
  </div>
);

export default { Card, CardHeader, CardFooterNote, StatStrip, InkPanel, RuledGrid, RuledCell, Loading, Empty };
