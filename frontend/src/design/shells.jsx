import React from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import FootTrail from './FootTrail';
import { Wordmark, MicroLabel } from './primitives';
import AccountMenu from './AccountMenu';
import { CareerSymbol } from './CareerSymbol';
import { learnerNav, activeSection, sessionInitials } from './nav';
import { TRACKS } from '../Pages/Home/tracks';
import { clearSession } from '../utils/session';

/**
 * The frames every screen sits in: auth, learner, admin and marketing.
 */

/** First stop for the keyboard, so nobody tabs through the menu every time. */
const SkipLink = () => <a className="skip-link" href="#content">Skip to content</a>;

/* ── Auth shell ───────────────────────────────────────────────────────────
   The form, beside a career symbol. The last career seen in this browser if
   there is one; otherwise it shows each once and rests. */
const SYMBOL_TURN_MS = 3200;

export const AuthShell = ({ quote, children }) => {
  const [turn, setTurn] = React.useState(0);
  const known = sessionStorage.getItem('targetRole');

  React.useEffect(() => {
    if (known || turn >= TRACKS.length) return undefined;
    const id = setTimeout(() => setTurn((n) => n + 1), SYMBOL_TURN_MS);
    return () => clearTimeout(id);
  }, [known, turn]);

  return (
    <div className="auth-shell">
      <main className="auth-shell__form" id="content">
        <div>
          <Link to="/" className="auth-shell__brand" aria-label="EduPath home"><Wordmark size={24} /></Link>
          {children}
        </div>
      </main>
      <div className="auth-shell__panel">
        <div>
          <CareerSymbol role={known || TRACKS[turn % TRACKS.length].name} />
          <p>{quote}</p>
        </div>
      </div>
    </div>
  );
};

/**
 * Only the admin shell renders this now — the learner side signs out from
 * Settings, behind a confirmation.
 *
 * It has to stay here. When the role is admin, App mounts a route tree whose
 * catch-all matches every path, so /settings resolves to the dashboard and the
 * learner sign-out is unreachable; /admin/settings is platform configuration
 * and has none. This button is an administrator's only way out.
 */
const SignOut = () => (
  <button
    type="button"
    onClick={() => {
      // clearSession rather than sessionStorage.clear(): the keys the session
      // owns are listed in one place now, and clearing wholesale also threw
      // away unrelated state that happens to share the store.
      clearSession();
      // App.jsx decides between the admin routes and the learner routes with
      // a plain `if` at the top of its render, read straight from
      // sessionStorage rather than through React state. A client-side
      // navigate() does not re-run that check, so from the admin side it
      // leaves the admin route tree mounted — whose catch-all route matches
      // any path, including /signin — and the screen never actually changes.
      // The hard reload forces App to re-evaluate the (now-cleared) role.
      window.location.href = '/signin';
    }}
    style={{
      background: 'none',
      border: 'none',
      padding: 0,
      cursor: 'pointer',
      fontSize: 16,
      textDecoration: 'underline',
      color: 'var(--color-text-2)',
      fontFamily: 'var(--font-sans)',
    }}
  >
    Sign out
  </button>
);

/**
 * Tabs with a highlight that slides to the one under the cursor and a line
 * that slides to the one you are on.
 */
const TabBar = ({ items, current }) => {
  const ref = React.useRef(null);
  const [line, setLine] = React.useState(null);
  const [hover, setHover] = React.useState(null);
  const boxOf = (link) => link && { width: link.offsetWidth, transform: `translateX(${link.offsetLeft}px)` };

  React.useLayoutEffect(() => {
    const measure = () => setLine(boxOf(ref.current?.querySelector('[aria-current]')));
    measure();
    window.addEventListener('resize', measure);
    document.fonts?.ready.then(measure);
    return () => window.removeEventListener('resize', measure);
  }, [current]);

  return (
    <nav className="tabbar" aria-label="Main" ref={ref} onPointerLeave={() => setHover(null)}>
      <i className="tabbar__hover" style={{ ...(hover || line), opacity: hover ? 1 : 0 }} />
      {line && <i className="tabbar__line" style={line} />}
      {items.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          aria-current={item === current ? 'page' : undefined}
          onPointerEnter={(event) => setHover(boxOf(event.currentTarget))}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
};

/**
 * The learner's side of the app: the career they are on, main tabs, and a
 * second row where a tab holds several screens.
 *
 * `heading` lets a screen draw its own title instead of the plain one.
 */
export const LearnerShell = ({ title, heading, children }) => {
  const { pathname } = useLocation();
  const current = activeSection(pathname);
  const role = sessionStorage.getItem('targetRole');

  return (
    <div className="shell">
      <SkipLink />
      <header className="shell__top">
        <div className="shell__in shell__bar">
          <Link to="/" className="shell__brand" aria-label="EduPath home"><Wordmark size={24} /></Link>
          {role && <span className="shell__role">{role}</span>}
          <AccountMenu className="shell__me" initials={sessionInitials()} />
        </div>
        <div className="shell__tabs shell__tabs--learner"><div className="shell__in"><TabBar items={learnerNav} current={current} /></div></div>
      </header>

      <main id="content" className="shell__in shell__main">
        {current?.children && (
          <nav className="shell__sub" aria-label={current.label}>
            {current.children.map((item) => <NavLink key={item.to} to={item.to}>{item.label}</NavLink>)}
          </nav>
        )}
        {heading || <h1 className="shell__title">{title}</h1>}
        <div className="shell__stack">{children}</div>
      </main>
    </div>
  );
};

/* ── Admin shell ──────────────────────────────────────────────────────────
   The same frame with the admin's own places in it. */
export const AdminShell = ({ items = [], title, chip, action, children }) => {
  const { pathname } = useLocation();
  const current = items.find((item) => (item.end ? pathname === item.to : pathname.startsWith(item.to)))
    || items.find((item) => item.end);

  return (
    <div className="shell">
      <SkipLink />
      <header className="shell__top">
        <div className="shell__in shell__bar">
          <span className="shell__brand"><Wordmark size={24} /></span>
          <span className="shell__role">Admin</span>
          <span style={{ marginLeft: 'auto' }}><SignOut /></span>
        </div>
        <div className="shell__tabs shell__tabs--admin"><div className="shell__in"><TabBar items={items} current={current} /></div></div>
      </header>
      <main id="content" className="shell__in shell__main">
        <div className="shell__head">
          <h1 className="shell__title">{title}</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
            {chip && <span className="soft">{chip}</span>}
            {action}
          </div>
        </div>
        <div className="shell__stack">{children}</div>
      </main>
    </div>
  );
};

/* ── Editorial shell ──────────────────────────────────────────────────────
   Marketing and public pages: paper, centred 1100px, 80px 32px sections
   divided by rules rather than by background change. */
export const EditorialShell = ({ children, maxWidth, style }) => (
  <div style={{ background: 'var(--color-paper)', minHeight: '100vh', ...style }}>
    <div className="shell__in"><div style={{ maxWidth }}>{children}</div></div>
  </div>
);

export const EditorialSection = ({ heading, children, style }) => (
  <section
    style={{
      padding: '80px 0',
            ...style,
    }}
  >
    {heading && (
      <h2
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: 44,
          fontWeight: 400,
          letterSpacing: '-0.02em',
          lineHeight: 1.1,
          margin: 0,
          marginBottom: children ? 32 : 0,
          color: 'var(--color-ink)',
        }}
      >
        {heading}
      </h2>
    )}
    {children}
  </section>
);

/* ── Footer ───────────────────────────────────────────────────────────────
   Ink panel, 48px 32px, inner 1100px. Logo left, link columns right, a mono
   copyright line under a #2A2822 rule. */
/**
 * Ink panel, 1100px inner, brand block left and link columns right over a
 * #2A2822 rule.
 *
 * The brand side used to hold nothing but the wordmark against
 * `space-between`, which pushed the columns hard right and left roughly half
 * the footer empty. It now carries a line about what the product does and how
 * to reach a person, so the space is doing something.
 *
 * Links take either `to` (in-app) or `href` (mail and anything off-site), so a
 * contact address can sit in a column without a second component.
 */
const FooterLink = ({ link }) => {
  const style = { fontSize: 16, color: 'var(--color-text-2)', textDecoration: 'none' };
  const hover = {
    onMouseEnter: (e) => { e.currentTarget.style.color = 'var(--color-ink)'; },
    onMouseLeave: (e) => { e.currentTarget.style.color = 'var(--color-text-2)'; },
  };

  return link.href
    ? <a href={link.href} style={style} {...hover}>{link.label}</a>
    : <Link to={link.to} style={style} {...hover}>{link.label}</Link>;
};

export const SiteFooter = ({ columns = [], blurb, contact = [], note }) => (
  <footer style={{ borderTop: '1px solid var(--color-line)', padding: '48px 0' }}>
    <FootTrail />
    <div className="shell__in">
      <div style={{ display: 'flex', gap: 56, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        {/* Brand. Grows to fill, but stops before the measure gets unreadable. */}
        <div style={{ flex: '1 1 260px', maxWidth: 340 }}>
          <Wordmark size={28} />

          {blurb && (
            <p style={{ margin: '18px 0 0', fontSize: 14, lineHeight: 1.6, color: 'var(--color-text-2)' }}>
              {blurb}
            </p>
          )}

          {contact.length > 0 && (
            <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {contact.map((row) => (
                <span key={row.label} style={{ fontSize: 15, color: 'var(--color-text-3)' }}>
                  {row.href
                    ? (
                      <a
                        href={row.href}
                        style={{ color: 'var(--color-text-3)', textDecoration: 'none' }}
                        onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--color-ink)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--color-text-3)'; }}
                      >
                        {row.label}
                      </a>
                    )
                    : row.label}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Columns share the remaining width and wrap rather than squeezing. */}
        <div
          style={{
            flex: '2 1 520px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(128px, 1fr))',
            gap: '32px 36px',
          }}
        >
          {columns.map((col) => (
            <div key={col.heading}>
              <MicroLabel size={10.5} color="var(--color-text-3)" style={{ display: 'block', marginBottom: 14 }}>
                {col.heading}
              </MicroLabel>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {col.links.map((link) => (
                  <li key={link.label}><FooterLink link={link} /></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          marginTop: 40,
          paddingTop: 20,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          gap: 24,
          flexWrap: 'wrap',
        }}
      >
        <MicroLabel size={11} color="var(--color-text-3)">
          © {new Date().getFullYear()} EduPath
        </MicroLabel>
        {note && (
          <MicroLabel size={11} color="var(--color-text-3)">
            {note}
          </MicroLabel>
        )}
      </div>
    </div>
  </footer>
);

export default { AuthShell, LearnerShell, AdminShell, EditorialShell, EditorialSection, SiteFooter };
