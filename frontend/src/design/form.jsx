import React from 'react';
import { MicroLabel } from './primitives';
import { PHONE_COUNTRY_CODE, normalizePhone } from './phone';

/**
 * Spec §5 — Field, password visibility control, password requirements,
 * inline message, toggle, stepper, segmented filter.
 */

/* ── Field ────────────────────────────────────────────────────────────────
   Mono 11px / 0.12em text-3 label, then an input at 13px 14px with a
   line-input border. Focus takes an ink border, error a clay one. Help text
   sits below at 13px text-4. Groups are stacked with a 20px gap. */
export const FieldLabel = ({ children, right, htmlFor }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
    <MicroLabel as="label" htmlFor={htmlFor} size={11}>{children}</MicroLabel>
    {right}
  </div>
);

export const Input = React.forwardRef(({ error = false, admin = false, style, ...rest }, ref) => {
  const [focused, setFocused] = React.useState(false);

  return (
    <input
      ref={ref}
      onFocus={(e) => { setFocused(true); rest.onFocus?.(e); }}
      onBlur={(e) => { setFocused(false); rest.onBlur?.(e); }}
      style={{
        width: '100%',
        padding: '13px 14px',
        fontSize: 16,
        fontFamily: 'var(--font-sans)',
        color: 'var(--color-ink)',
        background: admin ? 'var(--color-surface-field)' : '#fff',
        border: `1px solid ${error ? 'var(--color-clay)' : focused ? 'var(--color-ink)' : 'var(--color-line-input)'}`,
        borderRadius: 8,
        transition: 'border-color 120ms ease',
        ...style,
      }}
      {...rest}
    />
  );
});
Input.displayName = 'Input';

/**
 * A labelled control.
 *
 * The label and the input used to be siblings with nothing joining them — no
 * `for`, no `id`. Sighted users read the pairing off the layout, so it looked
 * correct, but nothing else could: a screen reader announced these inputs
 * with no name at all, and clicking a label did not focus its field. Every
 * form in the product is built from this, so it was every form.
 *
 * The id is generated here and handed to both halves, which keeps call sites
 * unchanged. A child that already carries an id keeps it, so anything wired
 * up by hand is left alone. Help and error text are joined on with
 * aria-describedby, so the reason a field was rejected is announced with the
 * field rather than being visible only to people who can see the red text.
 */
/**
 * A Field can hold more than the control — the password box is followed by
 * its list of rules — so the control is the first element that looks like
 * one rather than simply the only child. Host inputs are recognised by tag;
 * ours are recognised by being the first element, which is the order every
 * call site already writes them in.
 */
const HOST_CONTROLS = new Set(['input', 'select', 'textarea']);

const findControlIndex = (list) => {
  const host = list.findIndex((child) => React.isValidElement(child) && HOST_CONTROLS.has(child.type));
  if (host !== -1) return host;
  return list.findIndex((child) => React.isValidElement(child));
};

export const Field = ({ label, labelRight, error, help, children, style }) => {
  const generated = React.useId();
  const list = React.Children.toArray(children);
  const index = findControlIndex(list);
  const control = index === -1 ? null : list[index];
  const id = control?.props?.id || generated;

  const helpId = help ? `${id}-help` : null;
  const errorId = error && typeof error === 'string' ? `${id}-error` : null;
  const describedBy = [control?.props?.['aria-describedby'], helpId, errorId]
    .filter(Boolean)
    .join(' ') || undefined;

  const labelled = control
    ? list.map((child, i) => (
        i === index
          ? React.cloneElement(child, {
              id,
              'aria-describedby': describedBy,
              'aria-invalid': errorId ? true : child.props['aria-invalid'],
            })
          : child
      ))
    : list;

  return (
    <div style={style}>
      {label && <FieldLabel right={labelRight} htmlFor={id}>{label}</FieldLabel>}
      {labelled}
      {help && <p id={helpId} style={{ margin: '8px 0 0', fontSize: 16, color: 'var(--color-text-3)' }}>{help}</p>}
      {errorId && (
        <p id={errorId} style={{ margin: '8px 0 0', fontSize: 16, color: 'var(--color-clay)' }}>{error}</p>
      )}
    </div>
  );
};

/** Stacked fields — the spec's 20px group gap. */
export const FieldGroup = ({ children, gap = 20, style }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap, ...style }}>{children}</div>
);

/* ── Password visibility control ──────────────────────────────────────────
   A quiet mono SHOW / HIDE in text-3, 14px from the field's right edge and
   vertically centred. Explicitly not an icon. */
export const PasswordInput = React.forwardRef(({ error = false, admin = false, style, ...rest }, ref) => {
  const [visible, setVisible] = React.useState(false);

  return (
    <div style={{ position: 'relative' }}>
      <Input
        ref={ref}
        type={visible ? 'text' : 'password'}
        error={error}
        admin={admin}
        style={{ paddingRight: 68, ...style }}
        {...rest}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-pressed={visible}
        style={{
          position: 'absolute',
          right: 14,
          top: '50%',
          transform: 'translateY(-50%)',
          background: 'none',
          border: 'none',
          padding: 0,
          cursor: 'pointer',
          fontVariantNumeric: 'tabular-nums',
          fontSize: 14,
          color: 'var(--color-text-3)',
        }}
      >
        {visible ? 'Hide' : 'Show'}
      </button>
    </div>
  );
});
PasswordInput.displayName = 'PasswordInput';

/* ── Password requirements ────────────────────────────────────────────────
   A column of 13.5px rows with an 8px gap. Each row is an 8px square plus
   the rule text. Met turns the square green and the text text-2. The spec is
   explicit that there are no checkmarks. */
export const PasswordRequirements = ({ rules = [], style }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12, ...style }}>
    {rules.map((rule) => (
      <div key={rule.label} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span
          style={{
            width: 8,
            height: 8,
            flexShrink: 0,
            background: rule.met ? 'var(--color-green)' : 'transparent',
            border: rule.met ? 'none' : '1px solid var(--color-line-btn)',
          }}
        />
        <span style={{ fontSize: 16, color: rule.met ? 'var(--color-text-2)' : 'var(--color-text-3)' }}>
          {rule.label}
        </span>
      </div>
    ))}
  </div>
);

/* ── Inline message ───────────────────────────────────────────────────────
   Full-width bar above the form action. White, hairline border in the tone
   colour, text in the same colour. Not a toast, not a tinted pill. */
/**
 * `info` exists for messages that are neither a failure nor a success — a
 * session having ended is the first of them. Without it such a notice had to
 * borrow the error tone and told the reader something had gone wrong.
 */
const MESSAGE_TONES = {
  success: 'var(--color-green)',
  info: 'var(--color-navy)',
  error: 'var(--color-clay)',
};

export const InlineMessage = ({ tone = 'error', children, style }) => {
  if (!children) return null;
  const color = MESSAGE_TONES[tone] || MESSAGE_TONES.error;

  return (
    <div
      role="status"
      style={{
        padding: '11px 14px',
        border: `1px solid ${color}`,
        background: '#fff',
        color,
        fontSize: 16,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/* ── Toggle ───────────────────────────────────────────────────────────────
   46 × 24px track with a 18px knob. Off: white track, line-btn knob, knob
   left. On: green track, white knob, knob right. */
export const Toggle = ({ checked = false, onChange, label, style }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange?.(!checked)}
    style={{
      width: 44,
      height: 24,
      border: '1px solid var(--color-line-btn)',
      padding: 2,
      background: checked ? 'var(--color-ink)' : '#fff',
      display: 'flex',
      alignItems: 'center',
      justifyContent: checked ? 'flex-end' : 'flex-start',
      cursor: 'pointer',
      borderRadius: 99,
      flexShrink: 0,
      transition: 'background-color 120ms ease',
      ...style,
    }}
  >
    <span style={{ width: 18, height: 18, borderRadius: '50%', background: checked ? '#fff' : 'var(--color-navy-2)', display: 'block' }} />
  </button>
);

/* ── Stepper ──────────────────────────────────────────────────────────────
   − / value / + with collapsed borders: the middle cell drops its left and
   right borders so the row reads as one control. */
export const Stepper = ({ value = 0, onChange, min = 0, max = 99, suffix = '', style }) => {
  const cell = {
    border: '1px solid var(--color-line-btn)',
    background: '#fff',
    padding: '8px 12px',
    cursor: 'pointer',
    fontVariantNumeric: 'tabular-nums',
    fontSize: 16,
    color: 'var(--color-ink)',
    lineHeight: 1,
    borderRadius: 8,
  };

  return (
    <div style={{ display: 'flex', alignItems: 'stretch', ...style }}>
      <button type="button" style={cell} onClick={() => onChange?.(Math.max(min, value - 1))} aria-label="Decrease">−</button>
      <span
        style={{
          ...cell,
          cursor: 'default',
          padding: '8px 16px',
          borderLeft: 'none',
          borderRight: 'none',
          display: 'flex',
          alignItems: 'center',
        }}
      >
        {value}{suffix}
      </span>
      <button type="button" style={cell} onClick={() => onChange?.(Math.min(max, value + 1))} aria-label="Increase">+</button>
    </div>
  );
};

/* ── Segmented filter ─────────────────────────────────────────────────────
   Buttons in a row with -1px left margins so their borders collapse.
   Selected is ink on white; unselected is text-3 on white. */
export const SegmentedFilter = ({ options = [], value, onChange, size = 'sm', style }) => {
  const pad = size === 'lg' ? '8px 14px' : '6px 12px';
  const fontSize = size === 'lg' ? 13 : 12.5;

  return (
    <div style={{ display: 'flex', ...style }}>
      {options.map((opt, i) => {
        const val = opt.value ?? opt;
        const label = opt.label ?? opt;
        const selected = val === value;
        return (
          <button
            key={val}
            type="button"
            onClick={() => onChange?.(val)}
            style={{
              padding: pad,
              fontSize,
              fontFamily: 'var(--font-sans)',
              border: '1px solid var(--color-line)',
              marginLeft: i === 0 ? 0 : -1,
              background: selected ? 'var(--color-ink)' : '#fff',
              color: selected ? '#fff' : 'var(--color-text-3)',
              cursor: 'pointer',
              borderRadius: 8,
              whiteSpace: 'nowrap',
              transition: 'background-color 120ms ease',
            }}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
};

export default {
  Field, FieldLabel, FieldGroup, Input, PasswordInput, PasswordRequirements,
  InlineMessage, Toggle, Stepper, SegmentedFilter,
};

/**
 * An Indian mobile number, with the country code fixed rather than typed.
 *
 * Every number this product stores is a ten-digit Indian mobile — the profile
 * validates exactly that — so asking people to type "+91" was asking them to
 * type something that could only ever be one value, and then rejecting the
 * number if they did, because the stored form has no country code in it.
 *
 * The prefix is a label, not part of the value. `value` and `onChange` deal in
 * the ten digits alone, so callers keep sending the API what it already
 * expects. Anything that is not a digit is dropped on the way in, which is
 * safe here in a way it was not for names: a phone number genuinely has no
 * other characters, and a pasted "+91 98765 43210" lands as the right ten
 * digits instead of being refused.
 */
// `style` lands on the bordered wrapper, so the input's own padding needs its
// own prop — the profile rows run tighter than the default field.
export const PhoneInput = React.forwardRef(({ value = '', onChange, error = false, style, inputStyle, ...rest }, ref) => {
  const [focused, setFocused] = React.useState(false);

  // Callers destructure `{ name, value }` off the target, so that is what is
  // handed back — a plain object rather than a spread of the synthetic event.
  // Spreading a DOM element copies almost nothing (its properties live on the
  // prototype), so `{ ...e.target }` only looked like it was passing the field
  // through.
  const handleChange = (e) => {
    onChange?.({ target: { name: e.target.name, value: normalizePhone(e.target.value) } });
  };

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'stretch',
        borderRadius: 8,
        overflow: 'hidden',
        border: `1px solid ${error ? 'var(--color-clay)' : focused ? 'var(--color-ink)' : 'var(--color-line-input)'}`,
        background: '#fff',
        transition: 'border-color 120ms ease',
        ...style,
      }}
    >
      <span
        aria-hidden="true"
        style={{
          display: 'flex',
          alignItems: 'center',
          padding: '0 12px',
          fontVariantNumeric: 'tabular-nums',
          fontSize: 16,
          color: 'var(--color-text-3)',
          borderRight: '1px solid var(--color-line-input)',
          background: 'var(--color-surface)',
          flexShrink: 0,
          userSelect: 'none',
        }}
      >
        {PHONE_COUNTRY_CODE}
      </span>

      <input
        ref={ref}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        // Normalised on the way in as well, so a number stored before this
        // field existed is not shown as "+91 +91 98765 43210".
        value={normalizePhone(value)}
        onChange={handleChange}
        // No maxLength: it truncates a paste before the change handler can
        // normalise it, so "+91 98765 43210" would be cut to "+91 98765 " and
        // arrive as 9876543. The handler already caps the digits.
        //
        // Described rather than demonstrated. A ten digit example sitting in a
        // phone field is someone's real number whichever one is picked, and it
        // reads as a value already filled in.
        placeholder="10-digit mobile number"
        // The country code is spoken as part of the field rather than left as
        // decoration the label never mentions.
        aria-label={`Mobile number, ${PHONE_COUNTRY_CODE}`}
        style={{
          flex: 1,
          minWidth: 0,
          padding: '13px 14px',
          fontSize: 16,
          fontFamily: 'var(--font-sans)',
          color: 'var(--color-ink)',
          background: 'transparent',
          border: 'none',
          borderRadius: 8,
          outline: 'none',
          ...inputStyle,
        }}
        {...rest}
        onFocus={(e) => { setFocused(true); rest.onFocus?.(e); }}
        onBlur={(e) => { setFocused(false); rest.onBlur?.(e); }}
      />
    </div>
  );
});
PhoneInput.displayName = 'PhoneInput';
