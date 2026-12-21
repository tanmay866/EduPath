import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Wordmark } from '../../design';
import AccountMenu from '../../design/AccountMenu';
import { useAuth } from '../../Pages/Context/useAuth';

/**
 * The bar on public pages: the wordmark, one link, and the way in.
 *
 * Tracks is the only link because it is what someone deciding whether to sign
 * up needs. The app's own screens are behind Open EduPath, which has its own
 * menu, and the footer lists every page. Sign out lives in the app.
 */
const Navbar = () => {
  // Was a private copy of the session plus its own listener for the
  // sessionStorageUpdated event. The provider keeps one copy for the whole
  // app and re-renders everyone reading it, so the bookkeeping here — and the
  // chance of this component and a guard disagreeing about who is signed in —
  // goes away.
  const { user, isAuthenticated } = useAuth();
  const session = {
    email: user?.email || '',
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
  };

  const initials = `${session.firstName.charAt(0)}${session.lastName.charAt(0)}`.trim()
    || (session.email || '?').charAt(0).toUpperCase();

  return (
    <header className="site-header">
      <div className="site-header__in">
      <Link to="/" style={{ textDecoration: 'none', flexShrink: 0 }}>
        <Wordmark size={24} />
      </Link>

      <nav className="site-header__nav" aria-label="Main">
        <NavLink to="/services">Tracks</NavLink>
      </nav>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto', flexShrink: 0 }}>
        {isAuthenticated ? (
          <>
            <Link to="/assessment" className="cta cta--small">Open EduPath</Link>
            <AccountMenu initials={initials} fontSize={12} />
          </>
        ) : (
          <>
            <Link to="/signin" className="cta-lite cta--small">
              Sign in
            </Link>
            <Link to="/signup" className="cta cta--small">Start free</Link>
          </>
        )}
      </div>
      </div>
    </header>
  );
};

export default Navbar;
